import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
const appRedirectUrl = new URL(import.meta.env.BASE_URL, window.location.origin).toString();
const accountDialog = document.getElementById('account-dialog');
const setupNote = document.getElementById('auth-setup-note');
const authForm = document.getElementById('auth-form');
const authMessage = document.getElementById('auth-message');
const authName = document.getElementById('auth-name');
const authEmail = document.getElementById('auth-email');
const authPassword = document.getElementById('auth-password');
const authSubmit = document.getElementById('auth-submit');
const authResetButton = document.getElementById('auth-reset-button');
const authSignoutButton = document.getElementById('auth-signout-button');
const uploadBucket = 'user-uploads';
const acceptedImageTypes = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const maxImageSize = 5 * 1024 * 1024;
const localImageDatabaseName = 'floresce-local-images-v1';
const localImageStoreName = 'images';
const localProfileImageKey = 'floresce-local-profile-image-v1';

let supabase = null;
let currentUser = null;
let currentProfile = null;
let sessionReady = false;
let sessionLoadPromise = null;
let authMode = 'login';
let guestData = copyData(window.Floresce.getData());
let syncQueue = Promise.resolve();
let localImageDatabasePromise = null;
const localImageUrls = new Map();

function copyData(data) {
  return JSON.parse(JSON.stringify(data));
}

function stripTransientImageData(item) {
  const savedItem = { ...item };
  delete savedItem.imageUrl;
  return {
    ...savedItem,
    imagePath: typeof savedItem.imagePath === 'string' && !savedItem.imagePath.startsWith('local:')
      ? savedItem.imagePath
      : null
  };
}

function stripPreferenceImageData(preferences) {
  if (!preferences || !Array.isArray(preferences.savingsGoals)) return preferences;
  return {
    ...preferences,
    savingsGoals: preferences.savingsGoals.map(stripTransientImageData)
  };
}

function openLocalImageDatabase() {
  if (!window.indexedDB) return Promise.reject(new Error('Este navegador não oferece armazenamento local de imagens.'));
  if (!localImageDatabasePromise) {
    localImageDatabasePromise = new Promise((resolve, reject) => {
      const request = window.indexedDB.open(localImageDatabaseName, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(localImageStoreName, { keyPath: 'path' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        localImageDatabasePromise = null;
        reject(request.error || new Error('Não foi possível abrir o armazenamento local de imagens.'));
      };
    });
  }
  return localImageDatabasePromise;
}

function readLocalImage(path) {
  return openLocalImageDatabase().then(database => new Promise((resolve, reject) => {
    const request = database.transaction(localImageStoreName, 'readonly')
      .objectStore(localImageStoreName)
      .get(path);
    request.onsuccess = () => resolve(request.result?.file || null);
    request.onerror = () => reject(request.error || new Error('Não foi possível ler a imagem salva.'));
  }));
}

async function storeLocalImage(file, destination, itemId) {
  getImageExtension(file);
  const path = `local:${destination}:${itemId}:${crypto.randomUUID()}`;
  const database = await openLocalImageDatabase();
  await new Promise((resolve, reject) => {
    const transaction = database.transaction(localImageStoreName, 'readwrite');
    transaction.objectStore(localImageStoreName).put({ path, file });
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('Não foi possível salvar a imagem neste dispositivo.'));
    transaction.onabort = () => reject(transaction.error || new Error('O salvamento local da imagem foi cancelado.'));
  });
  const url = URL.createObjectURL(file);
  localImageUrls.set(path, url);
  return { path, url };
}

async function removeLocalImages(paths) {
  const localPaths = paths.filter(path => typeof path === 'string' && path.startsWith('local:'));
  if (localPaths.length === 0) return;
  const database = await openLocalImageDatabase();
  await new Promise((resolve, reject) => {
    const transaction = database.transaction(localImageStoreName, 'readwrite');
    const store = transaction.objectStore(localImageStoreName);
    localPaths.forEach(path => store.delete(path));
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error('Não foi possível excluir a imagem deste dispositivo.'));
    transaction.onabort = () => reject(transaction.error || new Error('A exclusão local da imagem foi cancelada.'));
  });
  localPaths.forEach(path => {
    const url = localImageUrls.get(path);
    if (url) URL.revokeObjectURL(url);
    localImageUrls.delete(path);
  });
}

