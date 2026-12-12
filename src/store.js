export const STORAGE_KEY = "nadya-todo-list.tasks.v1";

export function normalizeTasks(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((task) => task && typeof task.id === "string" && typeof task.title === "string" && typeof task.completed === "boolean");
}

export function loadTasks(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    return { tasks: raw ? normalizeTasks(JSON.parse(raw)) : [], error: null };
  } catch {
    return { tasks: [], error: "Не удалось восстановить сохранённые задачи. Можно продолжить работу, но проверьте настройки браузера." };
  }
}

export function saveTasks(storage, tasks) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(tasks));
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
