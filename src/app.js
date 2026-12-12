import { createTask, filterTasks, getArchiveDays, getDateKey, getMonths, getStats, loadState, saveState } from "./store.js?v=2.0.0";

const elements = {
  currentDate: document.querySelector("#current-date"),
  viewTabs: [...document.querySelectorAll(".view-tab")],
  todayView: document.querySelector("#today-view"),
  archiveView: document.querySelector("#archive-view"),
  form: document.querySelector("#task-form"),
  input: document.querySelector("#task-input"),
  error: document.querySelector("#input-error"),
  list: document.querySelector("#task-list"),
  empty: document.querySelector("#empty-state"),
  emptyTitle: document.querySelector("#empty-title"),
  emptyText: document.querySelector("#empty-text"),
  filters: [...document.querySelectorAll(".filter")],
  remaining: document.querySelector("#remaining-count"),
  progressValue: document.querySelector("#progress-value"),
  progressBar: document.querySelector("#progress-bar"),
  progressTrack: document.querySelector(".progress-track"),
  progressDetail: document.querySelector("#progress-detail"),
  storageMessage: document.querySelector("#storage-message"),
  monthSelect: document.querySelector("#month-select"),
  archiveList: document.querySelector("#archive-list"),
  archiveEmpty: document.querySelector("#archive-empty")
};

let todayKey = getDateKey();
const loaded = loadState(localStorage, todayKey);
let state = loaded.state;
let currentFilter = "all";
let currentView = "today";
let animatedTaskId = null;
showStorageMessage(loaded.error);

const longDateFormatter = new Intl.DateTimeFormat("ru-RU", { weekday: "long", day: "numeric", month: "long" });
const dayFormatter = new Intl.DateTimeFormat("ru-RU", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const monthFormatter = new Intl.DateTimeFormat("ru-RU", { month: "long", year: "numeric" });

function dateFromKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function capitalize(text) { return text.charAt(0).toUpperCase() + text.slice(1); }
function todayTasks() { return state.days[todayKey] ?? []; }
function pluralize(count, one, few, many) {
  const mod10 = count % 10, mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} ${one}`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} ${few}`;
  return `${count} ${many}`;
}
function showStorageMessage(message) {
  elements.storageMessage.hidden = !message;
  elements.storageMessage.textContent = message || "";
}
function persist() { showStorageMessage(saveState(localStorage, state)); }

function taskNode(task) {
  const item = document.createElement("li");
  item.className = `task-item${task.completed ? " is-completed" : ""}${animatedTaskId === task.id ? " just-completed" : ""}`;
  item.dataset.id = task.id;

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "toggle-task";
  toggle.setAttribute("aria-label", task.completed ? `Вернуть задачу «${task.title}» в активные` : `Отметить задачу «${task.title}» выполненной`);
  toggle.setAttribute("aria-pressed", String(task.completed));
  toggle.innerHTML = '<span class="check-rays" aria-hidden="true"></span><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8 3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const title = document.createElement("span");
  title.className = "task-title";
  title.textContent = task.title;

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "delete-task";
  remove.setAttribute("aria-label", `Удалить задачу «${task.title}»`);
  remove.innerHTML = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 6h12M8 3.75h4M6.25 6l.5 10h6.5l.5-10M8.25 9v4M11.75 9v4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  item.append(toggle, title, remove);
  return item;
}

function renderToday() {
  const tasks = todayTasks();
  const visible = filterTasks(tasks, currentFilter);
  elements.currentDate.textContent = capitalize(longDateFormatter.format(dateFromKey(todayKey)));
  elements.list.replaceChildren(...visible.map(taskNode));
  const stats = getStats(tasks);
  elements.remaining.textContent = `${pluralize(stats.remaining, "задача", "задачи", "задач")} осталось`;
  elements.progressValue.textContent = `${stats.percentage}%`;
  elements.progressBar.style.width = `${stats.percentage}%`;
  elements.progressTrack.setAttribute("aria-valuenow", String(stats.percentage));
  elements.progressDetail.textContent = `Выполнено ${stats.completed} из ${stats.total}`;
  elements.empty.hidden = visible.length > 0;
  elements.list.hidden = visible.length === 0;
  if (!visible.length && tasks.length) {
    elements.emptyTitle.textContent = currentFilter === "active" ? "Активных задач нет" : "Выполненных задач нет";
    elements.emptyText.textContent = currentFilter === "active" ? "Всё готово — можно выдохнуть." : "Здесь появятся отмеченные задачи.";
  } else {
    elements.emptyTitle.textContent = "Задач пока нет";
    elements.emptyText.textContent = "Добавьте первую задачу — она сохранится в этом браузере.";
  }
}

