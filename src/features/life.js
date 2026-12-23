const activityDialog = document.getElementById('activity-dialog');
const activityForm = document.getElementById('activity-form');
const activityType = document.getElementById('activity-type');
const activityList = document.getElementById('activity-list');
const trainingList = document.getElementById('training-list');
const savingsGoalForm = document.getElementById('savings-goal-form');
const savingsGoalList = document.getElementById('savings-goal-list');
const savingsGoalImage = document.getElementById('savings-goal-image');
const savingsGoalImageButton = document.getElementById('savings-goal-image-button');
const savingsGoalImageName = document.getElementById('savings-goal-image-name');
const savingsGoalImagePreviewWrap = document.getElementById('savings-goal-image-preview-wrap');
const savingsGoalImagePreview = document.getElementById('savings-goal-image-preview');
const languageForm = document.getElementById('language-form');
const languageList = document.getElementById('language-list');
const achievementList = document.getElementById('achievement-list');
const essayForm = document.getElementById('essay-form');
const essayList = document.getElementById('essay-list');
const essayContent = document.getElementById('essay-content');
const essayFontFamily = document.getElementById('essay-font-family');
const essayTextColor = document.getElementById('essay-text-color');
const essayImageInput = document.getElementById('essay-image-input');
const essayImageButton = document.getElementById('essay-image-button');
const essayImageName = document.getElementById('essay-image-name');
const essayImagePreviewWrap = document.getElementById('essay-image-preview-wrap');
const essayImagePreview = document.getElementById('essay-image-preview');
const bookList = document.getElementById('book-list');
const bookDialog = document.getElementById('book-dialog');
const bookForm = document.getElementById('book-form');
const reportOutput = document.getElementById('report-output');
const reportActions = {
  download: document.getElementById('download-report-button'),
  print: document.getElementById('print-report-button')
};

const activityTypes = {
  language: { label: 'Idiomas', icon: '📚', action: 'Marcar prática concluída', done: 'Praticado' },
  gym: { label: 'Treinos', icon: '🏃', action: 'Marcar treino concluído', done: 'Treino concluído' },
  hobby: { label: 'Hobbies', icon: '🌿', action: 'Marcar hobby concluído', done: 'Hobby concluído' },
  movie: { label: 'Filmes', icon: '🎬', action: 'Marcar como assistido', done: 'Assistido' },
  series: { label: 'Séries', icon: '📺', action: 'Marcar episódio concluído', done: 'Episódio concluído' },
  game: { label: 'Jogos', icon: '🎮', action: 'Marcar como jogado', done: 'Jogado' },
  entertainment: { label: 'Para curtir', icon: '✨', action: 'Marcar concluído', done: 'Concluído' }
};
let activityFilter = 'all';
let activityStatusFilter = 'pending';
let trainingStatusFilter = 'pending';
let bookFilter = 'all';
let editingEssayId = null;
let savedEssayImagePath = null;
let savedEssayImageUrl = null;
let pendingEssayImage = null;
let pendingEssayImageUrl = null;
let pendingSavingsGoalImageUrl = null;
let removeSavedEssayImage = false;
let currentReport = '';

function readData() {
  return window.Floresce.getData();
}

function saveData(changes) {
  window.Floresce.setData({ ...readData(), ...changes });
  window.Floresce.persistData();
}

function saveSavingsGoals(savingsGoals) {
  saveData({ preferences: { ...readData().preferences, savingsGoals } });
}

function saveLanguageTrackers(languageTrackers) {
  saveData({ preferences: { ...readData().preferences, languageTrackers } });
}

function formatCurrency(cents) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

function clearSavingsGoalImageSelection(clearInput = true) {
  if (pendingSavingsGoalImageUrl) URL.revokeObjectURL(pendingSavingsGoalImageUrl);
  pendingSavingsGoalImageUrl = null;
  if (clearInput) savingsGoalImage.value = '';
  savingsGoalImageName.textContent = 'Nenhuma foto escolhida';
  savingsGoalImagePreviewWrap.hidden = true;
  savingsGoalImagePreview.removeAttribute('src');
}

