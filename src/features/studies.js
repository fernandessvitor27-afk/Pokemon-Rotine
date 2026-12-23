const initialTasks = [
  { id: 1, title: 'Revisar funções do 2º grau', subject: 'Matemática', time: '09:00', done: true },
  { id: 2, title: 'Ler capítulo 4 — Dom Casmurro', subject: 'Português', time: '10:30', done: true },
  { id: 3, title: 'Fazer exercícios de ecologia', subject: 'Biologia', time: '14:00', done: false },
  { id: 4, title: 'Resumo: Era Vargas', subject: 'História', time: '15:30', done: false },
  { id: 5, title: 'Revisar anotações da aula', subject: 'Matemática', time: '16:30', done: false },
  { id: 6, title: '10 questões de interpretação', subject: 'Português', time: '17:00', done: false }
];
const initialSubjects = [
  { id: 1, title: 'Matemática', description: 'Funções e gráficos', progress: 68, imagePath: null, imageUrl: null },
  { id: 2, title: 'Português', description: 'Literatura brasileira', progress: 45, imagePath: null, imageUrl: null },
  { id: 3, title: 'Biologia', description: 'Ecologia e ambiente', progress: 82, imagePath: null, imageUrl: null },
  { id: 4, title: 'História', description: 'Brasil República', progress: 32, imagePath: null, imageUrl: null }
];
const initialRoutines = [
  { id: 1, title: 'Preparar meu cantinho de estudos', time: '08:30', done: false },
  { id: 2, title: 'Revisar o que aprendi hoje', time: '16:00', done: false },
  { id: 3, title: 'Separar os materiais de amanhã', time: null, done: false }
];
const taskStorageKey = 'floresce-tasks-v1';
const subjectStorageKey = 'floresce-subjects-v1';
const routineStorageKey = 'floresce-routines-v1';
const activityStorageKey = 'floresce-activities-v1';
const essayStorageKey = 'floresce-essays-v1';
const bookStorageKey = 'floresce-books-v1';
const preferencesStorageKey = 'floresce-profile-preferences-v1';
const accessibilityStorageKey = 'floresce-accessibility-v1';
const themeStorageKey = 'floresce-theme-v1';
const accessibilityColorThemes = ['purple', 'red', 'green', 'blue', 'black', 'gold', 'pink', 'teal'];
const profilePalettes = ['vaporeon', 'cream', 'ocean', 'lavender'];
const languageLevels = ['Iniciante', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

function createDefaultLanguageTrackers() {
  return [{
    id: 'english-language-track',
    name: 'Inglês',
    level: 'Iniciante',
    weeklyGoalMinutes: 120,
    sessions: []
  }];
}

function isValidLanguageTracker(tracker) {
  return tracker !== null && typeof tracker === 'object' &&
    typeof tracker.id === 'string' && typeof tracker.name === 'string' && tracker.name.trim().length > 0 &&
    languageLevels.includes(tracker.level) &&
    Number.isInteger(tracker.weeklyGoalMinutes) && tracker.weeklyGoalMinutes >= 1 && tracker.weeklyGoalMinutes <= 10080 &&
    Array.isArray(tracker.sessions) && tracker.sessions.every(session =>
      session !== null && typeof session === 'object' &&
      typeof session.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(session.date) &&
      Number.isInteger(session.minutes) && session.minutes >= 1 && session.minutes <= 1440
    );
}

function isValidSavingsGoal(goal) {
  return goal !== null && typeof goal === 'object' &&
    typeof goal.id === 'string' && typeof goal.title === 'string' &&
    Number.isSafeInteger(goal.targetCents) && goal.targetCents > 0 &&
    Number.isSafeInteger(goal.savedCents) && goal.savedCents >= 0 &&
    (typeof goal.imagePath === 'string' || goal.imagePath === null || goal.imagePath === undefined) &&
    (typeof goal.imageUrl === 'string' || goal.imageUrl === null || goal.imageUrl === undefined);
}

let tasks = loadTasks();
let subjects = loadStoredList(subjectStorageKey, initialSubjects, item =>
  Number.isInteger(item.id) && typeof item.title === 'string' &&
  typeof item.description === 'string' && Number.isInteger(item.progress)
).map(subject => ({ ...subject, imageUrl: null }));
let routines = loadStoredList(routineStorageKey, initialRoutines, item =>
  (Number.isInteger(item.id) || typeof item.id === 'string') && typeof item.title === 'string' &&
  typeof item.done === 'boolean' && (typeof item.time === 'string' || item.time === null) &&
  (item.type === undefined || ['study', 'language', 'gym'].includes(item.type)) &&
  (item.language === undefined || typeof item.language === 'string' || item.language === null) &&
  (typeof item.imagePath === 'string' || item.imagePath === null || item.imagePath === undefined)
).map(routine => ({ ...routine, imagePath: routine.imagePath || null, imageUrl: null }));
let activities = loadStoredList(activityStorageKey, [], item =>
  (Number.isInteger(item.id) || typeof item.id === 'string') &&
  typeof item.title === 'string' && typeof item.details === 'string' &&
  ['language', 'gym', 'hobby', 'entertainment', 'movie', 'series', 'game'].includes(item.type) &&
  typeof item.done === 'boolean' &&
  (typeof item.language === 'string' || item.language === null) &&
  isValidCompletionDates(item.completionDates) &&
  (typeof item.imagePath === 'string' || item.imagePath === null || item.imagePath === undefined)
).map(activity => ({ ...activity, imageUrl: null }));
let essays = loadStoredList(essayStorageKey, [], item =>
  (Number.isInteger(item.id) || typeof item.id === 'string') &&
  typeof item.title === 'string' && typeof item.theme === 'string' &&
  typeof item.content === 'string' && typeof item.updatedAt === 'string' &&
  (item.fontFamily === undefined || ['Georgia', 'Arial', 'Verdana', 'Times New Roman'].includes(item.fontFamily)) &&
  (item.textColor === undefined || /^#[0-9a-fA-F]{6}$/.test(item.textColor)) &&
  (typeof item.imagePath === 'string' || item.imagePath === null || item.imagePath === undefined)
).map(essay => ({ ...essay, imagePath: essay.imagePath || null, imageUrl: null }));
let books = loadStoredList(bookStorageKey, [], item =>
  (Number.isInteger(item.id) || typeof item.id === 'string') &&
  typeof item.title === 'string' && typeof item.author === 'string' &&
  ['want', 'reading', 'done'].includes(item.status) &&
  typeof item.notes === 'string' &&
  (typeof item.imagePath === 'string' || item.imagePath === null || item.imagePath === undefined)
).map(book => ({ ...book, imageUrl: null }));
let profilePreferences = loadProfilePreferences();
let accessibilitySettings = loadAccessibilitySettings();
let isDarkMode = loadThemePreference();
let activeFilter = 'pendentes';
let editingTaskId = null;
let durationSeconds = 25 * 60;
let secondsLeft = durationSeconds;
let timerInterval = null;

function loadThemePreference() {
  try {
    const saved = localStorage.getItem(themeStorageKey);
    return saved ? JSON.parse(saved) === 'dark' : false;
  } catch (error) {
    console.error('Não foi possível carregar o tema salvo.', error);
    return false;
  }
}

function loadStoredList(key, fallback, isValidEntry) {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return fallback;
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) && parsed.every(isValidEntry) ? parsed : fallback;
  } catch (error) {
    console.error(`Não foi possível carregar os dados salvos em ${key}.`, error);
    return fallback;
  }
}

