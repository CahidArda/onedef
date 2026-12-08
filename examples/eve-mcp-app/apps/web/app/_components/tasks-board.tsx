"use client";

import { CheckIcon, Trash2Icon } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface Task {
  id: string;
  title: string;
  done: boolean;
  createdAt: string;
}

async function call(method: string, path: string, body?: unknown) {
  const response = await fetch(path, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status}`);
  return response.status === 204 ? undefined : response.json();
}

/** The board. Plain fetch against /api/tasks, the same endpoints the agent's tools call. */
export function TasksBoard() {
  const [tasks, setTasks] = useState<Task[]>();
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string>();

  const refresh = useCallback(async () => {
    try {
      setTasks((await call("GET", "/api/tasks")) as Task[]);
      setError(undefined);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  }, []);

  // The agent changes the board too, so look again every few seconds.
  useEffect(() => {
    void refresh();
    const timer = setInterval(() => void refresh(), 2000);
    return () => clearInterval(timer);
  }, [refresh]);

  const act = (method: string, path: string, body?: unknown) =>
    call(method, path, body).then(refresh, (cause: unknown) => setError(String(cause)));

  const add = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!title.trim()) return;
    await act("POST", "/api/tasks", { title });
    setTitle("");
  };

  const open = tasks?.filter((t) => !t.done) ?? [];
  const done = tasks?.filter((t) => t.done) ?? [];

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-6">
      <header className="flex items-baseline justify-between">
        <h1 className="font-semibold text-2xl tracking-tight">Tasks</h1>
        <span className="text-muted-foreground text-sm">
          {tasks ? `${open.length} open · ${done.length} done` : "Loading…"}
        </span>
      </header>

      <form className="flex gap-2" onSubmit={add}>
        {/* Click and Enter, not only submit: a sandboxed MCP App iframe may not allow form submission. */}
        <Input
          aria-label="New task"
          onChange={(event) => setTitle(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") void add(event);
          }}
          placeholder="Add a task…"
          value={title}
        />
        <Button onClick={() => void add()} type="button">
          Add
        </Button>
      </form>

      {error ? <p className="text-destructive text-sm">{error}</p> : null}

      <ul className="flex flex-col divide-y rounded-lg border">
        {[...open, ...done].map((task) => (
          <li className="flex items-center gap-3 px-3 py-2" key={task.id}>
            <button
              aria-label={task.done ? `Reopen ${task.title}` : `Complete ${task.title}`}
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded border",
                task.done && "border-primary bg-primary text-primary-foreground",
              )}
              onClick={() => act("PATCH", `/api/tasks/${task.id}`, { done: !task.done })}
              type="button"
            >
              {task.done ? <CheckIcon className="size-3.5" /> : null}
            </button>
            <span className={cn("flex-1 text-sm", task.done && "text-muted-foreground line-through")}>
              {task.title}
            </span>
            <Button
              aria-label={`Delete ${task.title}`}
              onClick={() => act("DELETE", `/api/tasks/${task.id}`)}
              size="icon"
              variant="ghost"
            >
              <Trash2Icon className="size-4" />
            </Button>
          </li>
        ))}
        {tasks && tasks.length === 0 ? (
          <li className="px-3 py-6 text-center text-muted-foreground text-sm">
            Nothing yet. Add a task, or ask the agent.
          </li>
        ) : null}
      </ul>
    </section>
  );
}
