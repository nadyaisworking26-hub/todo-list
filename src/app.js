import { createTask, filterTasks, getStats, loadTasks, saveTasks } from "./store.js";

const elements = {
  form: document.querySelector("#task-form"), input: document.querySelector("#task-input"), error: document.querySelector("#input-error"),
  list: document.querySelector("#task-list"), empty: document.querySelector("#empty-state"), emptyTitle: document.querySelector("#empty-title"), emptyText: document.querySelector("#empty-text"),
  filters: [...document.querySelectorAll(".filter")], remaining: document.querySelector("#remaining-count"), progressValue: document.querySelector("#progress-value"),
  progressBar: document.querySelector("#progress-bar"), progressTrack: document.querySelector(".progress-track"), progressDetail: document.querySelector("#progress-detail"), storageMessage: document.querySelector("#storage-message")
};

const loaded = loadTasks(localStorage);
let tasks = loaded.tasks;
let currentFilter = "all";
showStorageMessage(loaded.error);

function pluralizeTasks(count) {
  const mod10 = count % 10, mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} задача осталась`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} задачи осталось`;
  return `${count} задач осталось`;
}

function showStorageMessage(message) {
  elements.storageMessage.hidden = !message;
  elements.storageMessage.textContent = message || "";
}

function persist() { showStorageMessage(saveTasks(localStorage, tasks)); }

function taskNode(task) {
  const item = document.createElement("li");
  item.className = `task-item${task.completed ? " is-completed" : ""}`;
  item.dataset.id = task.id;

  const toggle = document.createElement("button");
  toggle.type = "button"; toggle.className = "toggle-task";
  toggle.setAttribute("aria-label", task.completed ? `Вернуть задачу «${task.title}» в активные` : `Отметить задачу «${task.title}» выполненной`);
  toggle.innerHTML = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="m3 7 2.5 2.5L11 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const title = document.createElement("span");
  title.className = "task-title"; title.textContent = task.title;

  const remove = document.createElement("button");
  remove.type = "button"; remove.className = "delete-task";
  remove.setAttribute("aria-label", `Удалить задачу «${task.title}»`);
  remove.innerHTML = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3.5 5.5h11M7 3.5h4M5.5 5.5l.5 9h6l.5-9M7.5 8v4M10.5 8v4" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  item.append(toggle, title, remove);
  return item;
}

function render() {
  const visible = filterTasks(tasks, currentFilter);
  elements.list.replaceChildren(...visible.map(taskNode));
  const stats = getStats(tasks);
  elements.remaining.textContent = pluralizeTasks(stats.remaining);
  elements.progressValue.textContent = `${stats.percentage}%`;
  elements.progressBar.style.width = `${stats.percentage}%`;
  elements.progressTrack.setAttribute("aria-valuenow", String(stats.percentage));
  elements.progressDetail.textContent = `Выполнено ${stats.completed} из ${stats.total}`;
  elements.empty.hidden = visible.length > 0;
  elements.list.hidden = visible.length === 0;
  if (!visible.length && tasks.length) {
    elements.emptyTitle.textContent = currentFilter === "active" ? "Активных задач нет" : "Выполненных задач нет";
    elements.emptyText.textContent = currentFilter === "active" ? "Все задачи выполнены — отличный результат." : "Здесь появятся отмеченные задачи.";
  } else {
    elements.emptyTitle.textContent = "Задач пока нет";
    elements.emptyText.textContent = "Добавьте первую задачу — она сохранится в этом браузере.";
  }
}

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = elements.input.value.trim();
  if (!title) {
    elements.input.setAttribute("aria-invalid", "true");
    elements.error.textContent = "Введите название задачи.";
    elements.input.focus(); return;
  }
  tasks.push(createTask(title)); persist(); render();
  elements.form.reset(); elements.input.removeAttribute("aria-invalid"); elements.error.textContent = ""; elements.input.focus();
});

elements.input.addEventListener("input", () => { if (elements.input.value.trim()) { elements.input.removeAttribute("aria-invalid"); elements.error.textContent = ""; } });
elements.list.addEventListener("click", (event) => {
  const item = event.target.closest(".task-item"); if (!item) return;
  const index = tasks.findIndex((task) => task.id === item.dataset.id); if (index < 0) return;
  if (event.target.closest(".toggle-task")) tasks[index].completed = !tasks[index].completed;
  else if (event.target.closest(".delete-task")) tasks.splice(index, 1);
  else return;
  persist(); render();
});
elements.filters.forEach((button) => button.addEventListener("click", () => {
  currentFilter = button.dataset.filter;
  elements.filters.forEach((filter) => { const active = filter === button; filter.classList.toggle("is-active", active); filter.setAttribute("aria-pressed", String(active)); });
  render();
}));

render();