function loadProfilePreferences() {
  try {
    const saved = localStorage.getItem(preferencesStorageKey);
    const parsed = saved ? JSON.parse(saved) : {};
    return {
      displayName: typeof parsed.displayName === 'string' ? parsed.displayName : '',
      palette: profilePalettes.includes(parsed.palette) ? parsed.palette : 'vaporeon',
      savingsGoals: Array.isArray(parsed.savingsGoals) && parsed.savingsGoals.every(isValidSavingsGoal)
        ? parsed.savingsGoals
        : [],
      languageTrackers: Array.isArray(parsed.languageTrackers) && parsed.languageTrackers.every(isValidLanguageTracker)
        ? parsed.languageTrackers
        : createDefaultLanguageTrackers()
    };
  } catch (error) {
    console.error('Não foi possível carregar as preferências do perfil.', error);
    return { displayName: '', palette: 'vaporeon', savingsGoals: [], languageTrackers: createDefaultLanguageTrackers() };
  }
}

function saveStoredValue(key, value) {
  const isStudyData = [
    taskStorageKey, subjectStorageKey, routineStorageKey, activityStorageKey,
    essayStorageKey, bookStorageKey, preferencesStorageKey
  ].includes(key);
  if (!isStudyData || document.body.dataset.authenticated !== 'true') {
    try {
      localStorage.setItem(key, JSON.stringify(serializeStoredValue(key, value)));
    } catch (error) {
      console.error(`Não foi possível salvar os dados em ${key}.`, error);
    }
  }
  if (isStudyData) {
    window.dispatchEvent(new Event('floresce:data-updated'));
  }
}

function persistAppData() {
  if (document.body.dataset.authenticated !== 'true') {
    [
      [taskStorageKey, tasks],
      [subjectStorageKey, subjects],
      [routineStorageKey, routines],
      [activityStorageKey, activities],
      [essayStorageKey, essays],
      [bookStorageKey, books],
      [preferencesStorageKey, profilePreferences]
    ].forEach(([key, value]) => {
      try {
        localStorage.setItem(key, JSON.stringify(serializeStoredValue(key, value)));
      } catch (error) {
        console.error(`Não foi possível salvar os dados em ${key}.`, error);
      }
    });
  }
  window.dispatchEvent(new Event('floresce:data-updated'));
}

function serializeStoredValue(key, value) {
  const imageListKeys = [subjectStorageKey, activityStorageKey, essayStorageKey, bookStorageKey];
  if (key === preferencesStorageKey && value && Array.isArray(value.savingsGoals)) {
    return {
      ...value,
      savingsGoals: value.savingsGoals.map(goal => ({ ...goal, imageUrl: null }))
    };
  }
  if (!imageListKeys.includes(key) || !Array.isArray(value)) return value;
  return value.map(item => ({ ...item, imageUrl: null }));
}

function loadAccessibilitySettings() {
  try {
    const saved = localStorage.getItem(accessibilityStorageKey);
    const settings = saved ? JSON.parse(saved) : {};
    const savedColorTheme = settings['color-theme'] === 'purple' && settings['color-theme-custom'] !== true
      ? 'profile'
      : settings['color-theme'];
    return {
      'high-contrast': settings['high-contrast'] === true,
      'text-size': [100, 105, 110, 115, 120, 125].includes(settings['text-size']) ? settings['text-size'] : 100,
      'reduced-motion': settings['reduced-motion'] === true,
      'simple-font': settings['simple-font'] === true,
      'color-theme': savedColorTheme === 'profile' || accessibilityColorThemes.includes(savedColorTheme) ? savedColorTheme : 'profile',
      'color-theme-custom': settings['color-theme-custom'] === true
    };
  } catch (error) {
    console.error('Não foi possível carregar as opções de acessibilidade.', error);
    return { 'high-contrast': false, 'text-size': 100, 'reduced-motion': false, 'simple-font': false, 'color-theme': 'profile', 'color-theme-custom': false };
  }
}

function applyTheme() {
  document.documentElement.classList.toggle('dark-mode', isDarkMode);
  const label = isDarkMode ? 'Ativar modo claro' : 'Ativar modo escuro';
  document.getElementById('theme-toggle').setAttribute('aria-label', label);
  document.getElementById('theme-toggle').title = label;
}

function applyProfilePreferences() {
  document.documentElement.dataset.palette = profilePreferences.palette;
  document.getElementById('profile-display-name').value = profilePreferences.displayName;
  document.querySelectorAll('[name="palette"]').forEach(input => {
    input.checked = input.value === profilePreferences.palette;
  });
  const name = profilePreferences.displayName.trim();
  document.getElementById('greeting').textContent = name ? `Oi, ${name}` : 'Oi, estudante';
  document.getElementById('profile-name').textContent = name || 'Meu cantinho';
}

function loadTasks() {
  try {
    const saved = localStorage.getItem(taskStorageKey);
    if (!saved) return initialTasks;
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || !parsed.every(task =>
      Number.isInteger(task.id) && typeof task.title === 'string' &&
      typeof task.subject === 'string' && typeof task.done === 'boolean' &&
       (typeof task.time === 'string' || task.time === null) &&
       isValidCompletionDates(task.completionDates)
    )) return initialTasks;
    return parsed;
  } catch (error) {
    console.error('Não foi possível carregar suas tarefas salvas.', error);
    return initialTasks;
  }
}

function saveTasks() {
  if (document.body.dataset.authenticated !== 'true') {
    try {
      localStorage.setItem(taskStorageKey, JSON.stringify(tasks));
    } catch (error) {
      console.error('Não foi possível salvar suas tarefas.', error);
    }
  }
  window.dispatchEvent(new Event('floresce:data-updated'));
}

function isValidCompletionDates(completionDates) {
  return completionDates === undefined || (
    Array.isArray(completionDates) &&
    completionDates.every(date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date))
  );
}

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getCurrentWeekDays() {
  const today = new Date();
  const daysSinceMonday = (today.getDay() + 6) % 7;
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysSinceMonday);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index);
    return {
      date,
      key: localDateKey(date),
      label: new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(date).replace('.', ''),
      fullLabel: new Intl.DateTimeFormat('pt-BR', { weekday: 'long' }).format(date)
    };
  });
}

function recordTaskCompletion(task) {
  const days = getCurrentWeekDays();
  const currentWeek = new Set(days.map(day => day.key));
  const todayKey = localDateKey(new Date());
  const completionDates = Array.isArray(task.completionDates)
    ? task.completionDates.filter(date => currentWeek.has(date))
    : [];
  if (!completionDates.includes(todayKey)) completionDates.push(todayKey);
  task.completionDates = completionDates;
}