async function addLocalImageUrls(data) {
  const hydrated = { ...data };
  for (const collection of ['subjects', 'routines', 'activities', 'essays', 'books']) {
    hydrated[collection] = await Promise.all((data[collection] || []).map(async item => {
      if (typeof item.imagePath !== 'string' || !item.imagePath.startsWith('local:')) return item;
      try {
        const file = await readLocalImage(item.imagePath);
        if (!file) {
          window.Floresce.showNotice(`O arquivo da imagem de ${item.title} não foi encontrado neste dispositivo.`, true);
          return { ...item, imageUrl: null };
        }
        const url = localImageUrls.get(item.imagePath) || URL.createObjectURL(file);
        localImageUrls.set(item.imagePath, url);
        return { ...item, imageUrl: url };
      } catch (error) {
        window.Floresce.showNotice(`Não foi possível carregar a imagem de ${item.title}: ${error.message}`, true);
        return { ...item, imageUrl: null };
      }
    }));
  }
  if (Array.isArray(data.preferences?.savingsGoals)) {
    const savingsGoals = await Promise.all(data.preferences.savingsGoals.map(async goal => {
      if (typeof goal.imagePath !== 'string' || !goal.imagePath.startsWith('local:')) return goal;
      try {
        const file = await readLocalImage(goal.imagePath);
        if (!file) {
          window.Floresce.showNotice(`A imagem da meta ${goal.title} não foi encontrada neste dispositivo.`, true);
          return { ...goal, imageUrl: null };
        }
        const url = localImageUrls.get(goal.imagePath) || URL.createObjectURL(file);
        localImageUrls.set(goal.imagePath, url);
        return { ...goal, imageUrl: url };
      } catch (error) {
        window.Floresce.showNotice(`Não foi possível carregar a imagem da meta ${goal.title}: ${error.message}`, true);
        return { ...goal, imageUrl: null };
      }
    }));
    hydrated.preferences = { ...data.preferences, savingsGoals };
  }
  return hydrated;
}

async function restoreLocalMedia() {
  const currentData = window.Floresce.getData();
  const hasCollectionImages = ['subjects', 'routines', 'activities', 'essays', 'books'].some(collection =>
    currentData[collection].some(item => typeof item.imagePath === 'string' && item.imagePath.startsWith('local:'))
  );
  const hasGoalImages = (currentData.preferences?.savingsGoals || []).some(goal =>
    typeof goal.imagePath === 'string' && goal.imagePath.startsWith('local:')
  );
  const hasLocalImages = hasCollectionImages || hasGoalImages;
  const hydratedData = hasLocalImages ? await addLocalImageUrls(currentData) : currentData;
  if (hasLocalImages) window.Floresce.setData(hydratedData);

  let avatarUrl = '';
  const avatarPath = localStorage.getItem(localProfileImageKey);
  if (avatarPath) {
    const file = await readLocalImage(avatarPath);
    if (file) {
      avatarUrl = localImageUrls.get(avatarPath) || URL.createObjectURL(file);
      localImageUrls.set(avatarPath, avatarUrl);
    } else {
      window.Floresce.showNotice('A foto de perfil salva não foi encontrada neste dispositivo.', true);
    }
  }
  window.Floresce.setAccount({
    authenticated: false,
    displayName: hydratedData.preferences?.displayName || '',
    avatarUrl
  });
}

function setMessage(message) {
  authMessage.textContent = message;
}

function showError(error, context) {
  const details = error instanceof Error ? error.message : String(error);
  const message = `${context}: ${details}`;
  setMessage(message);
  window.Floresce.showNotice(message, true);
}