function archiveTaskNode(task) {
  const item = document.createElement("li");
  item.className = `archive-task${task.completed ? " is-completed" : ""}`;
  const status = document.createElement("span");
  status.className = "archive-status";
  status.setAttribute("aria-hidden", "true");
  status.textContent = task.completed ? "✓" : "";
  const title = document.createElement("span");
  title.textContent = task.title;
  item.append(status, title);
  return item;
}

function renderArchive() {
  const months = getMonths(state, todayKey);
  const previous = elements.monthSelect.value;
  elements.monthSelect.replaceChildren(...months.map((month) => {
    const option = document.createElement("option");
    option.value = month;
    option.textContent = capitalize(monthFormatter.format(dateFromKey(`${month}-01`)));
    return option;
  }));
  elements.monthSelect.value = months.includes(previous) ? previous : months[0];
  const days = getArchiveDays(state, elements.monthSelect.value, todayKey);
  const nodes = days.map((day) => {
    const details = document.createElement("details");
    details.className = "archive-day";
    const summary = document.createElement("summary");
    const info = document.createElement("span");
    info.className = "archive-day-info";
    const date = document.createElement("strong");
    date.textContent = capitalize(dayFormatter.format(dateFromKey(day.date)));
    const count = document.createElement("span");
    count.textContent = `${pluralize(day.stats.total, "задача", "задачи", "задач")} · выполнено ${day.stats.completed}`;
    info.append(date, count);
    const chevron = document.createElement("span");
    chevron.className = "archive-chevron";
    chevron.setAttribute("aria-hidden", "true");
    chevron.innerHTML = '<svg width="20" height="20" viewBox="0 0 20 20"><path d="m5.5 7.5 4.5 4.5 4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    summary.append(info, chevron);
    const list = document.createElement("ul");
    list.className = "archive-tasks";
    list.append(...day.tasks.map(archiveTaskNode));
    details.append(summary, list);
    return details;
  });
  elements.archiveList.replaceChildren(...nodes);
  elements.archiveEmpty.hidden = days.length > 0;
}

function switchView(view) {
  currentView = view;
  elements.todayView.hidden = view !== "today";
  elements.archiveView.hidden = view !== "archive";
  elements.viewTabs.forEach((tab) => {
    const active = tab.dataset.view === view;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  if (view === "archive") renderArchive();
  else elements.input.focus();
}

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = elements.input.value.trim();
  if (!title) {
    elements.input.setAttribute("aria-invalid", "true");
    elements.error.textContent = "Введите название задачи.";
    elements.input.focus();
    return;
  }
  state.days[todayKey] ??= [];
  state.days[todayKey].push(createTask(title));
  persist();
  renderToday();
  elements.form.reset();
  elements.input.removeAttribute("aria-invalid");
  elements.error.textContent = "";
  elements.input.focus();
});

elements.input.addEventListener("input", () => {
  if (elements.input.value.trim()) {
    elements.input.removeAttribute("aria-invalid");
    elements.error.textContent = "";
  }
});

elements.list.addEventListener("click", (event) => {
  const item = event.target.closest(".task-item");
  if (!item) return;
  const tasks = todayTasks();
  const index = tasks.findIndex((task) => task.id === item.dataset.id);
  if (index < 0) return;
  if (event.target.closest(".toggle-task")) {
    tasks[index].completed = !tasks[index].completed;
    if (tasks[index].completed) {
      const completedId = tasks[index].id;
      animatedTaskId = completedId;
      window.setTimeout(() => {
        if (animatedTaskId === completedId) {
          animatedTaskId = null;
          renderToday();
        }
      }, 420);
    } else animatedTaskId = null;
  } else if (event.target.closest(".delete-task")) {
    tasks.splice(index, 1);
  } else return;
  persist();
  renderToday();
});

elements.filters.forEach((button) => button.addEventListener("click", () => {
  currentFilter = button.dataset.filter;
  elements.filters.forEach((filter) => {
    const active = filter === button;
    filter.classList.toggle("is-active", active);
    filter.setAttribute("aria-pressed", String(active));
  });
  renderToday();
}));
elements.viewTabs.forEach((tab) => tab.addEventListener("click", () => switchView(tab.dataset.view)));
elements.monthSelect.addEventListener("change", renderArchive);

window.setInterval(() => {
  const newTodayKey = getDateKey();
  if (newTodayKey !== todayKey) {
    todayKey = newTodayKey;
    renderToday();
    if (currentView === "archive") renderArchive();
  }
}, 60_000);

renderToday();