function renderWeeklyProgress() {
  const chart = document.getElementById('weekly-progress-chart');
  const days = getCurrentWeekDays();
  const taskCounts = days.map(day => tasks.reduce((total, task) =>
    total + (task.completionDates?.includes(day.key) ? 1 : 0), 0
  ));
  const activityCounts = days.map(day => activities.reduce((total, activity) =>
    total + (activity.type !== 'gym' && activity.completionDates?.includes(day.key) ? 1 : 0), 0
  ));
  const trainingCounts = days.map(day => activities.reduce((total, activity) =>
    total + (activity.type === 'gym' && activity.completionDates?.includes(day.key) ? 1 : 0), 0
  ));
  const counts = days.map((day, index) => taskCounts[index] + activityCounts[index] + trainingCounts[index]);
  const highestCount = Math.max(...counts, 1);
  const taskTotal = taskCounts.reduce((sum, count) => sum + count, 0);
  const activityTotal = activityCounts.reduce((sum, count) => sum + count, 0);
  const trainingTotal = trainingCounts.reduce((sum, count) => sum + count, 0);
  const total = taskTotal + activityTotal + trainingTotal;
  const formatDate = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' });

  chart.replaceChildren();
  chart.setAttribute('aria-label', days.map((day, index) =>
    `${day.fullLabel}: ${counts[index]} ${counts[index] === 1 ? 'conclusão' : 'conclusões'}, ` +
    `${taskCounts[index]} de estudo, ${activityCounts[index]} de tempo livre e ${trainingCounts[index]} de treino`
  ).join('; '));
  days.forEach((day, index) => {
    const count = counts[index];
    const dayColumn = document.createElement('div');
    dayColumn.className = 'weekly-progress-day';
    dayColumn.setAttribute('aria-hidden', 'true');

    const countLabel = document.createElement('span');
    countLabel.className = 'weekly-progress-count';
    countLabel.textContent = count ? String(count) : '';

    const track = document.createElement('div');
    track.className = 'weekly-progress-track';
    const taskBar = document.createElement('span');
    taskBar.className = 'weekly-progress-bar weekly-progress-study';
    taskBar.style.height = `${taskCounts[index] / highestCount * 100}%`;
    const activityBar = document.createElement('span');
    activityBar.className = 'weekly-progress-bar weekly-progress-life';
    activityBar.style.height = `${activityCounts[index] / highestCount * 100}%`;
    const trainingBar = document.createElement('span');
    trainingBar.className = 'weekly-progress-bar weekly-progress-training';
    trainingBar.style.height = `${trainingCounts[index] / highestCount * 100}%`;
    track.append(taskBar, activityBar, trainingBar);

    const dayLabel = document.createElement('span');
    dayLabel.className = 'weekly-progress-day-label';
    dayLabel.textContent = day.label;

    dayColumn.append(countLabel, track, dayLabel);
    chart.append(dayColumn);
  });

  document.getElementById('weekly-progress-range').textContent =
    `${formatDate.format(days[0].date)} – ${formatDate.format(days[6].date)}`;
  document.getElementById('weekly-progress-total').textContent =
    `${total} ${total === 1 ? 'conclusão' : 'conclusões'}`;
  document.getElementById('weekly-progress-note').textContent = total
    ? `${taskTotal} de estudo, ${activityTotal} de tempo livre e ${trainingTotal} de treino nesta semana.`
    : 'Conclua uma tarefa, atividade ou treino para iniciar o progresso desta semana.';
}

function updateTaskSubjectOptions() {
  const select = document.getElementById('task-subject');
  const previousValue = select.value;
  select.replaceChildren();
  subjects.forEach(subject => {
    const option = document.createElement('option');
    option.value = subject.title;
    option.textContent = subject.title;
    select.append(option);
  });
  const otherOption = document.createElement('option');
  otherOption.value = 'Outra';
  otherOption.textContent = 'Outra';
  select.append(otherOption);
  if (Array.from(select.options).some(option => option.value === previousValue)) {
    select.value = previousValue;
  }
}

function renderSubjects() {
  const grid = document.getElementById('subject-grid');
  grid.replaceChildren();
  document.getElementById('subject-stat').textContent = subjects.length;
  document.getElementById('subject-count').textContent = `· ${subjects.length} ${subjects.length === 1 ? 'matéria' : 'matérias'} no seu jardim`;
  if (subjects.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-tasks';
    empty.textContent = 'Seu jardim está esperando a primeira matéria.';
    grid.append(empty);
  }
  const palettes = ['subject-purple', 'subject-pink', 'subject-green', 'subject-yellow', 'subject-blue', 'subject-coral'];
  subjects.forEach((subject, index) => {
    const card = document.createElement('article');
    card.className = `subject-card ${palettes[index % palettes.length]}`;
    const top = document.createElement('div');
    top.className = 'subject-top';
    const deleteSubjectButton = document.createElement('button');
    deleteSubjectButton.className = 'subject-delete-button';
    deleteSubjectButton.type = 'button';
    deleteSubjectButton.textContent = 'Excluir';
    deleteSubjectButton.setAttribute('aria-label', `Excluir matéria ${subject.title}`);
    deleteSubjectButton.addEventListener('click', () => {
      if (!window.confirm(`Excluir a matéria "${subject.title}"? As tarefas já criadas serão mantidas.`)) return;
      if (subject.imagePath) {
        window.dispatchEvent(new CustomEvent('floresce:delete-storage-images', { detail: { paths: [subject.imagePath] } }));
      }
      subjects = subjects.filter(item => String(item.id) !== String(subject.id));
      saveStoredValue(subjectStorageKey, subjects);
      renderSubjects();
    });
    top.append(deleteSubjectButton);
    let subjectImage = null;
    if (subject.imageUrl) {
      const image = document.createElement('img');
      image.className = 'subject-preview';
      image.src = subject.imageUrl;
      image.alt = `Imagem anexada a ${subject.title}`;
      image.loading = 'lazy';
      subjectImage = image;
    }
    const title = document.createElement('h3');
    title.textContent = subject.title;
    const description = document.createElement('p');
    description.textContent = subject.description || 'Um novo espaço para aprender';
    const progress = document.createElement('div');
    progress.className = 'subject-progress';
    const track = document.createElement('span');
    const fill = document.createElement('i');
    fill.style.width = `${Math.min(Math.max(subject.progress, 0), 100)}%`;
    track.append(fill);
    const percentage = document.createElement('small');
    percentage.textContent = `${Math.min(Math.max(subject.progress, 0), 100)}%`;
    progress.append(track, percentage);
    const imageInput = document.createElement('input');
    imageInput.className = 'file-input-hidden';
    imageInput.type = 'file';
    imageInput.accept = 'image/png,image/jpeg,image/webp,image/gif';
    imageInput.setAttribute('aria-label', `Escolher imagem para ${subject.title}`);
    const imageButton = document.createElement('button');
    imageButton.className = 'subject-image-button';
    imageButton.type = 'button';
    imageButton.textContent = subject.imageUrl ? 'Trocar imagem' : 'Adicionar imagem';
    imageButton.title = document.body.dataset.authenticated === 'true'
      ? imageButton.textContent
      : `${imageButton.textContent}; será salva neste dispositivo`;
    imageButton.addEventListener('click', () => imageInput.click());
    imageInput.addEventListener('change', () => {
      const file = imageInput.files && imageInput.files[0];
      if (file) window.dispatchEvent(new CustomEvent('floresce:upload-subject-image', { detail: { subjectId: subject.id, file } }));
      imageInput.value = '';
    });
    card.append(top);
    if (subjectImage) card.append(subjectImage);
    card.append(title, description, progress, imageButton, imageInput);
    if (subject.imagePath) {
      const removeImageButton = document.createElement('button');
      removeImageButton.className = 'subject-remove-image-button';
      removeImageButton.type = 'button';
      removeImageButton.textContent = 'Excluir só a imagem';
      removeImageButton.dataset.localImage = String(subject.imagePath.startsWith('local:'));
      removeImageButton.disabled = document.body.dataset.authenticated !== 'true' && !subject.imagePath.startsWith('local:');
      removeImageButton.setAttribute('aria-label', `Excluir somente a imagem de ${subject.title}; manter a matéria`);
      removeImageButton.title = 'Remove somente a imagem; a matéria continua salva';
      removeImageButton.addEventListener('click', () => {
        window.dispatchEvent(new CustomEvent('floresce:delete-storage-images', { detail: { paths: [subject.imagePath] } }));
        subject.imagePath = null;
        subject.imageUrl = null;
        saveStoredValue(subjectStorageKey, subjects);
        renderSubjects();
      });
      card.append(removeImageButton);
    }
    grid.append(card);
  });
  updateTaskSubjectOptions();
}

