// TaskFlow Frontend — ES6+, Fetch API CRUD, 5 UI States, Event Delegation & Anti-XSS
const API_BASE = '/api/tasks';

const connBadgeEl = document.querySelector('#conn-badge');
const statTotalEl = document.querySelector('#stat-total');
const statActiveEl = document.querySelector('#stat-active');
const statDoneEl = document.querySelector('#stat-done');
const statProgressEl = document.querySelector('#stat-progress');
const formHeadingEl = document.querySelector('#form-heading');
const taskFormEl = document.querySelector('#task-form');
const taskIdInput = document.querySelector('#task-id');
const titleInput = document.querySelector('#task-title');
const categoryInput = document.querySelector('#task-category');
const priorityInput = document.querySelector('#task-priority');
const dueInput = document.querySelector('#task-due');
const titleErrorEl = document.querySelector('#title-error');
const btnSubmitEl = document.querySelector('#btn-submit');
const btnCancelEditEl = document.querySelector('#btn-cancel-edit');
const searchInputEl = document.querySelector('#search-input');
const filterGroupEl = document.querySelector('#filter-group');
const statePanelEl = document.querySelector('#state-panel');
const taskListEl = document.querySelector('#task-list');
const deleteModalEl = document.querySelector('#delete-modal');
const deleteModalTextEl = document.querySelector('#delete-modal-text');
const btnCancelDeleteEl = document.querySelector('#btn-cancel-delete');
const btnConfirmDeleteEl = document.querySelector('#btn-confirm-delete');
const toastEl = document.querySelector('#toast');

let currentFilter = 'all';
let currentTasks = [];
let pendingDeleteId = null;
let latestRequestId = 0;
let searchTimer = null;
let toastTimer = null;

const showToast = (message, isError = false) => {
  toastEl.textContent = message;
  toastEl.classList.toggle('error', isError);
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2800);
};

// Fetch tidak otomatis reject untuk status HTTP 400/404/500, jadi wajib cek res.ok.
const apiRequest = async (url, options = {}) => {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(payload.pesan || `Permintaan gagal (HTTP ${res.status})`);
  return payload;
};

const setViewState = (mode, message = '') => {
  statePanelEl.classList.remove('error', 'hidden');
  if (mode === 'success') {
    statePanelEl.classList.add('hidden');
    statePanelEl.replaceChildren();
    return;
  }
  taskListEl.replaceChildren();
  if (mode === 'loading') {
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < 3; i++) {
      const bar = document.createElement('div');
      bar.className = 'skeleton';
      fragment.appendChild(bar);
    }
    const caption = document.createElement('p');
    caption.textContent = 'Memuat daftar tugas dari server...';
    fragment.appendChild(caption);
    statePanelEl.replaceChildren(fragment);
    return;
  }
  if (mode === 'empty') {
    statePanelEl.textContent = message || 'Belum ada tugas yang cocok. Tambahkan tugas baru di atas!';
    return;
  }
  if (mode === 'error') {
    statePanelEl.classList.add('error');
    const p = document.createElement('p');
    p.textContent = message || 'Gagal terhubung ke server API.';
    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'btn btn-danger btn-sm';
    retryBtn.textContent = 'Coba Lagi (Retry)';
    retryBtn.addEventListener('click', loadTasks);
    statePanelEl.replaceChildren(p, retryBtn);
  }
};

const updateSummaryCards = ({ total = 0, active = 0, done = 0 } = {}) => {
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  statTotalEl.textContent = total;
  statActiveEl.textContent = active;
  statDoneEl.textContent = done;
  statProgressEl.textContent = `${percent}%`;
};

const getPriorityClass = (priority) => {
  if (priority === 'Tinggi') return 'pill pill-high';
  if (priority === 'Rendah') return 'pill pill-low';
  return 'pill pill-medium';
};

const isOverdue = (task) => {
  if (!task.due_date || Number(task.is_done)) return false;
  const today = new Date();
  const localToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const due = new Date(`${task.due_date}T00:00:00`);
  return due < localToday;
};

