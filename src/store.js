export const STORAGE_KEY = "nadya-todo-list.tasks.v2";
export const LEGACY_STORAGE_KEY = "nadya-todo-list.tasks.v1";

export function getDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function normalizeTasks(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((task) => task && typeof task.id === "string" && typeof task.title === "string" && task.title.trim() && typeof task.completed === "boolean")
    .map((task) => ({ id: task.id, title: task.title.trim(), completed: task.completed }));
}

export function normalizeState(value) {
  const days = {};
  if (!value || typeof value !== "object" || Array.isArray(value) || !value.days || typeof value.days !== "object") return { days };
  for (const [date, tasks] of Object.entries(value.days)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) days[date] = normalizeTasks(tasks);
  }
  return { days };
}

export function loadState(storage, todayKey = getDateKey()) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw) return { state: normalizeState(JSON.parse(raw)), error: null, migrated: false };
    const legacyRaw = storage.getItem(LEGACY_STORAGE_KEY);
    if (!legacyRaw) return { state: { days: {} }, error: null, migrated: false };
    const state = { days: { [todayKey]: normalizeTasks(JSON.parse(legacyRaw)) } };
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { state, error: null, migrated: true };
  } catch {
    return { state: { days: {} }, error: "Не удалось восстановить сохранённые задачи. Можно продолжить работу, но проверьте настройки браузера.", migrated: false };
  }
}

export function saveState(storage, state) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(normalizeState(state)));
    return null;
  } catch {
    return "Не удалось сохранить изменения. Они могут исчезнуть после перезагрузки страницы.";
  }
}

export function createTask(title, id = crypto.randomUUID()) {
  return { id, title: title.trim(), completed: false };
}

export function filterTasks(tasks, filter) {
  if (filter === "active") return tasks.filter((task) => !task.completed);
  if (filter === "completed") return tasks.filter((task) => task.completed);
  return tasks;
}

export function getStats(tasks) {
  const completed = tasks.filter((task) => task.completed).length;
  const remaining = tasks.length - completed;
  const percentage = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
  return { completed, remaining, total: tasks.length, percentage };
}

export function getMonths(state, todayKey = getDateKey()) {
  const months = new Set([todayKey.slice(0, 7)]);
  Object.keys(state.days).forEach((date) => months.add(date.slice(0, 7)));
  return [...months].sort((a, b) => b.localeCompare(a));
}

export function getArchiveDays(state, month, todayKey = getDateKey()) {
  return Object.entries(state.days)
    .filter(([date]) => date !== todayKey && date.startsWith(`${month}-`))
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, tasks]) => ({
      date,
      tasks: [...tasks].sort((a, b) => Number(b.completed) - Number(a.completed)),
      stats: getStats(tasks)
    }));
}