function renderRoutines() {
  const list = document.getElementById('routine-list');
  list.replaceChildren();
  updateRoutineStats();
  if (routines.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-tasks';
    empty.textContent = 'Sua rotina começa com um hábito pequeno. Adicione o primeiro quando quiser.';
    list.append(empty);
    return;
  }

  routines.forEach(routine => {
    const row = document.createElement('article');
    row.className = `routine-row${routine.done ? ' is-done' : ''}`;
    if (routine.imageUrl) row.classList.add('has-image');
    if (routine.imagePath) row.classList.add('has-image-path');
    const checkbox = document.createElement('button');
    checkbox.className = 'task-checkbox routine-checkbox';
    checkbox.type = 'button';
    checkbox.setAttribute('aria-label', routine.done ? `Desmarcar rotina: ${routine.title}` : `Concluir rotina: ${routine.title}`);
    checkbox.setAttribute('aria-pressed', String(routine.done));
    checkbox.textContent = '';
    checkbox.addEventListener('click', () => {
      routine.done = !routine.done;
      saveStoredValue(routineStorageKey, routines);
      renderRoutines();
    });
    if (routine.imageUrl) {
      const image = document.createElement('img');
      image.className = 'routine-image';
      image.src = routine.imageUrl;
      image.alt = `Imagem de ${routine.title}`;
      image.loading = 'lazy';
      row.append(checkbox, image);
    } else {
      row.append(checkbox);
    }
    const info = document.createElement('div');
    info.className = 'routine-info';
    const title = document.createElement('h3');
    title.textContent = routine.title;
    info.append(title);
    const type = document.createElement('span');
    type.className = 'routine-type';
    type.textContent = routine.type === 'language' && routine.language
      ? `Idioma · ${routine.language}`
      : ({
        language: 'Idioma',
        gym: 'Treino'
      }[routine.type] || 'Estudos');
    info.append(type);
    const time = document.createElement('span');
    time.className = 'routine-time';
    time.textContent = routine.time ? `◷ ${routine.time}` : 'No seu ritmo';
    const imageInput = document.createElement('input');
    imageInput.className = 'file-input-hidden';
    imageInput.type = 'file';
    imageInput.accept = 'image/png,image/jpeg,image/webp,image/gif';
    imageInput.setAttribute('aria-label', `Escolher imagem para ${routine.title}`);
    const imageButton = document.createElement('button');
    imageButton.className = 'cancel-button routine-image-button';
    imageButton.type = 'button';
    imageButton.textContent = routine.imagePath ? 'Trocar imagem' : 'Adicionar imagem';
    imageButton.title = document.body.dataset.authenticated === 'true'
      ? imageButton.textContent
      : `${imageButton.textContent}; salva neste dispositivo`;
    imageButton.addEventListener('click', () => imageInput.click());
    imageInput.addEventListener('change', () => {
      const file = imageInput.files && imageInput.files[0];
      if (file) window.dispatchEvent(new CustomEvent('floresce:upload-routine-image', {
        detail: { routineId: routine.id, file }
      }));
      imageInput.value = '';
    });
    const actions = document.createElement('div');
    actions.className = 'routine-actions';
    actions.append(imageButton, imageInput);
    const remove = document.createElement('button');
    remove.className = 'routine-remove-button';
    remove.type = 'button';
    remove.textContent = 'Excluir';
    remove.setAttribute('aria-label', `Excluir rotina ${routine.title}`);
    remove.addEventListener('click', () => {
      if (routine.imagePath) {
        window.dispatchEvent(new CustomEvent('floresce:delete-storage-images', { detail: { paths: [routine.imagePath] } }));
      }
      routines = routines.filter(item => String(item.id) !== String(routine.id));
      saveStoredValue(routineStorageKey, routines);
      renderRoutines();
    });
    row.append(info, time);
    if (routine.imagePath) {
      const removeImage = document.createElement('button');
      removeImage.className = 'cancel-button routine-remove-image-button';
      removeImage.type = 'button';
      removeImage.textContent = 'Remover imagem';
      removeImage.title = 'Remove somente a imagem; a rotina continua na lista';
      removeImage.dataset.localImage = String(routine.imagePath.startsWith('local:'));
      removeImage.disabled = document.body.dataset.authenticated !== 'true' && !routine.imagePath.startsWith('local:');
      removeImage.addEventListener('click', () => {
        window.dispatchEvent(new CustomEvent('floresce:delete-storage-images', { detail: { paths: [routine.imagePath] } }));
        routines = routines.map(item => String(item.id) === String(routine.id)
          ? { ...item, imagePath: null, imageUrl: null }
          : item
        );
        saveStoredValue(routineStorageKey, routines);
        renderRoutines();
      });
      actions.append(removeImage);
    }
    actions.append(remove);
    row.append(actions);
    list.append(row);
  });
  updateRoutineStats();
}

function updateRoutineStats() {
  const completed = routines.filter(routine => routine.done).length;
  document.getElementById('routine-stat').textContent = completed;
  document.getElementById('routine-stat-footer').textContent = `${completed} de ${routines.length} ${routines.length === 1 ? 'etapa concluída' : 'etapas concluídas'}`;
  updateGlobalProgress();
}

function updateGlobalProgress() {
  const total = tasks.length + routines.length;
  const completed = tasks.filter(task => task.done).length + routines.filter(routine => routine.done).length;
  const percentage = total ? Math.round(completed / total * 100) : 0;
  document.getElementById('global-progress-percent').textContent = `${percentage}%`;
  document.getElementById('global-progress-fill').style.setProperty('--progress', `${percentage}%`);
  document.getElementById('global-progress-track').setAttribute('aria-valuenow', String(percentage));
  document.getElementById('global-progress-summary').textContent = `${completed} de ${total} feitas`;
  document.getElementById('global-progress-remaining').textContent = total - completed
    ? `${total - completed} ${total - completed === 1 ? 'etapa' : 'etapas'} faltam`
    : total ? 'Tudo concluído!' : 'Adicione tarefas';
}