function setAuthMode(mode) {
  authMode = mode;
  restoreEmailAuthFields();
  const isSignup = mode === 'signup';
  document.getElementById('account-title').textContent = isSignup ? 'Criar sua conta' : 'Entrar na sua conta';
  if (supabase) {
    setupNote.textContent = isSignup
      ? 'Use seu Gmail e crie uma senha com pelo menos 8 caracteres. Seus dados ficarão salvos nesta conta.'
      : 'Entre com o Gmail e a senha usados no cadastro para sincronizar seus dados.';
  }
  document.getElementById('auth-name-label').hidden = !isSignup;
  authName.hidden = !isSignup;
  authName.required = isSignup;
  authName.value = '';
  authPassword.autocomplete = isSignup ? 'new-password' : 'current-password';
  authSubmit.textContent = isSignup ? 'Criar conta' : 'Entrar';
  authResetButton.hidden = isSignup;
  document.querySelectorAll('[data-auth-mode]').forEach(button => {
    const selected = button.dataset.authMode === mode;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  setMessage('');
}

function setPasswordRecoveryMode() {
  authMode = 'recovery';
  document.getElementById('account-title').textContent = 'Criar nova senha';
  document.getElementById('auth-name-label').hidden = true;
  authName.hidden = true;
  authName.required = false;
  authEmail.hidden = true;
  document.querySelector('label[for="auth-email"]').hidden = true;
  authEmail.required = false;
  authPassword.value = '';
  authPassword.autocomplete = 'new-password';
  authPassword.placeholder = 'Digite sua nova senha';
  authSubmit.textContent = 'Salvar senha';
  authForm.hidden = false;
  document.querySelector('.auth-tabs').hidden = true;
  authResetButton.hidden = true;
  authSignoutButton.hidden = true;
  if (!accountDialog.open) accountDialog.showModal();
  setMessage('Escolha uma nova senha com pelo menos oito caracteres.');
}

function restoreEmailAuthFields() {
  authEmail.hidden = false;
  document.querySelector('label[for="auth-email"]').hidden = false;
  authEmail.required = true;
  authPassword.placeholder = 'Mínimo de 8 caracteres';
}

async function signImageUrl(path) {
  const { data, error } = await supabase.storage.from(uploadBucket).createSignedUrl(path, 86400);
  if (error) throw error;
  return data.signedUrl;
}

async function addSignedSubjectImages(data) {
  const subjects = await Promise.all(data.subjects.map(async subject => {
    if (!subject.imagePath) return { ...subject, imageUrl: null };
    try {
      return { ...subject, imageUrl: await signImageUrl(subject.imagePath) };
    } catch (error) {
      window.Floresce.showNotice(`Não foi possível carregar a imagem de ${subject.title}: ${error.message}`, true);
      return { ...subject, imageUrl: null };
    }
  }));
  return { ...data, subjects };
}

async function addSignedActivityImages(data) {
  const activities = await Promise.all(data.activities.map(async activity => {
    if (!activity.imagePath) return { ...activity, imageUrl: null };
    try {
      return { ...activity, imageUrl: await signImageUrl(activity.imagePath) };
    } catch (error) {
      window.Floresce.showNotice(`Não foi possível carregar a imagem de ${activity.title}: ${error.message}`, true);
      return { ...activity, imageUrl: null };
    }
  }));
  return { ...data, activities };
}

async function addSignedRoutineImages(data) {
  const routines = await Promise.all(data.routines.map(async routine => {
    if (!routine.imagePath) return { ...routine, imageUrl: null };
    try {
      return { ...routine, imageUrl: await signImageUrl(routine.imagePath) };
    } catch (error) {
      window.Floresce.showNotice(`Não foi possível carregar a imagem de ${routine.title}: ${error.message}`, true);
      return { ...routine, imageUrl: null };
    }
  }));
  return { ...data, routines };
}

async function addSignedBookImages(data) {
  const books = await Promise.all(data.books.map(async book => {
    if (!book.imagePath) return { ...book, imageUrl: null };
    try {
      return { ...book, imageUrl: await signImageUrl(book.imagePath) };
    } catch (error) {
      window.Floresce.showNotice(`Não foi possível carregar a capa de ${book.title}: ${error.message}`, true);
      return { ...book, imageUrl: null };
    }
  }));
  return { ...data, books };
}

async function addSignedEssayImages(data) {
  const essays = await Promise.all(data.essays.map(async essay => {
    if (!essay.imagePath) return { ...essay, imageUrl: null };
    try {
      return { ...essay, imageUrl: await signImageUrl(essay.imagePath) };
    } catch (error) {
      window.Floresce.showNotice(`Não foi possível carregar a imagem do rascunho ${essay.title}: ${error.message}`, true);
      return { ...essay, imageUrl: null };
    }
  }));
  return { ...data, essays };
}

async function addSignedSavingsGoalImages(data) {
  const savingsGoals = await Promise.all((data.preferences?.savingsGoals || []).map(async goal => {
    if (!goal.imagePath) return { ...goal, imageUrl: null };
    try {
      return { ...goal, imageUrl: await signImageUrl(goal.imagePath) };
    } catch (error) {
      window.Floresce.showNotice(`Não foi possível carregar a imagem da meta ${goal.title}: ${error.message}`, true);
      return { ...goal, imageUrl: null };
    }
  }));
  return {
    ...data,
    preferences: { ...data.preferences, savingsGoals }
  };
}

async function loadProfile(user) {
  const { data, error } = await supabase.from('profiles').select('display_name, avatar_path').eq('id', user.id).maybeSingle();
  if (error) throw error;
  if (data) return data;
  const profile = { id: user.id, display_name: user.user_metadata?.display_name || '', avatar_path: null };
  const { data: created, error: createError } = await supabase.from('profiles').upsert(profile).select('display_name, avatar_path').single();
  if (createError) throw createError;
  return created;
}

async function loadStudyData(user) {
  const { data, error } = await supabase.from('study_data')
    .select('tasks, subjects, routines, activities, essays, books, preferences')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) throw error;
  if (data) return data;

  const localData = copyData(guestData);
  const payload = {
    user_id: user.id,
    tasks: localData.tasks,
    subjects: localData.subjects.map(stripTransientImageData),
    routines: localData.routines.map(stripTransientImageData),
    activities: localData.activities.map(stripTransientImageData),
    essays: localData.essays.map(stripTransientImageData),
    books: localData.books.map(stripTransientImageData),
    preferences: stripPreferenceImageData(localData.preferences)
  };
  const { error: saveError } = await supabase.from('study_data').insert(payload);
  if (saveError) throw saveError;
  return payload;
}

async function startUserSession(user) {
  if (currentUser?.id === user.id) {
    if (sessionReady) return;
    if (sessionLoadPromise) return sessionLoadPromise;
  }
  currentUser = user;
  sessionReady = false;
  const loadPromise = (async () => {
    currentProfile = await loadProfile(user);
    const savedData = await loadStudyData(user);
    const preferences = {
      ...(savedData.preferences || { displayName: '', palette: 'vaporeon' })
    };
    if (!preferences.displayName && currentProfile.display_name) {
      preferences.displayName = currentProfile.display_name;
    }
    const dataWithSubjectImages = await addSignedSubjectImages({
      tasks: savedData.tasks,
      subjects: savedData.subjects.map(subject => ({
        ...subject,
        imagePath: subject.imagePath || null
      })),
      routines: savedData.routines,
      activities: savedData.activities || [],
      essays: savedData.essays || [],
      books: (savedData.books || []).map(book => ({
        ...book,
        imagePath: book.imagePath || null
      })),
      preferences
    });
    const dataWithRoutineImages = await addSignedRoutineImages(dataWithSubjectImages);
    const dataWithActivityImages = await addSignedActivityImages(dataWithRoutineImages);
    const dataWithEssayImages = await addSignedEssayImages(dataWithActivityImages);
    const dataWithBookImages = await addSignedBookImages(dataWithEssayImages);
    const dataWithImages = await addSignedSavingsGoalImages(dataWithBookImages);
    let avatarUrl = '';
    if (currentProfile.avatar_path) {
      try {
        avatarUrl = await signImageUrl(currentProfile.avatar_path);
      } catch (error) {
        window.Floresce.showNotice(`Não foi possível carregar sua foto de perfil: ${error.message}`, true);
      }
    }
    window.Floresce.setData(dataWithImages);
    window.Floresce.setAccount({
      authenticated: true,
      email: user.email || '',
      displayName: currentProfile.display_name,
      avatarUrl
    });
    setupNote.textContent = 'Sua conta e seus estudos são protegidos pelo Supabase. Imagens e dados ficam associados somente à sua conta.';
    sessionReady = true;
    setMessage('');
    window.Floresce.showNotice('Conta conectada. Seus estudos estão sincronizados.');
  })();
  sessionLoadPromise = loadPromise;
  try {
    await loadPromise;
  } catch (error) {
    currentUser = null;
    currentProfile = null;
    window.Floresce.setAccount({ authenticated: false });
    throw error;
  } finally {
    if (sessionLoadPromise === loadPromise) sessionLoadPromise = null;
  }
}

function endUserSession() {
  if (!currentUser) return;
  currentUser = null;
  currentProfile = null;
  sessionReady = false;
  window.Floresce.setData(guestData);
  window.Floresce.setAccount({ authenticated: false });
  void restoreLocalMedia().catch(error => showError(error, 'Não foi possível restaurar suas imagens locais'));
  setAuthMode('login');
  window.Floresce.showNotice('Você saiu da sua conta.');
}

function saveCloudData() {
  if (!currentUser || !sessionReady) return Promise.resolve();
  const userId = currentUser.id;
  const snapshot = copyData(window.Floresce.getData());
  return supabase.from('study_data').upsert({
    user_id: userId,
    tasks: snapshot.tasks,
    subjects: snapshot.subjects.map(stripTransientImageData),
    routines: snapshot.routines.map(stripTransientImageData),
    activities: snapshot.activities.map(stripTransientImageData),
    essays: snapshot.essays.map(stripTransientImageData),
    books: snapshot.books.map(stripTransientImageData),
    preferences: stripPreferenceImageData(snapshot.preferences),
    updated_at: new Date().toISOString()
  }, { onConflict: 'user_id' }).then(({ error }) => {
    if (error) throw error;
  });
}

function handleDataChange() {
  if (!currentUser) {
    guestData = copyData(window.Floresce.getData());
    return;
  }
  syncQueue = syncQueue.then(saveCloudData).catch(error => {
    showError(error, 'Não foi possível sincronizar seus estudos');
  });
}

function getImageExtension(file) {
  const extensions = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp',
    'image/gif': 'gif'
  };
  if (!acceptedImageTypes.has(file.type)) throw new Error('Use uma imagem PNG, JPG, WEBP ou GIF.');
  if (file.size > maxImageSize) throw new Error('A imagem deve ter no máximo 5 MB.');
  return extensions[file.type];
}