function renderSavingsGoals() {
  const goals = readData().preferences.savingsGoals || [];
  savingsGoalList.replaceChildren();
  if (goals.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'savings-empty';
    empty.textContent = 'Sua primeira meta pode começar com um pequeno valor.';
    savingsGoalList.append(empty);
    return;
  }

  goals.forEach(goal => {
    const card = document.createElement('article');
    card.className = 'savings-goal-card';
    if (goal.imageUrl) {
      const image = document.createElement('img');
      image.className = 'savings-goal-image';
      image.src = goal.imageUrl;
      image.alt = `Imagem da meta ${goal.title}`;
      image.loading = 'lazy';
      card.append(image);
    }
    const header = document.createElement('div');
    header.className = 'savings-goal-header';
    const title = document.createElement('h4');
    title.textContent = goal.title;
    const target = document.createElement('span');
    target.textContent = `Meta: ${formatCurrency(goal.targetCents)}`;
    let removeImageButton = null;
    const removeButton = createButton('×', 'cancel-button savings-delete-button', () => {
      if (!window.confirm(`Excluir a meta "${goal.title}"?`)) return;
      if (goal.imagePath) {
        window.dispatchEvent(new CustomEvent('floresce:delete-storage-images', { detail: { paths: [goal.imagePath] } }));
      }
      saveSavingsGoals(readData().preferences.savingsGoals.filter(item => item.id !== goal.id));
      renderSavingsGoals();
      window.Floresce.showNotice('Meta excluída.');
    });
    removeButton.setAttribute('aria-label', `Excluir meta ${goal.title}`);
    removeButton.title = `Excluir meta ${goal.title}`;
    header.append(title, target, removeButton);
    if (goal.imagePath) {
      removeImageButton = createButton('Remover foto', 'cancel-button savings-remove-image-button', () => {
        window.dispatchEvent(new CustomEvent('floresce:delete-storage-images', { detail: { paths: [goal.imagePath] } }));
        saveSavingsGoals(readData().preferences.savingsGoals.map(item =>
          item.id === goal.id ? { ...item, imagePath: null, imageUrl: null } : item
        ));
        renderSavingsGoals();
      });
      removeImageButton.dataset.localImage = String(goal.imagePath.startsWith('local:'));
      removeImageButton.disabled = document.body.dataset.authenticated !== 'true' && !goal.imagePath.startsWith('local:');
    }

    const percentage = Math.min(100, Math.round(goal.savedCents / goal.targetCents * 100));
    const progress = document.createElement('div');
    progress.className = 'savings-goal-progress';
    progress.setAttribute('role', 'progressbar');
    progress.setAttribute('aria-label', `Progresso para ${goal.title}`);
    progress.setAttribute('aria-valuemin', '0');
    progress.setAttribute('aria-valuemax', '100');
    progress.setAttribute('aria-valuenow', String(percentage));
    const fill = document.createElement('span');
    fill.style.width = `${percentage}%`;
    progress.append(fill);

    const amounts = document.createElement('p');
    amounts.className = 'savings-goal-amounts';
    amounts.textContent = goal.savedCents >= goal.targetCents
      ? `${formatCurrency(goal.savedCents)} guardados · Meta alcançada!`
      : `${formatCurrency(goal.savedCents)} guardados · faltam ${formatCurrency(goal.targetCents - goal.savedCents)}`;

    const actions = document.createElement('div');
    actions.className = 'savings-goal-actions';
    const depositForm = document.createElement('form');
    depositForm.className = 'savings-deposit-form';
    const depositInput = document.createElement('input');
    depositInput.type = 'number';
    depositInput.min = '0.01';
    depositInput.max = '1000000000';
    depositInput.step = '0.01';
    depositInput.placeholder = 'Valor (R$)';
    depositInput.setAttribute('aria-label', `Valor para guardar em ${goal.title}`);
    depositInput.required = true;
    const depositButton = document.createElement('button');
    depositButton.className = 'primary-button';
    depositButton.type = 'submit';
    depositButton.textContent = 'Guardar';
    depositForm.append(depositInput, depositButton);
    depositForm.addEventListener('submit', event => {
      event.preventDefault();
      const depositCents = Math.round(Number(depositInput.value) * 100);
      if (!Number.isSafeInteger(depositCents) || depositCents <= 0) {
        window.Floresce.showNotice('Informe um valor válido para guardar.', true);
        depositInput.focus();
        return;
      }
      const updatedGoals = readData().preferences.savingsGoals.map(item =>
        item.id === goal.id ? { ...item, savedCents: item.savedCents + depositCents } : item
      );
      const updatedGoal = updatedGoals.find(item => item.id === goal.id);
      if (!updatedGoal || !Number.isSafeInteger(updatedGoal.savedCents)) {
        window.Floresce.showNotice('Esse valor ultrapassa o limite que pode ser registrado.', true);
        depositInput.focus();
        return;
      }
      saveSavingsGoals(updatedGoals);
      renderSavingsGoals();
      window.Floresce.showNotice('Valor adicionado à sua meta.');
    });
    if (removeImageButton) actions.append(removeImageButton);
    actions.append(depositForm);
    card.append(header, progress, amounts, actions);
    savingsGoalList.append(card);
  });
}

function getLocalDateKey(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')
  ].join('-');
}

function getCurrentWeekDateKeys() {
  const now = new Date();
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  return new Set(Array.from({ length: 7 }, (_, index) =>
    getLocalDateKey(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index))
  ));
}

function renderLanguageTrackers() {
  const trackers = readData().preferences.languageTrackers || [];
  const weekDates = getCurrentWeekDateKeys();
  languageList.replaceChildren();
  if (trackers.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'language-empty';
    empty.textContent = 'Adicione um idioma para começar sua trilha.';
    languageList.append(empty);
    return;
  }

  trackers.forEach(tracker => {
    const card = document.createElement('article');
    card.className = 'language-card';
    const header = document.createElement('div');
    header.className = 'language-card-header';
    const title = document.createElement('h3');
    title.textContent = tracker.name;
    const removeButton = createButton('Remover', 'cancel-button language-remove-button', () => {
      if (!window.confirm(`Remover ${tracker.name} da sua trilha?`)) return;
      saveLanguageTrackers(readData().preferences.languageTrackers.filter(item => item.id !== tracker.id));
      window.Floresce.showNotice(`${tracker.name} foi removido da sua trilha.`);
    });
    removeButton.setAttribute('aria-label', `Remover ${tracker.name} da trilha`);
    header.append(title, removeButton);

    const levelLabel = document.createElement('label');
    levelLabel.className = 'language-level-label';
    levelLabel.textContent = 'Nível atual';
    const levelSelect = document.createElement('select');
    levelSelect.setAttribute('aria-label', `Nível atual de ${tracker.name}`);
    ['Iniciante', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].forEach(level => {
      const option = document.createElement('option');
      option.value = level;
      option.textContent = level;
      levelSelect.append(option);
    });
    levelSelect.value = tracker.level;
    levelSelect.addEventListener('change', () => {
      saveLanguageTrackers(readData().preferences.languageTrackers.map(item =>
        item.id === tracker.id ? { ...item, level: levelSelect.value } : item
      ));
    });
    levelLabel.append(levelSelect);

    const weekMinutes = tracker.sessions.reduce((total, session) =>
      total + (weekDates.has(session.date) ? session.minutes : 0), 0
    );
    const weeklyGoal = tracker.weeklyGoalMinutes;
    const percentage = Math.min(100, Math.round(weekMinutes / weeklyGoal * 100));
    const summary = document.createElement('p');
    summary.className = 'language-week-summary';
    summary.textContent = `${weekMinutes} de ${weeklyGoal} min nesta semana`;
    const progress = document.createElement('div');
    progress.className = 'language-progress';
    progress.setAttribute('role', 'progressbar');
    progress.setAttribute('aria-label', `Meta semanal de ${tracker.name}`);
    progress.setAttribute('aria-valuemin', '0');
    progress.setAttribute('aria-valuemax', '100');
    progress.setAttribute('aria-valuenow', String(percentage));
    const fill = document.createElement('span');
    fill.style.width = `${percentage}%`;
    progress.append(fill);
    const totalMinutes = tracker.sessions.reduce((total, session) => total + session.minutes, 0);
    const total = document.createElement('p');
    total.className = 'language-total';
    total.textContent = `${totalMinutes} min praticados · ${tracker.sessions.length} ${tracker.sessions.length === 1 ? 'sessão' : 'sessões'}`;

    const practiceForm = document.createElement('form');
    practiceForm.className = 'language-practice-form';
    const minutesInput = document.createElement('input');
    minutesInput.type = 'number';
    minutesInput.min = '1';
    minutesInput.max = '1440';
    minutesInput.step = '1';
    minutesInput.value = '20';
    minutesInput.setAttribute('aria-label', `Minutos praticados em ${tracker.name}`);
    minutesInput.required = true;
    const practiceButton = document.createElement('button');
    practiceButton.className = 'primary-button';
    practiceButton.type = 'submit';
    practiceButton.textContent = 'Registrar prática';
    practiceForm.append(minutesInput, practiceButton);
    practiceForm.addEventListener('submit', event => {
      event.preventDefault();
      const minutes = Number(minutesInput.value);
      if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
        window.Floresce.showNotice('Registre entre 1 e 1.440 minutos por prática.', true);
        minutesInput.focus();
        return;
      }
      const session = { date: getLocalDateKey(), minutes };
      saveLanguageTrackers(readData().preferences.languageTrackers.map(item =>
        item.id === tracker.id ? { ...item, sessions: [...item.sessions, session] } : item
      ));
      window.Floresce.showNotice(`Prática de ${tracker.name} registrada.`);
    });

    card.append(header, levelLabel, summary, progress, total, practiceForm);
    languageList.append(card);
  });
}