function renderTasks() {
  const list = document.getElementById('task-list');
  const visibleTasks = tasks.filter(task =>
    activeFilter === 'todas' ||
    (activeFilter === 'pendentes' && !task.done) ||
    (activeFilter === 'concluidas' && task.done)
  );
  list.replaceChildren();
  if (visibleTasks.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-tasks';
    empty.textContent = activeFilter === 'concluidas' ? 'Ainda não há tarefas concluídas por aqui.' : 'Tudo em dia! Que tal adicionar uma tarefa?';
    list.append(empty);
  }
  visibleTasks.forEach(task => {
    const row = document.createElement('article');
    row.className = `task-row${task.done ? ' is-done' : ''}`;
    const checkbox = document.createElement('button');
    checkbox.className = 'task-checkbox';
    checkbox.type = 'button';
    checkbox.setAttribute('aria-label', task.done ? `Marcar ${task.title} como pendente` : `Concluir ${task.title}`);
    checkbox.setAttribute('aria-pressed', String(task.done));
    checkbox.textContent = '';
    checkbox.addEventListener('click', () => {
      task.done = !task.done;
      if (task.done) {
        recordTaskCompletion(task);
        activeFilter = 'pendentes';
        document.querySelectorAll('.task-filters .filter-chip').forEach(chip => {
          chip.classList.toggle('selected', chip.dataset.filter === activeFilter);
        });
      }
      saveTasks();
      renderTasks();
    });
    const details = document.createElement('div');
    details.className = 'task-details';
    const title = document.createElement('h3');
    title.textContent = task.title;
    const subject = document.createElement('span');
    const subjectClass = {
      'Matemática': 'matematica',
      'Português': 'portugues',
      'Biologia': 'biologia',
      'História': 'historia'
    }[task.subject] || 'outra';
    subject.className = `task-subject subject-tag-${subjectClass}`;
    subject.textContent = task.subject;
    details.append(title, subject);
    const time = document.createElement('span');
    time.className = 'task-time';
    time.textContent = task.time ? `◷ ${task.time}` : '◷ A qualquer hora';
    const remove = document.createElement('button');
    remove.className = 'task-delete-button';
    remove.type = 'button';
    remove.textContent = 'Excluir';
    remove.setAttribute('aria-label', `Excluir tarefa ${task.title}`);
    remove.title = `Excluir ${task.title}`;
    remove.addEventListener('click', () => {
      if (!window.confirm(`Excluir a tarefa "${task.title}"?`)) return;
      tasks = tasks.filter(item => String(item.id) !== String(task.id));
      saveTasks();
      renderTasks();
    });
    const actions = document.createElement('div');
    actions.className = 'task-actions';
    const edit = document.createElement('button');
    edit.className = 'task-edit-button';
    edit.type = 'button';
    edit.textContent = 'Editar';
    edit.setAttribute('aria-label', `Editar tarefa ${task.title}`);
    edit.addEventListener('click', () => openTaskDialog(task));
    actions.append(edit, remove);
    row.append(checkbox, details, time, actions);
    list.append(row);
  });
  const completed = tasks.filter(task => task.done).length;
  const total = tasks.length;
  document.getElementById('completed-count').innerHTML = `${completed}<span class="stat-divider">/</span>${total}`;
  document.getElementById('daily-progress').style.width = `${total ? Math.min(completed / total * 100, 100) : 0}%`;
  document.getElementById('all-task-count').textContent = tasks.length;
  document.getElementById('nav-task-count').textContent = tasks.filter(task => !task.done).length;
  renderWeeklyProgress();
  updateGlobalProgress();
}

document.querySelectorAll('.task-filters .filter-chip').forEach(button => {
  button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    document.querySelectorAll('.task-filters .filter-chip').forEach(chip => chip.classList.toggle('selected', chip === button));
    renderTasks();
  });
});

const dialog = document.getElementById('task-dialog');
const taskTitle = document.getElementById('task-title');
function openTaskDialog(task = null) {
  const form = document.getElementById('task-form');
  editingTaskId = task ? task.id : null;
  form.reset();
  taskTitle.value = task ? task.title : '';
  document.getElementById('task-subject').value = task ? task.subject : document.getElementById('task-subject').options[0].value;
  document.getElementById('dialog-title').textContent = task ? 'Editar tarefa' : 'Nova tarefa';
  document.getElementById('task-submit-button').textContent = task ? 'Salvar alterações' : 'Adicionar tarefa';
  dialog.showModal();
  taskTitle.focus();
}
document.getElementById('add-task-button').addEventListener('click', openTaskDialog);
document.getElementById('add-task-inline').addEventListener('click', openTaskDialog);
document.getElementById('close-dialog').addEventListener('click', () => {
  editingTaskId = null;
  dialog.close();
});
document.getElementById('cancel-dialog').addEventListener('click', () => {
  editingTaskId = null;
  dialog.close();
});
document.getElementById('task-form').addEventListener('submit', event => {
  event.preventDefault();
  if (!taskTitle.value.trim()) {
    taskTitle.focus();
    return;
  }
  if (editingTaskId !== null) {
    tasks = tasks.map(task => String(task.id) === String(editingTaskId)
      ? { ...task, title: taskTitle.value.trim(), subject: document.getElementById('task-subject').value }
      : task
    );
  } else {
    tasks.unshift({
      id: Date.now(),
      title: taskTitle.value.trim(),
      subject: document.getElementById('task-subject').value,
      time: null,
      done: false,
      completionDates: []
    });
  }
  editingTaskId = null;
  saveTasks();
  activeFilter = 'pendentes';
  document.querySelectorAll('.task-filters .filter-chip').forEach(chip => chip.classList.toggle('selected', chip.dataset.filter === activeFilter));
  renderTasks();
  event.currentTarget.reset();
  dialog.close();
});
dialog.addEventListener('click', event => {
  if (event.target === dialog) {
    editingTaskId = null;
    dialog.close();
  }
});

const subjectDialog = document.getElementById('subject-dialog');
const routineDialog = document.getElementById('routine-dialog');
const accessibilityDialog = document.getElementById('accessibility-dialog');
const routineType = document.getElementById('routine-type');
const routineLanguage = document.getElementById('routine-language');
function updateRoutineLanguageField() {
  const isLanguage = routineType.value === 'language';
  routineLanguage.hidden = !isLanguage;
  document.getElementById('routine-language-label').hidden = !isLanguage;
}
routineType.addEventListener('change', updateRoutineLanguageField);
updateRoutineLanguageField();
document.getElementById('add-subject-button').addEventListener('click', () => {
  subjectDialog.showModal();
  document.getElementById('subject-title').focus();
});
document.getElementById('add-routine-button').addEventListener('click', () => {
  document.getElementById('routine-form').reset();
  document.getElementById('routine-image-name').textContent = 'Nenhuma imagem selecionada';
  updateRoutineLanguageField();
  routineDialog.showModal();
  document.getElementById('routine-title').focus();
});
document.getElementById('accessibility-button').addEventListener('click', () => accessibilityDialog.showModal());
document.getElementById('theme-toggle').addEventListener('click', () => {
  isDarkMode = !isDarkMode;
  applyTheme();
  saveStoredValue(themeStorageKey, isDarkMode ? 'dark' : 'light');
});
document.querySelectorAll('[data-close-dialog]').forEach(button => {
  button.addEventListener('click', () => document.getElementById(button.dataset.closeDialog).close());
});
[subjectDialog, routineDialog, accessibilityDialog].forEach(openDialog => {
  openDialog.addEventListener('click', event => {
    if (event.target === openDialog) openDialog.close();
  });
});

