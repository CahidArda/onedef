"use client";

import { useState } from "react";
import { AgentChat } from "./agent-chat";
import { TasksBoard } from "./tasks-board";

/** The board, with the agent in a sidebar. */
export function Dashboard() {
  const [chat, setChat] = useState(0);
  return (
    <div className="flex h-dvh">
      <main className="min-w-0 flex-1 overflow-y-auto">
        <TasksBoard />
      </main>
      <aside className="hidden w-[400px] shrink-0 border-l md:block">
        <AgentChat embedded key={chat} onNewChat={() => setChat((n) => n + 1)} />
      </aside>
    </div>
  );
}