function renderAchievements() {
  const data = readData();
  const taskCount = data.tasks.filter(task => task.done || (task.completionDates || []).length > 0).length;
  const activityCount = data.activities.filter(activity =>
    activity.done || (activity.completionDates || []).length > 0
  ).length;
  const trackers = data.preferences.languageTrackers || [];
  const sessionCount = trackers.reduce((total, tracker) => total + tracker.sessions.length, 0);
  const achievements = [
    { title: 'Primeiro passo', description: 'Conclua sua primeira tarefa.', progress: taskCount, goal: 1, symbol: '✦' },
    { title: 'Ritmo constante', description: 'Conclua cinco tarefas.', progress: taskCount, goal: 5, symbol: '✓' },
    { title: 'Primeira prática', description: 'Registre sua primeira sessão de idioma.', progress: sessionCount, goal: 1, symbol: 'あ' },
    { title: 'Sete sessões', description: 'Pratique idiomas em sete sessões.', progress: sessionCount, goal: 7, symbol: '語' },
    { title: 'Tempo para você', description: 'Conclua uma atividade de lazer ou autocuidado.', progress: activityCount, goal: 1, symbol: '♡' },
    { title: 'Novos horizontes', description: 'Adicione um segundo idioma à trilha.', progress: trackers.length, goal: 2, symbol: '✧' }
  ];
  achievementList.replaceChildren();
  achievements.forEach(achievement => {
    const unlocked = achievement.progress >= achievement.goal;
    const card = document.createElement('article');
    card.className = `achievement-card${unlocked ? ' is-unlocked' : ''}`;
    const symbol = document.createElement('span');
    symbol.className = 'achievement-symbol';
    symbol.setAttribute('aria-hidden', 'true');
    symbol.textContent = achievement.symbol;
    const copy = document.createElement('div');
    copy.className = 'achievement-copy';
    const title = document.createElement('h3');
    title.textContent = achievement.title;
    const description = document.createElement('p');
    description.textContent = achievement.description;
    const status = document.createElement('span');
    status.className = 'achievement-status';
    status.textContent = unlocked ? 'Conquistada' : `${Math.min(achievement.progress, achievement.goal)}/${achievement.goal}`;
    copy.append(title, description, status);
    card.append(symbol, copy);
    achievementList.append(card);
  });
}

function createButton(label, className, onClick) {
  const button = document.createElement('button');
  button.className = className;
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', onClick);
  return button;
}

const bookStatuses = {
  want: 'Quero ler',
  reading: 'Estou lendo',
  done: 'Já li'
};