document.getElementById('subject-title').addEventListener('input', event => event.currentTarget.setCustomValidity(''));
document.getElementById('subject-form').addEventListener('submit', event => {
  event.preventDefault();
  const title = document.getElementById('subject-title').value.trim();
  const duplicate = subjects.some(subject => subject.title.toLocaleLowerCase('pt-BR') === title.toLocaleLowerCase('pt-BR'));
  if (!title || duplicate) {
    document.getElementById('subject-title').setCustomValidity(duplicate ? 'Essa matéria já está na sua lista.' : 'Digite o nome da matéria.');
    document.getElementById('subject-title').reportValidity();
    return;
  }
  subjects.push({
    id: Date.now(),
    title,
    description: document.getElementById('subject-description').value.trim(),
    progress: 0,
    imagePath: null,
    imageUrl: null
  });
  saveStoredValue(subjectStorageKey, subjects);
  renderSubjects();
  event.currentTarget.reset();
  subjectDialog.close();
});
document.getElementById('routine-form').addEventListener('submit', event => {
  event.preventDefault();
  const title = document.getElementById('routine-title').value.trim();
  if (!title) {
    document.getElementById('routine-title').focus();
    return;
  }
  const routineId = crypto.randomUUID();
  const imageFile = document.getElementById('routine-image-input').files?.[0];
  routines.push({
    id: routineId,
    title,
    time: document.getElementById('routine-time').value || null,
    done: false,
    type: routineType.value,
    language: routineType.value === 'language' ? routineLanguage.value : null,
    imagePath: null,
    imageUrl: null
  });
  saveStoredValue(routineStorageKey, routines);
  renderRoutines();
  event.currentTarget.reset();
  document.getElementById('routine-image-name').textContent = 'Nenhuma imagem selecionada';
  updateRoutineLanguageField();
  routineDialog.close();
  if (imageFile) window.dispatchEvent(new CustomEvent('floresce:upload-routine-image', {
    detail: { routineId, file: imageFile }
  }));
});
document.getElementById('routine-image-picker').addEventListener('click', () => {
  document.getElementById('routine-image-input').click();
});
document.getElementById('routine-image-input').addEventListener('change', event => {
  const file = event.currentTarget.files && event.currentTarget.files[0];
  document.getElementById('routine-image-name').textContent = file ? file.name : 'Nenhuma imagem selecionada';
});

const accessibilityClassNames = {
  'high-contrast': 'high-contrast',
  'reduced-motion': 'reduced-motion',
  'simple-font': 'simple-font'
};
const textSizeInput = document.getElementById('accessibility-text-size');
const textSizeOutput = document.getElementById('accessibility-text-size-value');
let currentTextScale = accessibilitySettings['text-size'] / 100;

function scaleTextElements(root) {
  const roots = root ? (Array.isArray(root) ? root : [root]) : [document.body];
  const targets = [];
  roots.forEach(node => {
    if (node.nodeType !== Node.ELEMENT_NODE) {
      if (node.parentElement) targets.push(node.parentElement);
      return;
    }
    targets.push(node, ...node.querySelectorAll('*'));
  });
  const uniqueTargets = [...new Set(targets)];
  const targetSet = new Set(uniqueTargets);
  const scaledAncestors = new Map();
  uniqueTargets.forEach(element => {
    for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
      if (!targetSet.has(ancestor) && ancestor.dataset.accessibleTextScaled === 'true' && !scaledAncestors.has(ancestor)) {
        scaledAncestors.set(ancestor, ancestor.style.fontSize);
        ancestor.style.fontSize = ancestor.dataset.accessibleTextOriginalInline || '';
      }
    }
  });
  uniqueTargets.forEach(element => {
    const hasText = Array.from(element.childNodes).some(node =>
      node.nodeType === Node.TEXT_NODE && node.textContent.trim()
    );
    const isTextControl = ['INPUT', 'SELECT', 'TEXTAREA'].includes(element.tagName);
    if (!hasText && !isTextControl) return;
    if (element.dataset.accessibleTextBaseSize === undefined) {
      element.dataset.accessibleTextBaseSize = window.getComputedStyle(element).fontSize;
      element.dataset.accessibleTextOriginalInline = element.style.fontSize;
    }
    if (currentTextScale === 1) {
      element.style.fontSize = element.dataset.accessibleTextOriginalInline;
      delete element.dataset.accessibleTextScaled;
    } else {
      const baseSize = Number.parseFloat(element.dataset.accessibleTextBaseSize);
      element.style.fontSize = `${baseSize * currentTextScale}px`;
      element.dataset.accessibleTextScaled = 'true';
    }
  });
  scaledAncestors.forEach((fontSize, element) => {
    if (element.dataset.accessibleTextScaled === 'true') element.style.fontSize = fontSize;
  });
}

function updateTextScale(value) {
  currentTextScale = Number(value) / 100;
  textSizeInput.value = String(value);
  textSizeOutput.value = `${value}%`;
  accessibilitySettings['text-size'] = Number(value);
  scaleTextElements();
  saveStoredValue(accessibilityStorageKey, accessibilitySettings);
}

textSizeInput.value = String(accessibilitySettings['text-size']);
textSizeOutput.value = `${accessibilitySettings['text-size']}%`;
scaleTextElements();
textSizeInput.addEventListener('input', () => updateTextScale(textSizeInput.value));
new MutationObserver(records => {
  const addedNodes = records.flatMap(record => Array.from(record.addedNodes));
  if (addedNodes.length) scaleTextElements(addedNodes);
}).observe(document.body, { childList: true, subtree: true });

const accessibilityColorSelect = document.getElementById('accessibility-color-theme');
function applyAccessibilityColorTheme(theme) {
  const selectedTheme = theme === 'profile' || accessibilityColorThemes.includes(theme) ? theme : 'profile';
  accessibilitySettings['color-theme'] = selectedTheme;
  accessibilityColorSelect.value = selectedTheme;
  accessibilitySettings['color-theme-custom'] = selectedTheme !== 'profile';
  if (selectedTheme === 'profile') {
    delete document.documentElement.dataset.accessibilityColor;
  } else {
    document.documentElement.dataset.accessibilityColor = selectedTheme;
  }
}
applyAccessibilityColorTheme(accessibilitySettings['color-theme']);
accessibilityColorSelect.addEventListener('change', () => {
  applyAccessibilityColorTheme(accessibilityColorSelect.value);
  saveStoredValue(accessibilityStorageKey, accessibilitySettings);
});
document.querySelectorAll('[data-accessibility]').forEach(toggle => {
  const setting = toggle.dataset.accessibility;
  toggle.checked = accessibilitySettings[setting];
  document.documentElement.classList.toggle(accessibilityClassNames[setting], toggle.checked);
  toggle.addEventListener('change', () => {
    accessibilitySettings[setting] = toggle.checked;
    document.documentElement.classList.toggle(accessibilityClassNames[setting], toggle.checked);
    saveStoredValue(accessibilityStorageKey, accessibilitySettings);
  });
});
document.getElementById('reset-accessibility-button').addEventListener('click', () => {
  document.querySelectorAll('[data-accessibility]').forEach(toggle => {
    const setting = toggle.dataset.accessibility;
    accessibilitySettings[setting] = false;
    toggle.checked = false;
    document.documentElement.classList.remove(accessibilityClassNames[setting]);
  });
  accessibilitySettings['text-size'] = 100;
  textSizeInput.value = '100';
  textSizeOutput.value = '100%';
  currentTextScale = 1;
  scaleTextElements();
  applyAccessibilityColorTheme('profile');
  saveStoredValue(accessibilityStorageKey, accessibilitySettings);
  window.Floresce.showNotice('As opções de acessibilidade foram restauradas ao padrão original.');
});
window.addEventListener('floresce:profile-palette-changed', () => {
  applyAccessibilityColorTheme('profile');
  saveStoredValue(accessibilityStorageKey, accessibilitySettings);
});
applyTheme();
applyProfilePreferences();

