import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export interface Task {
  id: string;
  title: string;
  done: boolean;
  createdAt: string;
}

// A JSON file is enough for a local example. Swap it for a database before you
// deploy: a serverless filesystem is read-only.
const file = path.join(process.env.TASKS_DIR ?? path.join(process.cwd(), ".data"), "tasks.json");

async function load(): Promise<Task[]> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as Task[];
  } catch {
    return [];
  }
}

async function save(tasks: Task[]) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(tasks, null, 2));
}

export async function listTasks(): Promise<Task[]> {
  return load();
}

export async function addTask(title: string): Promise<Task> {
  const tasks = await load();
  const task: Task = { id: randomUUID().slice(0, 8), title, done: false, createdAt: new Date().toISOString() };
  await save([...tasks, task]);
  return task;
}

export async function updateTask(id: string, patch: Partial<Pick<Task, "title" | "done">>) {
  const tasks = await load();
  const task = tasks.find((t) => t.id === id);
  if (!task) return undefined;
  Object.assign(task, patch);
  await save(tasks);
  return task;
}

export async function deleteTask(id: string): Promise<boolean> {
  const tasks = await load();
  const rest = tasks.filter((t) => t.id !== id);
  if (rest.length === tasks.length) return false;
  await save(rest);
  return true;
}