// Render DOM dengan createElement, textContent, dan DocumentFragment (anti-XSS).
const renderTasks = (tasks) => {
  if (!tasks.length) {
    setViewState('empty', 'Tidak ada tugas pada filter atau kata kunci ini.');
    return;
  }
  setViewState('success');
  const fragment = document.createDocumentFragment();

  tasks.forEach((task) => {
    const isDone = Boolean(Number(task.is_done));
    const li = document.createElement('li');
    li.className = isDone ? 'task-item is-done' : 'task-item';
    if (isOverdue(task)) li.classList.add("is-overdue");
    li.dataset.id = task.id;

    const left = document.createElement('div');
    left.className = 'task-left';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-check';
    checkbox.checked = isDone;
    checkbox.dataset.action = 'toggle';
    checkbox.setAttribute('aria-label', `Tandai selesai: ${task.title}`);

    const info = document.createElement('div');
    const title = document.createElement('div');
    title.className = 'task-title';
    title.textContent = task.title;

    const meta = document.createElement('div');
    meta.className = 'task-meta';
    const category = document.createElement('span');
    category.className = 'pill';
    category.textContent = task.category;
    const priority = document.createElement('span');
    priority.className = getPriorityClass(task.priority);
    priority.textContent = task.priority;
    meta.append(category, priority);

    if (task.due_date) {
      const due = document.createElement('span');
      due.className = isOverdue(task) ? 'pill pill-overdue' : 'pill';
      due.textContent = isOverdue(task) ? `Terlambat · ${task.due_date}` : `Tenggat: ${task.due_date}`;
      meta.appendChild(due);
    }
    info.append(title, meta);
    left.append(checkbox, info);

    const actions = document.createElement('div');
    actions.className = 'task-actions';
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-secondary btn-sm';
    editBtn.dataset.action = 'edit';
    editBtn.textContent = 'Edit';
    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-danger btn-sm';
    deleteBtn.dataset.action = 'delete';
    deleteBtn.textContent = 'Hapus';
    actions.append(editBtn, deleteBtn);

    li.append(left, actions);
    fragment.appendChild(li);
  });
  taskListEl.replaceChildren(fragment);
};

// READ: latestRequestId mencegah respons pencarian lama menimpa hasil terbaru.
const loadTasks = async () => {
  const requestId = ++latestRequestId;
  const params = new URLSearchParams({
    q: searchInputEl.value.trim(),
    status: currentFilter
  });
  setViewState('loading');
  try {
    const result = await apiRequest(`${API_BASE}?${params.toString()}`);
    if (requestId !== latestRequestId) return;
    currentTasks = result.data || [];
    connBadgeEl.textContent = 'API: Terhubung';
    connBadgeEl.classList.remove('offline');
    updateSummaryCards(result.summary);
    renderTasks(currentTasks);
  } catch (err) {
    if (requestId !== latestRequestId) return;
    connBadgeEl.textContent = 'API: Terputus';
    connBadgeEl.classList.add('offline');
    setViewState('error', `Gagal memuat tugas: ${err.message}`);
  }
};

const resetFormMode = () => {
  taskFormEl.reset();
  taskIdInput.value = '';
  priorityInput.value = 'Sedang';
  titleInput.classList.remove('is-invalid');
  titleErrorEl.textContent = '';
  formHeadingEl.textContent = 'Tambah Tugas Baru';
  btnSubmitEl.textContent = 'Simpan Tugas';
  btnCancelEditEl.classList.add('hidden');
};

titleInput.addEventListener('input', () => {
  const len = titleInput.value.trim().length;
  const invalid = len > 0 && len < 3;
  titleInput.classList.toggle('is-invalid', invalid);
  titleErrorEl.textContent = invalid ? 'Minimal 3 karakter.' : '';
});

