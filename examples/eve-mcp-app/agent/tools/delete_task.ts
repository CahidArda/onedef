import { defineTool } from "eve/tools";
import { z } from "zod";
import { api } from "../lib/app-api.js";

export default defineTool({
  description: "Delete a task from the board. Get the id from list_tasks.",
  inputSchema: z.object({ id: z.string() }),
  async execute({ id }) {
    await api("DELETE", `/api/tasks/${encodeURIComponent(id)}`);
    return { deleted: id };
  },
});
