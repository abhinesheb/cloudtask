const STORAGE_KEY = 'cloudtask-tasks';

let tasks = loadTasks();
let activeFilter = 'all';
let categoryFilter = null;
let dateFilter = null;
let priorityFilter = 'all';
let searchQuery = '';

const elements = {
  form: document.getElementById('taskForm'),
  input: document.getElementById('taskInput'),
  category: document.getElementById('categorySelect'),
  priority: document.getElementById('prioritySelect'),
  dueDate: document.getElementById('dueDateInput'),
  taskList: document.getElementById('taskList'),
  toast: document.getElementById('toast')
};

function loadTasks() {
  try {
    const storedTasks = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(storedTasks) ? storedTasks : [];
  } catch (error) {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function formatDate(dateValue) {
  if (!dateValue) return 'No due date';
  const date = new Date(`${dateValue}T00:00:00`);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function getTodayValue() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${today.getFullYear()}-${month}-${day}`;
}

function filteredTasks() {
  let visibleTasks = tasks;
  if (activeFilter === 'pending') visibleTasks = visibleTasks.filter(task => !task.completed);
  if (activeFilter === 'completed') visibleTasks = visibleTasks.filter(task => task.completed);
  if (categoryFilter) visibleTasks = visibleTasks.filter(task => task.category === categoryFilter);
  if (dateFilter === 'today') visibleTasks = visibleTasks.filter(task => task.dueDate === getTodayValue());
  if (dateFilter === 'upcoming') visibleTasks = visibleTasks.filter(task => task.dueDate && task.dueDate > getTodayValue());
  if (priorityFilter !== 'all') visibleTasks = visibleTasks.filter(task => task.priority === priorityFilter);
  if (searchQuery) visibleTasks = visibleTasks.filter(task => task.title.toLowerCase().includes(searchQuery));
  return visibleTasks;
}

function renderTasks() {
  const visibleTasks = filteredTasks();
  elements.taskList.innerHTML = '';

  if (visibleTasks.length === 0) {
    const emptyMessage = categoryFilter ? `${categoryFilter} is clear for now.` : activeFilter === 'completed' ? 'Completed tasks will appear here.' : activeFilter === 'pending' ? 'You are all caught up.' : 'Start with one small, meaningful task.';
    elements.taskList.innerHTML = `<div class="empty-state"><div class="empty-icon">&#10003;</div><h3>${emptyMessage}</h3><p>Add a task above to make progress visible.</p></div>`;
    return;
  }

  visibleTasks.forEach((task, index) => {
    const row = document.createElement('article');
    row.className = `task-row${task.completed ? ' completed' : ''}`;
    row.style.animationDelay = `${index * 35}ms`;
    row.innerHTML = `<button class="check-button" type="button" data-action="toggle" data-id="${task.id}" aria-label="${task.completed ? 'Mark task incomplete' : 'Mark task complete'}">${task.completed ? '&#10003;' : ''}</button><div><div class="task-title">${escapeHtml(task.title)}</div><div class="task-meta">Due ${formatDate(task.dueDate)}</div></div><span class="task-category ${task.category.toLowerCase()}">${task.category}</span><span class="task-priority ${task.priority.toLowerCase()}">${task.priority}</span><button class="delete-button" type="button" data-action="delete" data-id="${task.id}" aria-label="Delete ${escapeHtml(task.title)}" title="Delete task">&times;</button>`;
    elements.taskList.appendChild(row);
  });
}

function renderStats() {
  const completed = tasks.filter(task => task.completed).length;
  const pending = tasks.length - completed;
  const completionRate = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
  document.getElementById('totalCount').textContent = tasks.length;
  document.getElementById('completedCount').textContent = completed;
  document.getElementById('pendingCount').textContent = pending;
  document.getElementById('totalDetail').textContent = tasks.length ? `${pending} still in motion` : 'Ready when you are';
  document.getElementById('completedDetail').textContent = `${completionRate}% of all tasks`;
  document.getElementById('pendingDetail').textContent = pending ? 'Keep the momentum going' : 'Nothing waiting';
  document.getElementById('allFilterCount').textContent = tasks.length;
  document.getElementById('pendingFilterCount').textContent = pending;
  document.getElementById('completedFilterCount').textContent = completed;
  ['Work', 'Personal', 'Study'].forEach(category => {
    document.getElementById(`${category.toLowerCase()}Count`).textContent = tasks.filter(task => task.category === category && !task.completed).length;
  });
}

function updateView() {
  document.querySelectorAll('.filter-tab').forEach(tab => tab.classList.toggle('active', tab.dataset.filter === activeFilter));
  document.getElementById('listTitle').textContent = categoryFilter || dateFilter && `${dateFilter[0].toUpperCase()}${dateFilter.slice(1)} tasks` || (activeFilter === 'all' ? 'All tasks' : `${activeFilter[0].toUpperCase()}${activeFilter.slice(1)} tasks`);
  renderStats();
  renderTasks();
}

function escapeHtml(value) {
  const temporaryElement = document.createElement('div');
  temporaryElement.textContent = value;
  return temporaryElement.innerHTML;
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('show');
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => elements.toast.classList.remove('show'), 2200);
}