document.querySelectorAll('.timer-preset').forEach(button => {
  button.addEventListener('click', () => {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = null;
    durationSeconds = Number(button.dataset.minutes) * 60;
    secondsLeft = durationSeconds;
    document.getElementById('timer-custom-minutes').value = button.dataset.minutes;
    document.querySelectorAll('.timer-preset').forEach(preset => {
      const selected = preset === button;
      preset.classList.toggle('selected', selected);
      preset.setAttribute('aria-pressed', String(selected));
    });
    document.getElementById('timer-start').textContent = 'Começar foco';
    updateTimer();
  });
});
document.getElementById('timer-custom-form').addEventListener('submit', event => {
  event.preventDefault();
  const minutes = Number(document.getElementById('timer-custom-minutes').value);
  if (!Number.isSafeInteger(minutes) || minutes < 1 || !Number.isSafeInteger(minutes * 60)) {
    window.Floresce.showNotice('Informe uma duração válida em minutos.', true);
    return;
  }
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = null;
  durationSeconds = minutes * 60;
  secondsLeft = durationSeconds;
  document.querySelectorAll('.timer-preset').forEach(preset => {
    preset.classList.remove('selected');
    preset.setAttribute('aria-pressed', 'false');
  });
  document.getElementById('timer-start').textContent = 'Começar foco';
  updateTimer();
});
document.getElementById('timer-add-time').addEventListener('click', () => {
  durationSeconds += 5 * 60;
  secondsLeft += 5 * 60;
  document.getElementById('timer-custom-minutes').value = String(durationSeconds / 60);
  document.querySelectorAll('.timer-preset').forEach(preset => {
    preset.classList.remove('selected');
    preset.setAttribute('aria-pressed', 'false');
  });
  updateTimer();
});

function updateTimer() {
  const minutes = Math.floor(secondsLeft / 60).toString().padStart(2, '0');
  const seconds = (secondsLeft % 60).toString().padStart(2, '0');
  document.getElementById('timer-display').textContent = `${minutes}:${seconds}`;
  document.getElementById('focus-duration-label').textContent = `Sessão de ${durationSeconds / 60} min de concentração`;
  const progress = document.getElementById('timer-ring-progress');
  const circumference = 2 * Math.PI * 69;
  progress.style.strokeDasharray = `${circumference}`;
  progress.style.strokeDashoffset = `${circumference * (1 - (durationSeconds - secondsLeft) / durationSeconds)}`;
}
document.getElementById('timer-start').addEventListener('click', event => {
  const button = event.currentTarget;
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
    button.textContent = 'Continuar foco';
    return;
  }
  button.textContent = 'Pausar foco';
  timerInterval = setInterval(() => {
    secondsLeft -= 1;
    updateTimer();
    if (secondsLeft <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      button.textContent = 'Começar foco';
      secondsLeft = durationSeconds;
      updateTimer();
      button.focus();
    }
  }, 1000);
});
document.getElementById('timer-reset').addEventListener('click', () => {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = null;
  secondsLeft = durationSeconds;
  document.getElementById('timer-start').textContent = 'Começar foco';
  updateTimer();
});

