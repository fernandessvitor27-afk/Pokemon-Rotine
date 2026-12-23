const activityDialog = document.getElementById('activity-dialog');
const activityForm = document.getElementById('activity-form');
const activityType = document.getElementById('activity-type');
const activityLanguage = document.getElementById('activity-language');
const activityLanguageLabel = document.getElementById('activity-language-label');
const activityList = document.getElementById('activity-list');
const essayForm = document.getElementById('essay-form');
const essayList = document.getElementById('essay-list');
const essayContent = document.getElementById('essay-content');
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
let bookFilter = 'all';
let editingEssayId = null;
let currentReport = '';

function readData() {
  return window.Floresce.getData();
}

function saveData(changes) {
  window.Floresce.setData({ ...readData(), ...changes });
  window.Floresce.persistData();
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
      removeImage.title = 'Remove somente a capa; o livro continua na biblioteca';
      removeImage.dataset.localImage = String(book.imagePath.startsWith('local:'));
      removeImage.disabled = document.body.dataset.authenticated !== 'true' && !book.imagePath.startsWith('local:');
      actions.append(removeImage);
    }
    actions.append(createButton('Excluir', 'cancel-button', () => {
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

function renderActivities() {
  const data = readData();
  const items = data.activities.filter(activity => activityFilter === 'all' || activity.type === activityFilter);
  activityList.replaceChildren();
  if (items.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'activity-empty';
    empty.textContent = activityFilter === 'all'
      ? 'Seu espaço está pronto. Adicione idiomas, treinos, hobbies ou algo para curtir.'
      : 'Nenhuma atividade nesta categoria ainda.';
    activityList.append(empty);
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
    actions.append(createButton(
      activity.done ? 'Desfazer conclusão' : activityType.action,
      'cancel-button',
      () => {
        const activities = readData().activities.map(item => {
          if (String(item.id) !== String(activity.id)) return item;
          const updated = { ...item, done: !item.done };
          if (updated.done) recordActivityCompletion(updated);
          return updated;
        });
        saveData({ activities });
        renderActivities();
      }
    ));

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
    imageButton.classList.add('activity-image-button');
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
      removeImage.title = 'Remove somente a imagem; a atividade continua na lista';
      removeImage.dataset.localImage = String(activity.imagePath.startsWith('local:'));
      removeImage.disabled = document.body.dataset.authenticated !== 'true' && !activity.imagePath.startsWith('local:');
      actions.append(removeImage);
    }
    actions.append(createButton('Excluir', 'cancel-button', () => {
      if (!window.confirm(`Excluir "${activity.title}" da sua lista?`)) return;
      if (activity.imagePath) {
        window.dispatchEvent(new CustomEvent('floresce:delete-storage-images', { detail: { paths: [activity.imagePath] } }));
      }
      saveData({ activities: readData().activities.filter(item => String(item.id) !== String(activity.id)) });
      renderActivities();
    }));
    card.append(actions);
    activityList.append(card);
  });
}

function updateActivityLanguageField() {
  const isLanguage = activityType.value === 'language';
  activityLanguage.hidden = !isLanguage;
  activityLanguageLabel.hidden = !isLanguage;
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

document.getElementById('add-activity-button').addEventListener('click', () => {
  activityForm.reset();
  document.getElementById('activity-image-name').textContent = 'Nenhuma imagem selecionada';
  updateActivityLanguageField();
  activityDialog.showModal();
  document.getElementById('activity-title').focus();
});
activityType.addEventListener('change', updateActivityLanguageField);
document.getElementById('activity-image-picker').addEventListener('click', () => {
  document.getElementById('activity-image-input').click();
});
document.getElementById('activity-image-input').addEventListener('change', event => {
  const file = event.currentTarget.files && event.currentTarget.files[0];
  document.getElementById('activity-image-name').textContent = file ? file.name : 'Nenhuma imagem selecionada';
});
document.querySelectorAll('[data-activity-filter]').forEach(button => {
  button.addEventListener('click', () => {
    activityFilter = button.dataset.activityFilter;
    document.querySelectorAll('[data-activity-filter]').forEach(filter => {
      const selected = filter === button;
      filter.classList.toggle('selected', selected);
      filter.setAttribute('aria-pressed', String(selected));
    });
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
    language: type === 'language' ? activityLanguage.value : null,
    done: false,
    imagePath: null,
    imageUrl: null
  });
  saveData({ activities });
  renderActivities();
  activityForm.reset();
  document.getElementById('activity-image-name').textContent = 'Nenhuma imagem selecionada';
  updateActivityLanguageField();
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

function updateWordCount() {
  const count = wordCount(essayContent.value);
  document.getElementById('essay-word-count').textContent = `${count} ${count === 1 ? 'palavra' : 'palavras'}`;
}

function clearEssayEditor() {
  editingEssayId = null;
  essayForm.reset();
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
    copy.append(title, meta);
    const actions = document.createElement('div');
    actions.className = 'essay-card-actions';
    actions.append(createButton('Continuar', 'cancel-button', () => {
      editingEssayId = essay.id;
      document.getElementById('essay-title').value = essay.title;
      document.getElementById('essay-theme').value = essay.theme;
      essayContent.value = essay.content;
      document.getElementById('essay-save-button').textContent = 'Atualizar rascunho';
      updateWordCount();
      document.getElementById('essay-title').focus();
    }));
    actions.append(createButton('Excluir', 'cancel-button', () => {
      if (!window.confirm(`Excluir o rascunho "${essay.title}"?`)) return;
      saveData({ essays: readData().essays.filter(item => String(item.id) !== String(essay.id)) });
      if (String(editingEssayId) === String(essay.id)) clearEssayEditor();
      renderEssays();
    }));
    card.append(copy, actions);
    essayList.append(card);
  });
}

essayContent.addEventListener('input', updateWordCount);
document.getElementById('essay-clear-button').addEventListener('click', () => {
  if (essayContent.value.trim() && !window.confirm('Limpar o texto aberto no editor? O rascunho salvo não será excluído.')) return;
  clearEssayEditor();
});
essayForm.addEventListener('submit', event => {
  event.preventDefault();
  const title = document.getElementById('essay-title').value.trim();
  const content = essayContent.value.trim();
  if (!title || !content) return;
  const essays = readData().essays;
  const existingIndex = essays.findIndex(essay => String(essay.id) === String(editingEssayId));
  const essay = {
    id: existingIndex >= 0 ? essays[existingIndex].id : crypto.randomUUID(),
    title,
    theme: document.getElementById('essay-theme').value.trim(),
    content,
    updatedAt: new Date().toISOString()
  };
  if (existingIndex >= 0) essays[existingIndex] = essay;
  else essays.unshift(essay);
  saveData({ essays });
  renderEssays();
  clearEssayEditor();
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
  const preferences = { displayName, palette: selectedPalette.value };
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
  renderEssays();
  renderBooks();
});

updateActivityLanguageField();
updateWordCount();
renderBooks();
renderActivities();
renderEssays();
