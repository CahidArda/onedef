import { defineTool } from "eve/tools";
import { z } from "zod";
import { api, type Task } from "../lib/app-api.js";

export default defineTool({
  description: "List every task on the board, open and done, with its id.",
  inputSchema: z.object({}),
  async execute() {
    return { tasks: await api<Task[]>("GET", "/api/tasks") };
  },
});
