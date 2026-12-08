import { localDev } from "eve/channels/auth";
import { mcpChannel } from "eve/channels/mcp";

// The agent as an MCP server at /eve/v1/mcp: the agent_* tools to hand it work,
// and (tools: true) its own tools, so an MCP client can change the board directly.
export default mcpChannel({
  auth: localDev(), // open under `eve dev`, rejects everything in production; replace before you deploy
  tools: true,
});