function renderBooks() {
  const books = readData().books;
  const visibleBooks = books.filter(book => bookFilter === 'all' || book.status === bookFilter);
  bookList.replaceChildren();
  if (visibleBooks.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'book-empty';
    empty.textContent = books.length === 0
      ? 'Sua biblioteca está vazia. Adicione um livro para começar.'
      : 'Nenhum livro nesta categoria por enquanto.';
    bookList.append(empty);
    return;
  }

  visibleBooks.forEach(book => {
    const card = document.createElement('article');
    card.className = 'book-card';
    const cover = document.createElement('div');
    cover.className = 'book-cover';
    if (book.imageUrl) {
      const image = document.createElement('img');
      image.src = book.imageUrl;
      image.alt = `Capa de ${book.title}`;
      image.loading = 'lazy';
      cover.append(image);
    } else {
      cover.setAttribute('aria-hidden', 'true');
      const placeholder = document.createElement('span');
      placeholder.className = 'book-cover-placeholder';
      placeholder.textContent = 'Sem capa';
      cover.append(placeholder);
    }

    const content = document.createElement('div');
    content.className = 'book-card-content';
    const title = document.createElement('h3');
    title.textContent = book.title;
    const author = document.createElement('p');
    author.className = 'book-author';
    author.textContent = book.author || 'Autor(a) não informado(a)';
    const status = document.createElement('select');
    status.className = 'book-status-select';
    status.setAttribute('aria-label', `Status de leitura de ${book.title}`);
    Object.entries(bookStatuses).forEach(([value, label]) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      status.append(option);
    });
    status.value = book.status;
    status.addEventListener('change', () => {
      const updatedBooks = readData().books.map(item =>
        String(item.id) === String(book.id) ? { ...item, status: status.value } : item
      );
      saveData({ books: updatedBooks });
      renderBooks();
    });
    content.append(title, author, status);
    if (book.notes) {
      const notes = document.createElement('p');
      notes.className = 'book-notes';
      notes.textContent = book.notes;
      content.append(notes);
    }

    const actions = document.createElement('div');
    actions.className = 'book-card-actions';
    const imageInput = document.createElement('input');
    imageInput.className = 'file-input-hidden';
    imageInput.type = 'file';
    imageInput.accept = 'image/png,image/jpeg,image/webp,image/gif';
    imageInput.setAttribute('aria-label', `Escolher capa para ${book.title}`);
    const imageButton = createButton(
      book.imagePath ? 'Trocar capa' : 'Adicionar capa',
      'cancel-button book-image-button',
      () => imageInput.click()
    );
    imageButton.setAttribute('aria-label', `${book.imagePath ? 'Trocar' : 'Adicionar'} capa de ${book.title}`);
    imageButton.title = document.body.dataset.authenticated === 'true'
      ? imageButton.textContent
      : `${imageButton.textContent}; salva neste dispositivo`;
    imageInput.addEventListener('change', () => {
      const file = imageInput.files && imageInput.files[0];
      if (file) {
        window.dispatchEvent(new CustomEvent('floresce:upload-book-image', {
          detail: { bookId: book.id, file }
        }));
      }
      imageInput.value = '';
    });
    actions.append(imageButton, imageInput);
    if (book.imagePath) {
      const removeImage = createButton('Excluir só a capa', 'cancel-button book-remove-image-button', () => {
        window.dispatchEvent(new CustomEvent('floresce:delete-storage-images', { detail: { paths: [book.imagePath] } }));
        const updatedBooks = readData().books.map(item =>
          String(item.id) === String(book.id) ? { ...item, imagePath: null, imageUrl: null } : item
        );
        saveData({ books: updatedBooks });
        renderBooks();
      });
      removeImage.setAttribute('aria-label', `Excluir só a capa de ${book.title}`);
      removeImage.title = 'Remove somente a capa; o livro continua na biblioteca';
      removeImage.dataset.localImage = String(book.imagePath.startsWith('local:'));
      removeImage.disabled = document.body.dataset.authenticated !== 'true' && !book.imagePath.startsWith('local:');
      actions.append(removeImage);
    }
    actions.append(createButton('Excluir', 'cancel-button book-delete-button', () => {
      if (!window.confirm(`Excluir "${book.title}" da biblioteca?`)) return;
      if (book.imagePath) {
        window.dispatchEvent(new CustomEvent('floresce:delete-storage-images', { detail: { paths: [book.imagePath] } }));
      }
      saveData({ books: readData().books.filter(item => String(item.id) !== String(book.id)) });
      renderBooks();
    }));
    card.append(cover, content, actions);
    bookList.append(card);
  });
}

document.getElementById('add-book-button').addEventListener('click', () => {
  bookForm.reset();
  bookDialog.showModal();
  document.getElementById('book-title').focus();
});
bookForm.addEventListener('submit', event => {
  event.preventDefault();
  const title = document.getElementById('book-title').value.trim();
  if (!title) {
    document.getElementById('book-title').focus();
    return;
  }
  const books = readData().books;
  books.unshift({
    id: crypto.randomUUID(),
    title,
    author: document.getElementById('book-author').value.trim(),
    status: document.getElementById('book-status').value,
    notes: document.getElementById('book-notes').value.trim(),
    imagePath: null,
    imageUrl: null
  });
  saveData({ books });
  renderBooks();
  bookForm.reset();
  bookDialog.close();
  window.Floresce.showNotice('Livro adicionado à sua biblioteca.');
});
bookDialog.addEventListener('click', event => {
  if (event.target === bookDialog) bookDialog.close();
});
document.querySelectorAll('[data-book-filter]').forEach(button => {
  button.addEventListener('click', () => {
    bookFilter = button.dataset.bookFilter;
    document.querySelectorAll('[data-book-filter]').forEach(filter => {
      const selected = filter === button;
      filter.classList.toggle('selected', selected);
      filter.setAttribute('aria-pressed', String(selected));
    });
    renderBooks();
  });
});