async function uploadImage(file, destination, itemId) {
  if (!currentUser || !sessionReady) throw new Error('Entre na sua conta para enviar imagens.');
  const extension = getImageExtension(file);
  const imageFolders = {
    activity: 'activities',
    book: 'books',
    essay: 'essays',
    routine: 'routines',
    savingsGoal: 'savings-goals',
    subject: 'subjects'
  };
  const path = destination === 'profile'
    ? `${currentUser.id}/profile/avatar.${extension}`
    : `${currentUser.id}/${imageFolders[destination]}/${itemId}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from(uploadBucket).upload(path, file, {
    upsert: destination === 'profile',
    contentType: file.type
  });
  if (error) throw error;
  return { path, url: await signImageUrl(path) };
}

async function saveLocalEntityImage(collection, itemId, file) {
  const image = await storeLocalImage(file, collection, itemId);
  const data = copyData(window.Floresce.getData());
  const item = data[collection].find(entry => String(entry.id) === String(itemId));
  if (!item) {
    await removeLocalImages([image.path]);
    throw new Error('O item selecionado não foi encontrado.');
  }
  const previousPath = item.imagePath;
  item.imagePath = image.path;
  item.imageUrl = image.url;
  window.Floresce.setData(data);
  window.Floresce.persistData();
  window.Floresce.showNotice(`Imagem salva neste dispositivo para ${item.title}.`);
  if (previousPath?.startsWith('local:') && previousPath !== image.path) {
    try {
      await removeLocalImages([previousPath]);
    } catch (error) {
      window.Floresce.showNotice(`Imagem atualizada, mas a anterior não pôde ser removida: ${error.message}`, true);
    }
  }
}

async function saveLocalSavingsGoalImage(goalId, file) {
  const image = await storeLocalImage(file, 'savings-goals', goalId);
  const data = copyData(window.Floresce.getData());
  const goal = (data.preferences.savingsGoals || []).find(item => String(item.id) === String(goalId));
  if (!goal) {
    await removeLocalImages([image.path]);
    throw new Error('A meta selecionada não foi encontrada.');
  }
  const previousPath = goal.imagePath;
  goal.imagePath = image.path;
  goal.imageUrl = image.url;
  window.Floresce.setData(data);
  window.Floresce.persistData();
  window.Floresce.showNotice(`Imagem salva neste dispositivo para ${goal.title}.`);
  if (previousPath?.startsWith('local:') && previousPath !== image.path) {
    try {
      await removeLocalImages([previousPath]);
    } catch (error) {
      window.Floresce.showNotice(`Imagem atualizada, mas a anterior não pôde ser removida: ${error.message}`, true);
    }
  }
}

async function saveLocalProfileImage(file) {
  const image = await storeLocalImage(file, 'profile', 'avatar');
  const previousPath = localStorage.getItem(localProfileImageKey);
  try {
    localStorage.setItem(localProfileImageKey, image.path);
  } catch (error) {
    await removeLocalImages([image.path]);
    throw error;
  }
  const preferences = window.Floresce.getData().preferences;
  window.Floresce.setAccount({
    authenticated: false,
    displayName: preferences.displayName,
    avatarUrl: image.url
  });
  window.Floresce.showNotice('Foto salva neste dispositivo.');
  if (previousPath && previousPath !== image.path) {
    try {
      await removeLocalImages([previousPath]);
    } catch (error) {
      window.Floresce.showNotice(`Foto atualizada, mas a anterior não pôde ser removida: ${error.message}`, true);
    }
  }
}

async function saveProfileImage(file) {
  try {
    if (!currentUser) {
      await saveLocalProfileImage(file);
      return;
    }
    const previousPath = currentProfile?.avatar_path;
    const image = await uploadImage(file, 'profile');
    const { data, error } = await supabase.from('profiles')
      .upsert({ id: currentUser.id, display_name: currentProfile.display_name, avatar_path: image.path })
      .select('display_name, avatar_path')
      .single();
    if (error) throw error;
    currentProfile = data;
    window.Floresce.setAccount({
      authenticated: true,
      email: currentUser.email || '',
      displayName: data.display_name,
      avatarUrl: image.url
    });
    window.Floresce.showNotice('Foto de perfil atualizada.');
    if (previousPath && previousPath !== image.path) {
      try {
        await removeUploadedImages([previousPath]);
      } catch (error) {
        window.Floresce.showNotice(`Foto atualizada, mas a anterior não pôde ser excluída: ${error.message}`, true);
      }
    }
  } catch (error) {
    showError(error, 'Não foi possível enviar sua foto');
  }
}

async function saveSubjectImage(subjectId, file) {
  try {
    if (!currentUser) {
      await saveLocalEntityImage('subjects', subjectId, file);
      return;
    }
    const image = await uploadImage(file, 'subject', subjectId);
    const data = copyData(window.Floresce.getData());
    const subject = data.subjects.find(item => String(item.id) === String(subjectId));
    if (!subject) throw new Error('A matéria selecionada não foi encontrada.');
    const previousPath = subject.imagePath;
    subject.imagePath = image.path;
    subject.imageUrl = image.url;
    window.Floresce.setData(data);
    window.dispatchEvent(new Event('floresce:data-updated'));
    window.Floresce.showNotice(`Imagem adicionada a ${subject.title}.`);
    if (previousPath && previousPath !== image.path) {
      try {
        await removeUploadedImages([previousPath]);
      } catch (error) {
        window.Floresce.showNotice(`Imagem atualizada, mas a anterior não pôde ser excluída: ${error.message}`, true);
      }
    }
  } catch (error) {
    showError(error, 'Não foi possível enviar a imagem');
  }
}

async function saveActivityImage(activityId, file) {
  try {
    if (!currentUser) {
      await saveLocalEntityImage('activities', activityId, file);
      return;
    }
    const image = await uploadImage(file, 'activity', activityId);
    const data = copyData(window.Floresce.getData());
    const activity = data.activities.find(item => String(item.id) === String(activityId));
    if (!activity) throw new Error('A atividade selecionada não foi encontrada.');
    const previousPath = activity.imagePath;
    activity.imagePath = image.path;
    activity.imageUrl = image.url;
    window.Floresce.setData(data);
    window.dispatchEvent(new Event('floresce:data-updated'));
    window.Floresce.showNotice(`Imagem adicionada a ${activity.title}.`);
    if (previousPath && previousPath !== image.path) {
      try {
        await removeUploadedImages([previousPath]);
      } catch (error) {
        window.Floresce.showNotice(`Imagem atualizada, mas a anterior não pôde ser excluída: ${error.message}`, true);
      }
    }
  } catch (error) {
    showError(error, 'Não foi possível enviar a imagem');
  }
}

async function saveRoutineImage(routineId, file) {
  try {
    if (!currentUser) {
      await saveLocalEntityImage('routines', routineId, file);
      return;
    }
    const image = await uploadImage(file, 'routine', routineId);
    const data = copyData(window.Floresce.getData());
    const routine = data.routines.find(item => String(item.id) === String(routineId));
    if (!routine) throw new Error('A rotina selecionada não foi encontrada.');
    const previousPath = routine.imagePath;
    routine.imagePath = image.path;
    routine.imageUrl = image.url;
    window.Floresce.setData(data);
    window.dispatchEvent(new Event('floresce:data-updated'));
    window.Floresce.showNotice(`Imagem adicionada à rotina ${routine.title}.`);
    if (previousPath && previousPath !== image.path) {
      try {
        await removeUploadedImages([previousPath]);
      } catch (error) {
        window.Floresce.showNotice(`Imagem atualizada, mas a anterior não pôde ser excluída: ${error.message}`, true);
      }
    }
  } catch (error) {
    showError(error, 'Não foi possível enviar a imagem');
  }
}

async function saveBookImage(bookId, file) {
  try {
    if (!currentUser) {
      await saveLocalEntityImage('books', bookId, file);
      return;
    }
    const image = await uploadImage(file, 'book', bookId);
    const data = copyData(window.Floresce.getData());
    const book = data.books.find(item => String(item.id) === String(bookId));
    if (!book) throw new Error('O livro selecionado não foi encontrado.');
    const previousPath = book.imagePath;
    book.imagePath = image.path;
    book.imageUrl = image.url;
    window.Floresce.setData(data);
    window.dispatchEvent(new Event('floresce:data-updated'));
    window.Floresce.showNotice(`Capa adicionada a ${book.title}.`);
    if (previousPath && previousPath !== image.path) {
      try {
        await removeUploadedImages([previousPath]);
      } catch (error) {
        window.Floresce.showNotice(`Capa atualizada, mas a anterior não pôde ser excluída: ${error.message}`, true);
      }
    }
  } catch (error) {
    showError(error, 'Não foi possível enviar a capa');
  }
}

async function saveEssayImage(essayId, file) {
  try {
    if (!currentUser) {
      await saveLocalEntityImage('essays', essayId, file);
      return;
    }
    const image = await uploadImage(file, 'essay', essayId);
    const data = copyData(window.Floresce.getData());
    const essay = data.essays.find(item => String(item.id) === String(essayId));
    if (!essay) throw new Error('O rascunho selecionado não foi encontrado.');
    const previousPath = essay.imagePath;
    essay.imagePath = image.path;
    essay.imageUrl = image.url;
    window.Floresce.setData(data);
    window.dispatchEvent(new Event('floresce:data-updated'));
    window.Floresce.showNotice(`Imagem salva no rascunho ${essay.title}.`);
    if (previousPath && previousPath !== image.path) {
      try {
        await removeUploadedImages([previousPath]);
      } catch (error) {
        window.Floresce.showNotice(`Imagem atualizada, mas a anterior não pôde ser excluída: ${error.message}`, true);
      }
    }
  } catch (error) {
    showError(error, 'Não foi possível salvar a imagem do rascunho');
  }
}

async function saveSavingsGoalImage(goalId, file) {
  try {
    if (!currentUser) {
      await saveLocalSavingsGoalImage(goalId, file);
      return;
    }
    const currentData = copyData(window.Floresce.getData());
    const currentGoal = (currentData.preferences.savingsGoals || []).find(item => String(item.id) === String(goalId));
    if (!currentGoal) throw new Error('A meta selecionada não foi encontrada.');
    const image = await uploadImage(file, 'savingsGoal', goalId);
    const goal = (currentData.preferences.savingsGoals || []).find(item => String(item.id) === String(goalId));
    const previousPath = goal.imagePath;
    goal.imagePath = image.path;
    goal.imageUrl = image.url;
    window.Floresce.setData(currentData);
    window.dispatchEvent(new Event('floresce:data-updated'));
    window.Floresce.showNotice(`Imagem adicionada à meta ${goal.title}.`);
    if (previousPath && previousPath !== image.path) {
      try {
        await removeUploadedImages([previousPath]);
      } catch (error) {
        window.Floresce.showNotice(`Imagem atualizada, mas a anterior não pôde ser excluída: ${error.message}`, true);
      }
    }
  } catch (error) {
    showError(error, 'Não foi possível salvar a imagem da meta');
  }
}

async function removeUploadedImages(paths) {
  if (!Array.isArray(paths) || paths.length === 0) return;
  await removeLocalImages(paths);
  const remotePaths = paths.filter(path => typeof path === 'string' && !path.startsWith('local:'));
  if (remotePaths.length === 0) return;
  if (!currentUser) throw new Error('Entre na sua conta para excluir imagens sincronizadas.');
  const userPrefix = `${currentUser.id}/`;
  if (remotePaths.some(path => typeof path !== 'string' || !path.startsWith(userPrefix))) {
    throw new Error('A imagem selecionada não pertence à sua conta.');
  }
  const { error } = await supabase.storage.from(uploadBucket).remove(remotePaths);
  if (error) throw error;
}

async function removeProfileImage() {
  if (!currentUser) {
    const previousPath = localStorage.getItem(localProfileImageKey);
    if (previousPath) await removeLocalImages([previousPath]);
    localStorage.removeItem(localProfileImageKey);
    const displayName = window.Floresce.getData().preferences.displayName;
    window.Floresce.setAccount({ authenticated: false, displayName });
    window.Floresce.showNotice('Foto de perfil removida.');
    return;
  }
  if (!currentProfile) throw new Error('O perfil da conta ainda não foi carregado.');
  const previousPath = currentProfile.avatar_path;
  const { data, error } = await supabase.from('profiles')
    .update({ avatar_path: null })
    .eq('id', currentUser.id)
    .select('display_name, avatar_path')
    .single();
  if (error) throw error;
  currentProfile = data;
  window.Floresce.setAccount({
    authenticated: true,
    email: currentUser.email || '',
    displayName: data.display_name,
    avatarUrl: ''
  });
  if (previousPath) {
    try {
      await removeUploadedImages([previousPath]);
    } catch (error) {
      window.Floresce.showNotice(`Foto removida do perfil, mas o arquivo antigo não pôde ser excluído: ${error.message}`, true);
      return;
    }
  }
  window.Floresce.showNotice('Foto de perfil removida.');
}

async function saveProfileName(displayName) {
  if (!currentUser) return;
  const { data, error } = await supabase.from('profiles')
    .update({ display_name: displayName })
    .eq('id', currentUser.id)
    .select('display_name, avatar_path')
    .single();
  if (error) throw error;
  currentProfile = data;
  const avatarUrl = data.avatar_path ? await signImageUrl(data.avatar_path) : '';
  window.Floresce.setAccount({
    authenticated: true,
    email: currentUser.email || '',
    displayName: data.display_name,
    avatarUrl
  });
}

document.querySelectorAll('[data-auth-mode]').forEach(button => {
  button.addEventListener('click', () => setAuthMode(button.dataset.authMode));
});

document.getElementById('auth-close-button').addEventListener('click', () => accountDialog.close());
accountDialog.addEventListener('click', event => {
  if (event.target === accountDialog) accountDialog.close();
});

authForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!supabase) return;
  if (authMode === 'recovery') {
    authSubmit.disabled = true;
    try {
      const { error } = await supabase.auth.updateUser({ password: authPassword.value });
      if (error) throw error;
      authPassword.value = '';
      authForm.hidden = true;
      authSignoutButton.hidden = false;
      setMessage('Senha atualizada. Sua conta está conectada neste dispositivo.');
    } catch (error) {
      showError(error, 'Não foi possível atualizar sua senha');
    } finally {
      authSubmit.disabled = false;
    }
    return;
  }
  const email = authEmail.value.trim();
  const password = authPassword.value;
  authSubmit.disabled = true;
  setMessage(authMode === 'signup' ? 'Criando sua conta…' : 'Entrando…');
  try {
    if (authMode === 'signup') {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: authName.value.trim() },
          emailRedirectTo: appRedirectUrl
        }
      });
      if (error) throw error;
      if (data.session && data.user) {
        await startUserSession(data.user);
        accountDialog.close();
      } else {
        setMessage('Conta criada. Confira seu e-mail e confirme o endereço antes de entrar.');
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (!data.user) throw new Error('O serviço não retornou os dados da conta.');
      await startUserSession(data.user);
      accountDialog.close();
    }
  } catch (error) {
    showError(error, 'Não foi possível concluir o acesso');
  } finally {
    authSubmit.disabled = false;
    authSubmit.textContent = authMode === 'signup' ? 'Criar conta' : 'Entrar';
  }
});

authResetButton.addEventListener('click', async () => {
  if (!supabase) return;
  if (!authEmail.value.trim()) {
    authEmail.reportValidity();
    authEmail.focus();
    return;
  }
  authResetButton.disabled = true;
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(authEmail.value.trim(), {
      redirectTo: appRedirectUrl
    });
    if (error) throw error;
    setMessage('Enviamos um link para redefinir sua senha. Confira sua caixa de entrada.');
  } catch (error) {
    showError(error, 'Não foi possível enviar o link de recuperação');
  } finally {
    authResetButton.disabled = false;
  }
});

authSignoutButton.addEventListener('click', async () => {
  if (!supabase) return;
  authSignoutButton.disabled = true;
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    endUserSession();
    accountDialog.close();
  } catch (error) {
    showError(error, 'Não foi possível sair da conta');
  } finally {
    authSignoutButton.disabled = false;
  }
});

window.addEventListener('floresce:data-updated', handleDataChange);
window.addEventListener('floresce:upload-profile-image', event => {
  if (event.detail?.file instanceof File) void saveProfileImage(event.detail.file);
});
window.addEventListener('floresce:upload-subject-image', event => {
  if (event.detail?.file instanceof File) void saveSubjectImage(event.detail.subjectId, event.detail.file);
});
window.addEventListener('floresce:upload-activity-image', event => {
  if (event.detail?.file instanceof File) void saveActivityImage(event.detail.activityId, event.detail.file);
});
window.addEventListener('floresce:upload-routine-image', event => {
  if (event.detail?.file instanceof File) void saveRoutineImage(event.detail.routineId, event.detail.file);
});
window.addEventListener('floresce:upload-book-image', event => {
  if (event.detail?.file instanceof File) void saveBookImage(event.detail.bookId, event.detail.file);
});
window.addEventListener('floresce:upload-essay-image', event => {
  if (event.detail?.file instanceof File) void saveEssayImage(event.detail.essayId, event.detail.file);
});
window.addEventListener('floresce:upload-savings-goal-image', event => {
  if (event.detail?.file instanceof File) void saveSavingsGoalImage(event.detail.goalId, event.detail.file);
});
window.addEventListener('floresce:delete-storage-images', event => {
  const paths = event.detail?.paths;
  if (Array.isArray(paths)) {
    void removeUploadedImages(paths).catch(error => showError(error, 'Não foi possível excluir a imagem'));
  }
});
window.addEventListener('floresce:remove-profile-image', () => {
  void removeProfileImage().catch(error => showError(error, 'Não foi possível remover sua foto'));
});
window.addEventListener('floresce:update-profile', event => {
  const displayName = event.detail?.displayName;
  if (typeof displayName === 'string') {
    void saveProfileName(displayName).catch(error => showError(error, 'Não foi possível salvar seu nome'));
  }
});

if (!supabaseUrl || !supabaseAnonKey) {
  setupNote.textContent = 'Login e sincronização entre dispositivos não estão conectados. Seus dados e imagens continuam salvos neste navegador.';
  window.Floresce.setAccount({ authenticated: false });
  authForm.hidden = true;
  document.querySelector('.auth-tabs').hidden = true;
  authResetButton.hidden = true;
  void restoreLocalMedia().catch(error => showError(error, 'Não foi possível restaurar suas imagens locais'));
} else {
  supabase = createClient(supabaseUrl, supabaseAnonKey);
  setupNote.textContent = 'Crie sua conta para sincronizar matérias, tarefas, rotinas e imagens com segurança.';
  setAuthMode('login');
  window.Floresce.setAccount({ authenticated: false });
  const localMediaReady = restoreLocalMedia().catch(error => showError(error, 'Não foi possível restaurar suas imagens locais'));

  supabase.auth.onAuthStateChange((event, session) => {
    window.setTimeout(async () => {
      await localMediaReady;
      if (session?.user) {
        if (currentUser?.id === session.user.id && sessionReady) {
          if (event === 'PASSWORD_RECOVERY') setPasswordRecoveryMode();
          return;
        }
        try {
          await startUserSession(session.user);
          if (event === 'PASSWORD_RECOVERY') setPasswordRecoveryMode();
        } catch (error) {
          showError(error, 'Não foi possível carregar sua conta');
        }
      } else {
        endUserSession();
      }
    }, 0);
  });

  supabase.auth.getSession().then(async ({ data, error }) => {
    if (error) throw error;
    await localMediaReady;
    if (data.session?.user) await startUserSession(data.session.user);
  }).catch(error => {
    showError(error, 'Não foi possível verificar sua sessão');
  });
}