// CREATE / UPDATE: submit dinonaktifkan selama request agar tidak double-submit.
taskFormEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = titleInput.value.trim();
  if (title.length < 3 || title.length > 150) {
    titleInput.classList.add('is-invalid');
    titleErrorEl.textContent = 'Judul tugas minimal 3 dan maksimal 150 karakter.';
    titleInput.focus();
    return;
  }

  const payload = {
    title,
    category: categoryInput.value,
    priority: priorityInput.value,
    due_date: dueInput.value || null
  };
  const editId = taskIdInput.value;
  const isEditMode = Boolean(editId);
  btnSubmitEl.disabled = true;
  btnSubmitEl.textContent = isEditMode ? 'Menyimpan...' : 'Menambahkan...';

  try {
    const result = await apiRequest(isEditMode ? `${API_BASE}/${editId}` : API_BASE, {
      method: isEditMode ? 'PUT' : 'POST',
      body: JSON.stringify(payload)
    });
    showToast(result.pesan || 'Tugas berhasil disimpan.');
    resetFormMode();
    await loadTasks();
  } catch (err) {
    showToast(err.message, true);
  } finally {
    btnSubmitEl.disabled = false;
    btnSubmitEl.textContent = taskIdInput.value ? 'Simpan Perubahan' : 'Simpan Tugas';
  }
});

btnCancelEditEl.addEventListener('click', resetFormMode);

// EVENT DELEGATION: satu listener untuk toggle, edit, dan hapus seluruh item.
taskListEl.addEventListener('click', async (e) => {
  const actionEl = e.target.closest('[data-action]');
  if (!actionEl) return;
  const li = actionEl.closest('.task-item');
  if (!li) return;
  const id = Number(li.dataset.id);
  const task = currentTasks.find((item) => Number(item.id) === id);
  if (!task) return;
  const action = actionEl.dataset.action;

  if (action === 'toggle') {
    actionEl.disabled = true;
    try {
      const result = await apiRequest(`${API_BASE}/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_done: actionEl.checked })
      });
      showToast(result.pesan);
      await loadTasks();
    } catch (err) {
      actionEl.checked = !actionEl.checked; // rollback jika API gagal
      showToast(err.message, true);
      actionEl.disabled = false;
    }
  } else if (action === 'edit') {
    taskIdInput.value = task.id;
    titleInput.value = task.title;
    categoryInput.value = task.category;
    priorityInput.value = task.priority;
    dueInput.value = task.due_date || '';
    formHeadingEl.textContent = `Edit Tugas #${task.id}`;
    btnSubmitEl.textContent = 'Simpan Perubahan';
    btnCancelEditEl.classList.remove('hidden');
    titleInput.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (action === 'delete') {
    pendingDeleteId = id;
    deleteModalTextEl.textContent = `Hapus tugas "${task.title}" secara permanen dari database?`;
    deleteModalEl.classList.remove('hidden');
  }
});

const closeDeleteModal = () => {
  pendingDeleteId = null;
  deleteModalEl.classList.add('hidden');
};
btnCancelDeleteEl.addEventListener('click', closeDeleteModal);
deleteModalEl.addEventListener('click', (e) => {
  if (e.target === deleteModalEl) closeDeleteModal();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !deleteModalEl.classList.contains('hidden')) closeDeleteModal();
});

btnConfirmDeleteEl.addEventListener('click', async () => {
  if (!pendingDeleteId) return;
  btnConfirmDeleteEl.disabled = true;
  try {
    const result = await apiRequest(`${API_BASE}/${pendingDeleteId}`, { method: 'DELETE' });
    showToast(result.pesan || 'Tugas berhasil dihapus.');
    if (String(taskIdInput.value) === String(pendingDeleteId)) resetFormMode();
    closeDeleteModal();
    await loadTasks();
  } catch (err) {
    showToast(err.message, true);
  } finally {
    btnConfirmDeleteEl.disabled = false;
  }
});

// Live search dengan debounce 300ms.
searchInputEl.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadTasks, 300);
});

// Filter status.
filterGroupEl.addEventListener('click', (e) => {
  const button = e.target.closest('.filter-btn');
  if (!button) return;
  currentFilter = button.dataset.status;
  filterGroupEl.querySelectorAll('.filter-btn').forEach((item) => item.classList.toggle('active', item === button));
  loadTasks();
});

// Muat data awal.
loadTasks();