elements.form.addEventListener('submit', event => {
  event.preventDefault();
  const title = elements.input.value.trim();
  if (!title) return;
  tasks.unshift({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), title, category: elements.category.value, priority: elements.priority.value, dueDate: elements.dueDate.value, completed: false });
  saveTasks();
  elements.form.reset();
  updateView();
  showToast('Task added to your list');
  elements.input.focus();
});

elements.taskList.addEventListener('click', event => {
  const actionButton = event.target.closest('[data-action]');
  if (!actionButton) return;
  const taskId = actionButton.dataset.id;
  if (actionButton.dataset.action === 'toggle') {
    const task = tasks.find(item => item.id === taskId);
    if (task) { task.completed = !task.completed; showToast(task.completed ? 'Task completed' : 'Task moved back to pending'); }
  } else {
    tasks = tasks.filter(task => task.id !== taskId);
    showToast('Task deleted');
  }
  saveTasks();
  updateView();
});

document.querySelectorAll('.filter-tab').forEach(tab => tab.addEventListener('click', () => { activeFilter = tab.dataset.filter; categoryFilter = null; dateFilter = null; updateView(); }));
document.querySelectorAll('[data-category-filter]').forEach(button => button.addEventListener('click', () => { categoryFilter = button.dataset.categoryFilter; activeFilter = 'all'; dateFilter = null; updateView(); }));
document.getElementById('todayFilter').addEventListener('click', () => { categoryFilter = null; activeFilter = 'all'; dateFilter = 'today'; updateView(); });
document.getElementById('upcomingFilter').addEventListener('click', () => { categoryFilter = null; activeFilter = 'all'; dateFilter = 'upcoming'; updateView(); showToast('Showing your upcoming work'); });
document.getElementById('clearCompleted').addEventListener('click', () => { const completedCount = tasks.filter(task => task.completed).length; if (!completedCount) return; tasks = tasks.filter(task => !task.completed); saveTasks(); updateView(); showToast(`${completedCount} completed task${completedCount === 1 ? '' : 's'} cleared`); });
document.getElementById('searchInput').addEventListener('input', event => { searchQuery = event.target.value.trim().toLowerCase(); renderTasks(); });
document.getElementById('priorityFilter').addEventListener('change', event => { priorityFilter = event.target.value; renderTasks(); });

const themeToggle = document.getElementById('themeToggle');
const savedTheme = localStorage.getItem('cloudtask-theme');
if (savedTheme === 'dark') document.body.classList.add('dark-mode');
const initialDarkMode = document.body.classList.contains('dark-mode');
themeToggle.setAttribute('aria-label', initialDarkMode ? 'Switch to light mode' : 'Switch to dark mode');
themeToggle.setAttribute('title', initialDarkMode ? 'Switch to light mode' : 'Switch to dark mode');
themeToggle.addEventListener('click', () => {
  const isDark = document.body.classList.toggle('dark-mode');
  localStorage.setItem('cloudtask-theme', isDark ? 'dark' : 'light');
  themeToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  themeToggle.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  themeToggle.querySelector('.theme-icon').textContent = isDark ? '\u2600' : '\u263e';
});
themeToggle.querySelector('.theme-icon').textContent = document.body.classList.contains('dark-mode') ? '\u2600' : '\u263e';

document.getElementById('currentDate').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
document.getElementById('greeting').textContent = `${new Date().getHours() < 12 ? 'GOOD MORNING' : new Date().getHours() < 18 ? 'GOOD AFTERNOON' : 'GOOD EVENING'}`;
updateView();