function renderActivityItems(list, items, emptyMessage) {
  list.replaceChildren();
  if (items.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'activity-empty';
    empty.textContent = emptyMessage;
    list.append(empty);
    return;
  }

  items.forEach(activity => {
    const card = document.createElement('article');
    card.className = `activity-card${activity.done ? ' is-done' : ''}`;
    card.dataset.activityType = activity.type;
    const header = document.createElement('div');
    header.className = 'activity-card-top';
    const category = document.createElement('span');
    category.className = 'activity-category';
    const activityType = activityTypes[activity.type];
    category.textContent = `${activityType.icon} ${activityType.label}`;
    const status = document.createElement('span');
    status.className = 'activity-status';
    status.textContent = activity.done ? activityType.done : 'Planejado';
    header.append(category, status);

    const title = document.createElement('h3');
    title.className = 'activity-title';
    title.textContent = activity.title;
    card.append(header, title);

    if (activity.details) {
      const details = document.createElement('p');
      details.className = 'activity-details';
      details.textContent = activity.details;
      card.append(details);
    }
    if (activity.type === 'language' && activity.language) {
      const language = document.createElement('span');
      language.className = 'activity-language';
      language.textContent = `Prática: ${activity.language}`;
      card.append(language);
    }
    if (activity.imageUrl) {
      const image = document.createElement('img');
      image.className = 'activity-image';
      image.src = activity.imageUrl;
      image.alt = `Imagem de ${activity.title}`;
      image.loading = 'lazy';
      card.append(image);
    }

    const actions = document.createElement('div');
    actions.className = 'activity-card-actions';
    const completionButton = createButton(
      activity.done ? 'Desfazer conclusão' : activityType.action,
      'cancel-button',
      () => {
        const activities = readData().activities.map(item => {
          if (String(item.id) !== String(activity.id)) return item;
          const updated = { ...item, done: !item.done };
          if (updated.done) recordActivityCompletion(updated);
          else removeTodayActivityCompletion(updated);
          return updated;
        });
        saveData({ activities });
        renderActivities();
      }
    );
    completionButton.classList.add('activity-completion-button');
    completionButton.dataset.mobileLabel = activity.done ? 'Desfazer' : 'Concluir';
    actions.append(completionButton);

    const imageInput = document.createElement('input');
    imageInput.className = 'file-input-hidden';
    imageInput.type = 'file';
    imageInput.accept = 'image/png,image/jpeg,image/webp,image/gif';
    imageInput.setAttribute('aria-label', `Escolher imagem para ${activity.title}`);
    const imageButton = createButton(
      activity.imagePath ? 'Trocar imagem' : (activity.type === 'gym' ? 'Adicionar imagem do treino' : 'Adicionar imagem'),
      'cancel-button',
      () => imageInput.click()
    );
    imageButton.dataset.mobileLabel = activity.imagePath ? 'Trocar' : 'Imagem';
    imageButton.classList.add('activity-image-button');
    imageButton.setAttribute('aria-label', `${activity.imagePath ? 'Trocar' : 'Adicionar'} imagem para ${activity.title}`);
    imageButton.title = document.body.dataset.authenticated === 'true'
      ? imageButton.textContent
      : `${imageButton.textContent}; salva neste dispositivo`;
    imageInput.addEventListener('change', () => {
      const file = imageInput.files && imageInput.files[0];
      if (file) {
        window.dispatchEvent(new CustomEvent('floresce:upload-activity-image', {
          detail: { activityId: activity.id, file }
        }));
      }
      imageInput.value = '';
    });
    actions.append(imageButton, imageInput);
    if (activity.imagePath) {
      const removeImage = createButton('Excluir só a imagem', 'cancel-button activity-remove-image-button', () => {
        window.dispatchEvent(new CustomEvent('floresce:delete-storage-images', { detail: { paths: [activity.imagePath] } }));
        const activities = readData().activities.map(item =>
          String(item.id) === String(activity.id) ? { ...item, imagePath: null, imageUrl: null } : item
        );
        saveData({ activities });
        renderActivities();
      });
      removeImage.setAttribute('aria-label', `Excluir só a imagem de ${activity.title}`);
      removeImage.title = 'Remove somente a imagem; a atividade continua na lista';
      removeImage.dataset.localImage = String(activity.imagePath.startsWith('local:'));
      removeImage.disabled = document.body.dataset.authenticated !== 'true' && !activity.imagePath.startsWith('local:');
      actions.append(removeImage);
    }
    actions.append(createButton('Excluir', 'cancel-button activity-delete-button', () => {
      if (!window.confirm(`Excluir "${activity.title}" da sua lista?`)) return;
      if (activity.imagePath) {
        window.dispatchEvent(new CustomEvent('floresce:delete-storage-images', { detail: { paths: [activity.imagePath] } }));
      }
      saveData({ activities: readData().activities.filter(item => String(item.id) !== String(activity.id)) });
      renderActivities();
    }));
    card.append(actions);
    list.append(card);
  });
}

function renderActivities() {
  const activities = readData().activities;
  const timeActivities = activities.filter(activity => ['movie', 'series', 'game'].includes(activity.type));
  const visibleTimeActivities = timeActivities
    .filter(activity => activityFilter === 'all' || activity.type === activityFilter)
    .filter(activity => activityStatusFilter === 'done' ? activity.done : !activity.done);
  const timeEmptyMessage = activityStatusFilter === 'done'
    ? 'Nenhum filme, série ou jogo concluído nesta lista ainda.'
    : 'Adicione um filme, uma série ou um jogo para começar.';
  renderActivityItems(activityList, visibleTimeActivities, timeEmptyMessage);

  const workouts = activities.filter(activity =>
    activity.type === 'gym' && (trainingStatusFilter === 'done' ? activity.done : !activity.done)
  );
  const trainingEmptyMessage = trainingStatusFilter === 'done'
    ? 'Os treinos concluídos vão aparecer aqui.'
    : 'Planeje seu primeiro treino e ele aparecerá aqui.';
  renderActivityItems(trainingList, workouts, trainingEmptyMessage);
}

function setActivityCreationContext(context) {
  const isTraining = context === 'training';
  activityType.disabled = isTraining;
  Array.from(activityType.options).forEach(option => {
    option.hidden = isTraining ? option.value !== 'gym' : !['movie', 'series', 'game'].includes(option.value);
  });
  activityType.value = isTraining ? 'gym' : 'movie';
  document.getElementById('activity-dialog-title').textContent = isTraining ? 'Planejar treino' : 'Nova atividade';
  document.getElementById('activity-submit-button').textContent = isTraining ? 'Adicionar treino' : 'Adicionar à lista';
}

function removeTodayActivityCompletion(activity) {
  const todayKey = getLocalDateKey();
  activity.completionDates = Array.isArray(activity.completionDates)
    ? activity.completionDates.filter(date => date !== todayKey)
    : [];
}

function recordActivityCompletion(activity) {
  const now = new Date();
  const todayKey = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0')
  ].join('-');
  const daysSinceMonday = (now.getDay() + 6) % 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysSinceMonday);
  const currentWeek = new Set(Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index);
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0')
    ].join('-');
  }));
  const completionDates = Array.isArray(activity.completionDates)
    ? activity.completionDates.filter(date => currentWeek.has(date))
    : [];
  if (!completionDates.includes(todayKey)) completionDates.push(todayKey);
  activity.completionDates = completionDates;
}

