import { defineTool } from "eve/tools";
import { z } from "zod";
import { api, type Task } from "../lib/app-api.js";

export default defineTool({
  description: "Add a task to the board.",
  inputSchema: z.object({ title: z.string().min(1).describe("What needs doing, in a few words.") }),
  async execute({ title }) {
    return api<Task>("POST", "/api/tasks", { title });
  },
});
