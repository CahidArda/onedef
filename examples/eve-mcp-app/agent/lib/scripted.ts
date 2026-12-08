/**
 * A scripted stand-in for the model (eve's mockModel), used when
 * EVE_SCRIPTED_MODEL=1: it understands "add …", "done …", "delete …" and
 * "list", and calls the same tools a real model would. It lets you try the
 * example, and test it, without model credentials.
 */
import type { MockModelRequest, MockModelResponse } from "eve/evals";

type Task = { id: string; title: string; done: boolean };

const call = (name: string, input: unknown): MockModelResponse => ({ toolCalls: [{ name, input }] });

function tasksIn(output: unknown): Task[] | undefined {
  const value = typeof output === "string" ? safeParse(output) : output;
  if (value && typeof value === "object" && "tasks" in value) return (value as { tasks: Task[] }).tasks;
  return undefined;
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export function scriptedTurn({ lastUserMessage, toolResults }: MockModelRequest): MockModelResponse | string {
  const message = (lastUserMessage ?? "").trim();
  const [, verb = "", rest = ""] = /^(\w+)\s*(.*)$/.exec(message) ?? [];
  const last = toolResults.at(-1);

  if (/^add$/i.test(verb)) {
    if (!last) return call("add_task", { title: rest });
    return `Added "${rest}".`;
  }
  if (/^(done|complete|delete|remove)$/i.test(verb)) {
    // find the task by title first, then act on its id
    if (!last) return call("list_tasks", {});
    if (last.name === "list_tasks") {
      const task = tasksIn(last.output)?.find((t) => t.title.toLowerCase().includes(rest.toLowerCase()));
      if (!task) return `I couldn't find a task matching "${rest}".`;
      return /^(delete|remove)$/i.test(verb) ? call("delete_task", { id: task.id }) : call("complete_task", { id: task.id });
    }
    return /^(delete|remove)$/i.test(verb) ? `Deleted "${rest}".` : `Marked "${rest}" done.`;
  }
  if (/^list$/i.test(verb)) {
    if (!last) return call("list_tasks", {});
    const tasks = tasksIn(last.output) ?? [];
    return tasks.length ? tasks.map((t) => `- [${t.done ? "x" : " "}] ${t.title}`).join("\n") : "The board is empty.";
  }
  return 'I\'m the scripted stand-in model. Try "add buy milk", "done milk", "delete milk" or "list".';
}