savingsGoalImageButton.addEventListener('click', () => savingsGoalImage.click());
savingsGoalImage.addEventListener('change', () => {
  const file = savingsGoalImage.files && savingsGoalImage.files[0];
  clearSavingsGoalImageSelection(false);
  if (file) {
    savingsGoalImageName.textContent = file.name;
    if (['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type) &&
      file.size <= 5 * 1024 * 1024) {
      pendingSavingsGoalImageUrl = URL.createObjectURL(file);
      savingsGoalImagePreview.src = pendingSavingsGoalImageUrl;
      savingsGoalImagePreviewWrap.hidden = false;
    }
  }
});
savingsGoalForm.addEventListener('submit', event => {
  event.preventDefault();
  const title = document.getElementById('savings-goal-title').value.trim();
  const targetCents = Math.round(Number(document.getElementById('savings-goal-target').value) * 100);
  const imageFile = savingsGoalImage.files && savingsGoalImage.files[0];
  const acceptedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
  if (!title || !Number.isSafeInteger(targetCents) || targetCents <= 0) {
    window.Floresce.showNotice('Informe o nome e um valor válido para sua meta.', true);
    return;
  }
  if (imageFile && (!acceptedTypes.includes(imageFile.type) || imageFile.size > 5 * 1024 * 1024)) {
    window.Floresce.showNotice('Escolha uma imagem PNG, JPG, WEBP ou GIF de até 5 MB.', true);
    return;
  }
  const savingsGoals = readData().preferences.savingsGoals || [];
  const goalId = crypto.randomUUID();
  saveSavingsGoals([{
    id: goalId,
    title,
    targetCents,
    savedCents: 0,
    imagePath: null,
    imageUrl: null
  }, ...savingsGoals]);
  renderSavingsGoals();
  savingsGoalForm.reset();
  clearSavingsGoalImageSelection();
  if (imageFile) {
    window.dispatchEvent(new CustomEvent('floresce:upload-savings-goal-image', {
      detail: { goalId, file: imageFile }
    }));
  }
  window.Floresce.showNotice('Seu cofrinho foi criado.');
});

languageForm.addEventListener('submit', event => {
  event.preventDefault();
  const name = document.getElementById('language-name').value.trim();
  const level = document.getElementById('language-level').value;
  const weeklyGoalMinutes = Number(document.getElementById('language-weekly-goal').value);
  if (!name || !Number.isInteger(weeklyGoalMinutes) || weeklyGoalMinutes < 15 || weeklyGoalMinutes > 10080) {
    window.Floresce.showNotice('Informe o idioma e uma meta semanal entre 15 e 10.080 minutos.', true);
    return;
  }
  const languageTrackers = readData().preferences.languageTrackers || [];
  if (languageTrackers.some(tracker => tracker.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    window.Floresce.showNotice('Esse idioma já está na sua trilha.', true);
    return;
  }
  saveLanguageTrackers([{
    id: crypto.randomUUID(),
    name,
    level,
    weeklyGoalMinutes,
    sessions: []
  }, ...languageTrackers]);
  languageForm.reset();
  document.getElementById('language-weekly-goal').value = '120';
  window.Floresce.showNotice(`${name} foi adicionado à sua trilha.`);
});

function openActivityDialog(context) {
  activityForm.reset();
  document.getElementById('activity-image-name').textContent = 'Nenhuma imagem selecionada';
  setActivityCreationContext(context);
  activityDialog.showModal();
  document.getElementById('activity-title').focus();
}

document.getElementById('add-activity-button').addEventListener('click', () => openActivityDialog('life'));
document.getElementById('add-training-button').addEventListener('click', () => openActivityDialog('training'));
document.getElementById('activity-image-picker').addEventListener('click', () => {
  document.getElementById('activity-image-input').click();
});
document.getElementById('activity-image-input').addEventListener('change', event => {
  const file = event.currentTarget.files && event.currentTarget.files[0];
  document.getElementById('activity-image-name').textContent = file ? file.name : 'Nenhuma imagem selecionada';
});
function updateFilterButtons(selector, datasetKey, value) {
  document.querySelectorAll(selector).forEach(button => {
    const selected = button.dataset[datasetKey] === value;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
}

document.querySelectorAll('[data-activity-filter]').forEach(button => {
  button.addEventListener('click', () => {
    activityFilter = button.dataset.activityFilter;
    updateFilterButtons('[data-activity-filter]', 'activityFilter', activityFilter);
    renderActivities();
  });
});
document.querySelectorAll('[data-activity-status]').forEach(button => {
  button.addEventListener('click', () => {
    activityStatusFilter = button.dataset.activityStatus;
    updateFilterButtons('[data-activity-status]', 'activityStatus', activityStatusFilter);
    renderActivities();
  });
});
document.querySelectorAll('[data-training-status]').forEach(button => {
  button.addEventListener('click', () => {
    trainingStatusFilter = button.dataset.trainingStatus;
    updateFilterButtons('[data-training-status]', 'trainingStatus', trainingStatusFilter);
    renderActivities();
  });
});
activityForm.addEventListener('submit', event => {
  event.preventDefault();
  const title = document.getElementById('activity-title').value.trim();
  if (!title) {
    document.getElementById('activity-title').focus();
    return;
  }
  const type = activityType.value;
  const activityId = crypto.randomUUID();
  const imageFile = document.getElementById('activity-image-input').files?.[0];
  const activities = readData().activities;
  activities.unshift({
    id: activityId,
    type,
    title,
    details: document.getElementById('activity-details').value.trim(),
    language: null,
    done: false,
    imagePath: null,
    imageUrl: null
  });
  saveData({ activities });
  if (type === 'gym') {
    trainingStatusFilter = 'pending';
    updateFilterButtons('[data-training-status]', 'trainingStatus', trainingStatusFilter);
  } else {
    activityFilter = 'all';
    activityStatusFilter = 'pending';
    updateFilterButtons('[data-activity-filter]', 'activityFilter', activityFilter);
    updateFilterButtons('[data-activity-status]', 'activityStatus', activityStatusFilter);
  }
  renderActivities();
  activityForm.reset();
  document.getElementById('activity-image-name').textContent = 'Nenhuma imagem selecionada';
  setActivityCreationContext('life');
  activityDialog.close();
  if (imageFile) window.dispatchEvent(new CustomEvent('floresce:upload-activity-image', {
    detail: { activityId, file: imageFile }
  }));
});
activityDialog.addEventListener('click', event => {
  if (event.target === activityDialog) activityDialog.close();
});

function wordCount(value) {
  const trimmed = value.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function applyEssayTypography() {
  essayContent.style.fontFamily = essayFontFamily.value;
  essayContent.style.color = essayTextColor.value;
}

function defaultEssayTextColor() {
  const textColor = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim();
  return /^#[0-9a-f]{6}$/i.test(textColor) ? textColor : '#403648';
}

function updateEssayImagePreview() {
  const imageUrl = pendingEssayImageUrl || (removeSavedEssayImage ? '' : savedEssayImageUrl);
  const hasSavedImage = Boolean(savedEssayImagePath && !removeSavedEssayImage);
  essayImagePreviewWrap.hidden = !imageUrl && !hasSavedImage;
  essayImagePreview.hidden = !imageUrl;
  if (imageUrl) essayImagePreview.src = imageUrl;
  else essayImagePreview.removeAttribute('src');
  essayImageName.textContent = pendingEssayImage
    ? pendingEssayImage.name
    : (savedEssayImagePath && !removeSavedEssayImage ? 'Imagem salva no rascunho' : 'Opcional');
  essayImageButton.textContent = pendingEssayImage || savedEssayImagePath && !removeSavedEssayImage
    ? 'Trocar imagem'
    : 'Adicionar imagem';
}

function discardPendingEssayImage() {
  if (pendingEssayImageUrl) URL.revokeObjectURL(pendingEssayImageUrl);
  pendingEssayImage = null;
  pendingEssayImageUrl = null;
  essayImageInput.value = '';
}

function updateWordCount() {
  const count = wordCount(essayContent.value);
  document.getElementById('essay-word-count').textContent = `${count} ${count === 1 ? 'palavra' : 'palavras'}`;
}

function clearEssayEditor() {
  discardPendingEssayImage();
  editingEssayId = null;
  savedEssayImagePath = null;
  savedEssayImageUrl = null;
  removeSavedEssayImage = false;
  essayForm.reset();
  essayTextColor.value = defaultEssayTextColor();
  applyEssayTypography();
  updateEssayImagePreview();
  document.getElementById('essay-save-button').textContent = 'Salvar rascunho';
  updateWordCount();
}

function renderEssays() {
  essayList.replaceChildren();
  const savedEssays = [...readData().essays].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  if (savedEssays.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'essay-empty';
    empty.textContent = 'Seus textos salvos vão aparecer aqui.';
    essayList.append(empty);
    return;
  }
  savedEssays.forEach(essay => {
    const card = document.createElement('article');
    card.className = 'essay-card';
    const copy = document.createElement('div');
    copy.className = 'essay-card-copy';
    const title = document.createElement('h4');
    title.textContent = essay.title;
    const meta = document.createElement('p');
    const date = new Date(essay.updatedAt);
    const dateLabel = Number.isNaN(date.getTime()) ? 'Data não disponível' : date.toLocaleDateString('pt-BR');
    meta.textContent = `${essay.theme || 'Sem tema'} · ${wordCount(essay.content)} palavras · ${dateLabel}`;
    const preview = document.createElement('p');
    preview.className = 'essay-preview';
    preview.textContent = essay.content.slice(0, 180);
    preview.style.fontFamily = essay.fontFamily || 'Georgia';
    preview.style.color = essay.textColor || 'var(--ink)';
    copy.append(title, meta, preview);
    if (essay.imageUrl) {
      const image = document.createElement('img');
      image.className = 'essay-card-image';
      image.src = essay.imageUrl;
      image.alt = `Imagem do rascunho ${essay.title}`;
      image.loading = 'lazy';
      card.append(image);
    }
    const actions = document.createElement('div');
    actions.className = 'essay-card-actions';
    actions.append(createButton('Continuar', 'cancel-button', () => {
      discardPendingEssayImage();
      editingEssayId = essay.id;
      document.getElementById('essay-title').value = essay.title;
      document.getElementById('essay-theme').value = essay.theme;
      essayContent.value = essay.content;
      essayFontFamily.value = essay.fontFamily || 'Georgia';
      essayTextColor.value = essay.textColor || defaultEssayTextColor();
      savedEssayImagePath = essay.imagePath || null;
      savedEssayImageUrl = essay.imageUrl || null;
      removeSavedEssayImage = false;
      applyEssayTypography();
      updateEssayImagePreview();
      document.getElementById('essay-save-button').textContent = 'Atualizar rascunho';
      updateWordCount();
      document.getElementById('essay-title').focus();
    }));
    actions.append(createButton('Excluir', 'cancel-button', () => {
      if (!window.confirm(`Excluir o rascunho "${essay.title}"?`)) return;
      if (essay.imagePath) {
        window.dispatchEvent(new CustomEvent('floresce:delete-storage-images', { detail: { paths: [essay.imagePath] } }));
      }
      saveData({ essays: readData().essays.filter(item => String(item.id) !== String(essay.id)) });
      if (String(editingEssayId) === String(essay.id)) clearEssayEditor();
      renderEssays();
    }));
    card.append(copy, actions);
    essayList.append(card);
  });
}

essayContent.addEventListener('input', updateWordCount);
essayFontFamily.addEventListener('change', applyEssayTypography);
essayFontFamily.addEventListener('input', applyEssayTypography);
essayTextColor.addEventListener('input', applyEssayTypography);
essayImageButton.addEventListener('click', () => essayImageInput.click());
essayImageInput.addEventListener('change', () => {
  const file = essayImageInput.files && essayImageInput.files[0];
  if (!file) return;
  const acceptedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
  if (!acceptedTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
    window.Floresce.showNotice('Escolha uma imagem PNG, JPG, WEBP ou GIF de até 5 MB.', true);
    essayImageInput.value = '';
    return;
  }
  discardPendingEssayImage();
  pendingEssayImage = file;
  pendingEssayImageUrl = URL.createObjectURL(file);
  removeSavedEssayImage = false;
  updateEssayImagePreview();
});
document.getElementById('essay-remove-image-button').addEventListener('click', () => {
  discardPendingEssayImage();
  removeSavedEssayImage = true;
  updateEssayImagePreview();
});
essayTextColor.value = defaultEssayTextColor();
applyEssayTypography();
document.getElementById('essay-clear-button').addEventListener('click', () => {
  if ((essayContent.value.trim() || pendingEssayImage) && !window.confirm('Limpar o texto aberto no editor? O rascunho salvo não será excluído.')) return;
  clearEssayEditor();
});
essayForm.addEventListener('submit', event => {
  event.preventDefault();
  const title = document.getElementById('essay-title').value.trim();
  const content = essayContent.value.trim();
  if (!title || !content) {
    if (!title) document.getElementById('essay-title').focus();
    else essayContent.focus();
    return;
  }
  const essays = readData().essays;
  const existingIndex = essays.findIndex(essay => String(essay.id) === String(editingEssayId));
  const essayId = existingIndex >= 0 ? essays[existingIndex].id : crypto.randomUUID();
  const previousImagePath = savedEssayImagePath;
  const shouldRemoveImage = removeSavedEssayImage && !pendingEssayImage;
  const imageFile = pendingEssayImage;
  const essay = {
    id: essayId,
    title,
    theme: document.getElementById('essay-theme').value.trim(),
    content,
    updatedAt: new Date().toISOString(),
    fontFamily: essayFontFamily.value,
    textColor: essayTextColor.value,
    imagePath: shouldRemoveImage ? null : savedEssayImagePath,
    imageUrl: shouldRemoveImage ? null : savedEssayImageUrl
  };
  if (existingIndex >= 0) essays[existingIndex] = essay;
  else essays.unshift(essay);
  saveData({ essays });
  renderEssays();
  clearEssayEditor();
  if (imageFile) {
    window.dispatchEvent(new CustomEvent('floresce:upload-essay-image', {
      detail: { essayId, file: imageFile }
    }));
  } else if (shouldRemoveImage && previousImagePath) {
    window.dispatchEvent(new CustomEvent('floresce:delete-storage-images', {
      detail: { paths: [previousImagePath] }
    }));
  }
  window.Floresce.showNotice('Rascunho salvo no seu espaço.');
});

function buildReport() {
  const data = readData();
  const completedTasks = data.tasks.filter(item => item.done).length;
  const completedRoutines = data.routines.filter(item => item.done).length;
  const completedActivities = data.activities.filter(item => item.done).length;
  const dateLabel = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date());
  const subjectLines = data.subjects.length
    ? data.subjects.map(subject => `• ${subject.title}: ${Math.min(Math.max(subject.progress, 0), 100)}%`).join('\n')
    : '• Nenhuma matéria cadastrada.';
  const report = [
    `Relatório de progresso — ${dateLabel}`,
    '',
    `Tarefas concluídas: ${completedTasks} de ${data.tasks.length}.`,
    `Matérias acompanhadas: ${data.subjects.length}.`,
    `Etapas de rotina concluídas: ${completedRoutines} de ${data.routines.length}.`,
    `Atividades concluídas: ${completedActivities} de ${data.activities.length}.`,
    `Redações salvas: ${data.essays.length}.`,
    `Livros lidos: ${data.books.filter(book => book.status === 'done').length} de ${data.books.length}.`,
    '',
    'Progresso por matéria:',
    subjectLines
  ].join('\n');

  reportOutput.replaceChildren();
  const heading = document.createElement('h3');
  heading.textContent = `Seu progresso — ${dateLabel}`;
  const list = document.createElement('ul');
  [
    `Tarefas concluídas: ${completedTasks} de ${data.tasks.length}.`,
    `Matérias acompanhadas: ${data.subjects.length}.`,
    `Rotinas concluídas: ${completedRoutines} de ${data.routines.length}.`,
    `Atividades concluídas: ${completedActivities} de ${data.activities.length}.`,
    `Redações salvas: ${data.essays.length}.`,
    `Livros lidos: ${data.books.filter(book => book.status === 'done').length} de ${data.books.length}.`
  ].forEach(text => {
    const item = document.createElement('li');
    item.textContent = text;
    list.append(item);
  });
  const subjects = document.createElement('p');
  subjects.className = 'report-subjects';
  subjects.textContent = data.subjects.length ? `Matérias: ${data.subjects.map(subject => `${subject.title} (${subject.progress}%)`).join(' · ')}` : 'Nenhuma matéria cadastrada.';
  reportOutput.append(heading, list, subjects);
  currentReport = report;
  reportActions.download.disabled = false;
  reportActions.print.disabled = false;
}

document.getElementById('generate-report-button').addEventListener('click', buildReport);
reportActions.download.addEventListener('click', () => {
  if (!currentReport) return;
  const url = URL.createObjectURL(new Blob([currentReport], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'relatorio-rotina-pokemon.txt';
  link.click();
  URL.revokeObjectURL(url);
});
reportActions.print.addEventListener('click', () => {
  if (!currentReport) return;
  document.body.classList.add('print-report');
  window.addEventListener('afterprint', () => document.body.classList.remove('print-report'), { once: true });
  window.print();
});

document.getElementById('profile-form').addEventListener('submit', event => {
  event.preventDefault();
  const displayName = document.getElementById('profile-display-name').value.trim();
  const selectedPalette = document.querySelector('[name="palette"]:checked');
  if (!selectedPalette) return;
  const paletteChanged = selectedPalette.value !== readData().preferences.palette;
  const preferences = { ...readData().preferences, displayName, palette: selectedPalette.value };
  saveData({ preferences });
  if (paletteChanged) window.dispatchEvent(new Event('floresce:profile-palette-changed'));
  window.dispatchEvent(new CustomEvent('floresce:update-profile', { detail: { displayName } }));
  document.getElementById('profile-dialog').close();
  window.Floresce.showNotice('Seu perfil foi atualizado.');
});
document.getElementById('profile-dialog').addEventListener('click', event => {
  if (event.target === event.currentTarget) event.currentTarget.close();
});

window.addEventListener('floresce:data-loaded', () => {
  renderActivities();
  renderSavingsGoals();
  renderLanguageTrackers();
  renderAchievements();
  renderEssays();
  renderBooks();
});

window.addEventListener('floresce:data-updated', () => {
  renderSavingsGoals();
  renderLanguageTrackers();
  renderAchievements();
});

setActivityCreationContext('life');
updateWordCount();
renderSavingsGoals();
renderLanguageTrackers();
renderAchievements();
renderBooks();
renderActivities();
renderEssays();
