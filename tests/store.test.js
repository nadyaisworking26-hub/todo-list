import test from "node:test";
import assert from "node:assert/strict";
import { STORAGE_KEY, createTask, filterTasks, getStats, loadTasks, normalizeTasks, saveTasks } from "../src/store.js";

test("createTask trims text and keeps special characters", () => assert.deepEqual(createTask("  Купить хлеб <&> ёж  ", "1"), { id: "1", title: "Купить хлеб <&> ёж", completed: false }));
test("filterTasks supports all filters and duplicate names", () => { const tasks = [{id:"1",title:"A",completed:false},{id:"2",title:"A",completed:true}]; assert.equal(filterTasks(tasks,"all").length,2); assert.equal(filterTasks(tasks,"active").length,1); assert.equal(filterTasks(tasks,"completed").length,1); });
test("getStats calculates progress", () => assert.deepEqual(getStats([{completed:true},{completed:false},{completed:true}]), {completed:2,remaining:1,total:3,percentage:67}));
test("storage round trip", () => { const memory = new Map(); const storage = {getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}; const tasks=[{id:"1",title:"Тест",completed:true}]; assert.equal(saveTasks(storage,tasks),null); assert.equal(memory.has(STORAGE_KEY),true); assert.deepEqual(loadTasks(storage),{tasks,error:null}); });
test("storage read and write errors are handled", () => { const broken={getItem(){throw Error()},setItem(){throw Error()}}; assert.equal(loadTasks(broken).tasks.length,0); assert.match(loadTasks(broken).error,/восстановить/); assert.match(saveTasks(broken,[]),/сохранить/); });
test("invalid persisted records are ignored", () => assert.deepEqual(normalizeTasks([null,{id:1,title:"x",completed:false},{id:"1",title:"ok",completed:false}]),[{id:"1",title:"ok",completed:false}]));
