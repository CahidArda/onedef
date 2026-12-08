import { defineTool } from "eve/tools";
import { z } from "zod";
import { api, type Task } from "../lib/app-api.js";

export default defineTool({
  description: "Mark a task done, or open again with done: false. Get the id from list_tasks.",
  inputSchema: z.object({ id: z.string(), done: z.boolean().default(true) }),
  async execute({ id, done }) {
    return api<Task>("PATCH", `/api/tasks/${encodeURIComponent(id)}`, { done });
  },
});
