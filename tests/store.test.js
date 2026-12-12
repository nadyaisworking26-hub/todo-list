import test from "node:test";
import assert from "node:assert/strict";
import {
  LEGACY_STORAGE_KEY, STORAGE_KEY, createTask, filterTasks, getArchiveDays,
  getDateKey, getMonths, getStats, loadState, normalizeState, saveState
} from "../src/store.js";

function memoryStorage(initial = {}) {
  const memory = new Map(Object.entries(initial));
  return {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
    memory
  };
}

test("getDateKey uses the local calendar date", () => {
  assert.equal(getDateKey(new Date(2026, 11, 12, 23, 59)), "2026-12-12");
});

test("createTask trims text and keeps Cyrillic and special characters", () => {
  assert.deepEqual(createTask("  Купить хлеб <&> ёж  ", "1"), { id: "1", title: "Купить хлеб <&> ёж", completed: false });
});

test("filterTasks supports filters and duplicate names", () => {
  const tasks = [{ id: "1", title: "A", completed: false }, { id: "2", title: "A", completed: true }];
  assert.equal(filterTasks(tasks, "all").length, 2);
  assert.equal(filterTasks(tasks, "active").length, 1);
  assert.equal(filterTasks(tasks, "completed").length, 1);
});

test("getStats calculates progress", () => {
  assert.deepEqual(getStats([{ completed: true }, { completed: false }, { completed: true }]), { completed: 2, remaining: 1, total: 3, percentage: 67 });
});

test("daily state survives a storage round trip", () => {
  const storage = memoryStorage();
  const state = { days: { "2026-12-12": [{ id: "1", title: "Тест", completed: true }] } };
  assert.equal(saveState(storage, state), null);
  assert.equal(storage.memory.has(STORAGE_KEY), true);
  assert.deepEqual(loadState(storage, "2026-12-12"), { state, error: null, migrated: false });
});

test("legacy task list migrates into the current day", () => {
  const legacy = [{ id: "1", title: "Старая задача", completed: false }];
  const storage = memoryStorage({ [LEGACY_STORAGE_KEY]: JSON.stringify(legacy) });
  const result = loadState(storage, "2026-12-12");
  assert.equal(result.migrated, true);
  assert.deepEqual(result.state.days["2026-12-12"], legacy);
  assert.equal(storage.memory.has(STORAGE_KEY), true);
});

test("archive excludes today, orders newest days first and completed tasks first", () => {
  const state = { days: {
    "2026-12-12": [{ id: "today", title: "Сегодня", completed: false }],
    "2026-12-10": [{ id: "a", title: "Активная", completed: false }],
    "2026-12-11": [{ id: "b", title: "Активная", completed: false }, { id: "c", title: "Готовая", completed: true }]
  } };
  const days = getArchiveDays(state, "2026-12", "2026-12-12");
  assert.deepEqual(days.map((day) => day.date), ["2026-12-11", "2026-12-10"]);
  assert.equal(days[0].tasks[0].completed, true);
  assert.equal(days.some((day) => day.date === "2026-12-12"), false);
});

test("month list is unique and newest first", () => {
  const state = { days: { "2026-11-02": [], "2026-12-01": [], "2025-12-01": [] } };
  assert.deepEqual(getMonths(state, "2026-12-12"), ["2026-12", "2026-11", "2025-12"]);
});

test("invalid saved records are ignored", () => {
  const normalized = normalizeState({ days: {
    bad: [{ id: "x", title: "Нет", completed: false }],
    "2026-12-12": [null, { id: 1, title: "x", completed: false }, { id: "1", title: " ok ", completed: false }]
  } });
  assert.deepEqual(normalized, { days: { "2026-12-12": [{ id: "1", title: "ok", completed: false }] } });
});

test("storage read and write errors are handled", () => {
  const broken = { getItem() { throw Error(); }, setItem() { throw Error(); } };
  assert.deepEqual(loadState(broken, "2026-12-12").state, { days: {} });
  assert.match(loadState(broken, "2026-12-12").error, /восстановить/);
  assert.match(saveState(broken, { days: {} }), /сохранить/);
});