const todayLabel = document.getElementById('today-label');
const greetingDate = document.getElementById('greeting-eyebrow');
const dateOptions = { weekday: 'long', day: 'numeric', month: 'long' };
const todayFormatter = new Intl.DateTimeFormat('pt-BR', dateOptions);
function updateCalendarLabels() {
  const now = new Date();
  const localDate = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0')
  ].join('-');
  todayLabel.textContent = todayFormatter.format(now);
  greetingDate.textContent = todayFormatter.format(now).toLocaleUpperCase('pt-BR');
  todayLabel.dateTime = localDate;
  greetingDate.dateTime = localDate;

  const nextMidnight = new Date(now);
  nextMidnight.setHours(24, 0, 0, 0);
  window.setTimeout(updateCalendarLabels, nextMidnight.getTime() - now.getTime());
}
updateCalendarLabels();
document.querySelectorAll('[data-view]').forEach(link => {
  link.addEventListener('click', () => {
    document.querySelectorAll('.main-nav .nav-link').forEach(nav => nav.classList.toggle('active', nav.dataset.view === link.dataset.view));
  });
});
window.Floresce = {
  getData: () => ({
    tasks,
    subjects: subjects.map(subject => ({
      ...subject,
      imagePath: typeof subject.imagePath === 'string' ? subject.imagePath : null,
      imageUrl: typeof subject.imageUrl === 'string' ? subject.imageUrl : null
    })),
    routines: routines.map(routine => ({
      ...routine,
      imagePath: typeof routine.imagePath === 'string' ? routine.imagePath : null,
      imageUrl: typeof routine.imageUrl === 'string' ? routine.imageUrl : null
    })),
    activities: activities.map(activity => ({ ...activity })),
    essays: essays.map(essay => ({ ...essay })),
    books: books.map(book => ({
      ...book,
      imagePath: typeof book.imagePath === 'string' ? book.imagePath : null,
      imageUrl: typeof book.imageUrl === 'string' ? book.imageUrl : null
    })),
    preferences: { ...profilePreferences }
  }),
  setData(data) {
    const validTasks = Array.isArray(data.tasks) && data.tasks.every(task =>
      (typeof task.id === 'string' || Number.isInteger(task.id)) &&
      typeof task.title === 'string' && typeof task.subject === 'string' &&
      typeof task.done === 'boolean' && (typeof task.time === 'string' || task.time === null) &&
      isValidCompletionDates(task.completionDates)
    );
    const validSubjects = Array.isArray(data.subjects) && data.subjects.every(subject =>
      (typeof subject.id === 'string' || Number.isInteger(subject.id)) &&
      typeof subject.title === 'string' && typeof subject.description === 'string' &&
      Number.isInteger(subject.progress) &&
      (typeof subject.imagePath === 'string' || subject.imagePath === null || typeof subject.imagePath === 'undefined')
    );
    const validRoutines = Array.isArray(data.routines) && data.routines.every(routine =>
      (typeof routine.id === 'string' || Number.isInteger(routine.id)) &&
      typeof routine.title === 'string' && typeof routine.done === 'boolean' &&
      (typeof routine.time === 'string' || routine.time === null) &&
      (routine.type === undefined || ['study', 'language', 'gym'].includes(routine.type)) &&
      (routine.language === undefined || typeof routine.language === 'string' || routine.language === null) &&
      (typeof routine.imagePath === 'string' || routine.imagePath === null || routine.imagePath === undefined)
    );
    const validActivities = data.activities === undefined || (Array.isArray(data.activities) && data.activities.every(activity =>
      (typeof activity.id === 'string' || Number.isInteger(activity.id)) &&
      typeof activity.title === 'string' && typeof activity.details === 'string' &&
      ['language', 'gym', 'hobby', 'entertainment', 'movie', 'series', 'game'].includes(activity.type) &&
      typeof activity.done === 'boolean' &&
      (typeof activity.language === 'string' || activity.language === null) &&
      isValidCompletionDates(activity.completionDates) &&
      (typeof activity.imagePath === 'string' || activity.imagePath === null || typeof activity.imagePath === 'undefined')
    ));
    const validEssays = data.essays === undefined || (Array.isArray(data.essays) && data.essays.every(essay =>
      (typeof essay.id === 'string' || Number.isInteger(essay.id)) &&
      typeof essay.title === 'string' && typeof essay.theme === 'string' &&
      typeof essay.content === 'string' && typeof essay.updatedAt === 'string' &&
      (essay.fontFamily === undefined || ['Georgia', 'Arial', 'Verdana', 'Times New Roman'].includes(essay.fontFamily)) &&
      (essay.textColor === undefined || /^#[0-9a-fA-F]{6}$/.test(essay.textColor)) &&
      (typeof essay.imagePath === 'string' || essay.imagePath === null || essay.imagePath === undefined)
    ));
    const validBooks = data.books === undefined || (Array.isArray(data.books) && data.books.every(book =>
      (typeof book.id === 'string' || Number.isInteger(book.id)) &&
      typeof book.title === 'string' && typeof book.author === 'string' &&
      ['want', 'reading', 'done'].includes(book.status) &&
      typeof book.notes === 'string' &&
      (typeof book.imagePath === 'string' || book.imagePath === null || book.imagePath === undefined)
    ));
    const validPreferences = data.preferences === undefined || (
      data.preferences !== null && typeof data.preferences === 'object' &&
      typeof data.preferences.displayName === 'string' &&
      profilePalettes.includes(data.preferences.palette) &&
      (data.preferences.savingsGoals === undefined ||
        (Array.isArray(data.preferences.savingsGoals) && data.preferences.savingsGoals.every(isValidSavingsGoal))) &&
      (data.preferences.languageTrackers === undefined ||
        (Array.isArray(data.preferences.languageTrackers) && data.preferences.languageTrackers.every(isValidLanguageTracker)))
    );
    if (!validTasks || !validSubjects || !validRoutines || !validActivities || !validEssays || !validBooks || !validPreferences) {
      throw new Error('Os dados sincronizados têm um formato inválido.');
    }
    tasks = data.tasks;
    subjects = data.subjects.map(subject => ({
      ...subject,
      imagePath: typeof subject.imagePath === 'string' ? subject.imagePath : null,
      imageUrl: typeof subject.imageUrl === 'string' ? subject.imageUrl : null
    }));
    routines = data.routines.map(routine => ({
      ...routine,
      imagePath: typeof routine.imagePath === 'string' ? routine.imagePath : null,
      imageUrl: typeof routine.imageUrl === 'string' ? routine.imageUrl : null
    }));
    activities = data.activities || [];
    essays = data.essays || [];
    books = (data.books || []).map(book => ({
      ...book,
      imagePath: typeof book.imagePath === 'string' ? book.imagePath : null,
      imageUrl: typeof book.imageUrl === 'string' ? book.imageUrl : null
    }));
    profilePreferences = {
      displayName: data.preferences?.displayName || '',
      palette: data.preferences?.palette || 'vaporeon',
      savingsGoals: (data.preferences?.savingsGoals || []).map(goal => ({
        ...goal,
        imagePath: goal.imagePath || null,
        imageUrl: goal.imageUrl || null
      })),
      languageTrackers: data.preferences?.languageTrackers || createDefaultLanguageTrackers()
    };
    renderTasks();
    renderSubjects();
    renderRoutines();
    applyProfilePreferences();
    window.dispatchEvent(new Event('floresce:data-loaded'));
  },
  resetGuestData() {
    tasks = initialTasks.map(task => ({ ...task }));
    subjects = initialSubjects.map(subject => ({ ...subject, imagePath: null, imageUrl: null }));
    routines = initialRoutines.map(routine => ({ ...routine, imagePath: null, imageUrl: null }));
    activities = [];
    essays = [];
    books = [];
    profilePreferences = {
      displayName: '',
      palette: 'vaporeon',
      savingsGoals: [],
      languageTrackers: createDefaultLanguageTrackers()
    };
    renderTasks();
    renderSubjects();
    renderRoutines();
    applyProfilePreferences();
  },
  persistData: persistAppData,
  setAccount({ authenticated, email = '', displayName = '', avatarUrl = '' }) {
    document.body.dataset.authenticated = String(authenticated);
    const accountButton = document.getElementById('account-button');
    accountButton.textContent = authenticated ? 'Minha conta' : 'Entrar';
    document.getElementById('auth-form').hidden = authenticated;
    document.querySelector('.auth-tabs').hidden = authenticated;
    document.getElementById('auth-reset-button').hidden = authenticated;
    document.getElementById('auth-signout-button').hidden = !authenticated;
    document.getElementById('auth-name-label').hidden = true;
    document.getElementById('auth-name').hidden = true;
    document.getElementById('account-title').textContent = authenticated ? 'Sua conta' : 'Entrar na sua conta';
    const resolvedName = displayName || profilePreferences.displayName || (authenticated ? 'Estudante' : 'Meu cantinho');
    document.getElementById('profile-name').textContent = resolvedName;
    document.getElementById('profile-email').textContent = email || 'Estudante';
    document.getElementById('greeting').textContent = resolvedName === 'Estudante' || resolvedName === 'Meu cantinho' ? 'Oi, estudante' : `Oi, ${resolvedName}`;
    document.getElementById('profile-display-name').value = displayName || profilePreferences.displayName;
    document.getElementById('profile-edit-image').disabled = false;
    document.getElementById('profile-edit-image').title = authenticated
      ? 'Adicionar ou trocar sua foto'
      : 'A foto será salva neste dispositivo';
    document.getElementById('profile-remove-image').disabled = !avatarUrl;
    const avatar = document.getElementById('profile-image-button');
    avatar.replaceChildren();
    if (avatarUrl) {
      const image = document.createElement('img');
      image.className = 'avatar-image';
      image.src = avatarUrl;
      image.alt = '';
      avatar.append(image);
    } else {
      avatar.textContent = (displayName || email || 'M').trim().slice(0, 1).toLocaleUpperCase('pt-BR');
    }
    document.querySelectorAll('.subject-image-button, .activity-image-button, .book-image-button, .routine-image-button').forEach(button => {
      button.disabled = false;
      button.title = authenticated ? button.textContent : `${button.textContent}; salva neste dispositivo`;
    });
    document.querySelectorAll('.subject-remove-image-button, .activity-remove-image-button, .book-remove-image-button, .routine-remove-image-button').forEach(button => {
      button.disabled = !authenticated && button.dataset.localImage !== 'true';
    });
  },
  setAuthMessage(message) {
    document.getElementById('auth-message').textContent = message;
  },
  showNotice(message, isError = false) {
    const notice = document.getElementById('app-notice');
    notice.textContent = message;
    notice.classList.toggle('is-error', isError);
    notice.hidden = false;
    window.clearTimeout(notice.hideTimeout);
    notice.hideTimeout = window.setTimeout(() => { notice.hidden = true; }, 5000);
  }
};
document.getElementById('account-button').addEventListener('click', () => {
  document.getElementById('account-dialog').showModal();
});
document.getElementById('profile-image-button').addEventListener('click', () => {
  applyProfilePreferences();
  document.getElementById('profile-dialog').showModal();
});
document.getElementById('profile-edit-image').addEventListener('click', () => {
  document.getElementById('profile-image-input').click();
});
document.getElementById('profile-image-input').addEventListener('change', event => {
  const file = event.currentTarget.files && event.currentTarget.files[0];
  if (file) window.dispatchEvent(new CustomEvent('floresce:upload-profile-image', { detail: { file } }));
  event.currentTarget.value = '';
});
document.getElementById('profile-remove-image').addEventListener('click', () => {
  window.dispatchEvent(new Event('floresce:remove-profile-image'));
});
document.getElementById('auth-close-button').addEventListener('click', () => {
  document.getElementById('account-dialog').close();
});
renderTasks();
renderSubjects();
renderRoutines();
updateTimer();
