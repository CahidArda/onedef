import { defineAgent } from "eve";
import { mockModel } from "eve/evals";
import { scriptedTurn } from "./lib/scripted.js";

// EVE_SCRIPTED_MODEL=1 swaps the model for a scripted stand-in, so the example
// runs without model credentials.
export default defineAgent({
  model:
    process.env.EVE_SCRIPTED_MODEL === "1"
      ? mockModel({ modelId: "scripted-tasks", provider: "fixtures", respond: scriptedTurn })
      : "openai/gpt-6-luna-fast",
  reasoning: "high",
});
