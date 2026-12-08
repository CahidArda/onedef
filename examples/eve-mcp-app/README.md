# eve + Next.js, served as an MCP App

A Next.js task board with an [eve](https://eve.dev) agent in a sidebar. The
agent's tools call the same `/api/tasks` endpoints as the board. The same board
also opens **inside Claude or ChatGPT as an MCP App**, where it keeps calling
`/api/tasks` through MCP tool calls. Its code is unchanged.

```
web:        board ──fetch──▶ /api/tasks ◀──fetch── agent tools ◀── eve agent (sidebar chat)
MCP client: board ──fetch──▶ fetch shim ──app_fetch tool──▶ /mcp ──▶ /api/tasks
            model ──list_tasks / add_task / agent_start ──▶ /mcp ──▶ eve's MCP channel
```

## Run it

```bash
pnpm install
EVE_SCRIPTED_MODEL=1 APP_URL=http://localhost:3000 pnpm dev:web
```

- `http://localhost:3000`: the board, with the agent beside it.
- `http://localhost:3000/mcp`: the MCP endpoint. Listing the tasks (`list_tasks`) opens the board.

`EVE_SCRIPTED_MODEL=1` replaces the model with a scripted stand-in (`agent/lib/scripted.ts`).
It understands "add …", "done …", "delete …" and "list". Leave it out to use the
real model, which needs AI Gateway credentials (`eve link`). `APP_URL` tells the
agent's tools where the app's API is.

## How it was built

Each step is its own commit:

1. `eve init`: an empty agent.
2. `eve add channel/web` (Next.js hosting): a chat app in `apps/web`.
3. The board (`/api/tasks` and `tasks-board.tsx`), agent tools in
   `agent/tools/` that call that API, and the chat moved into a sidebar.
4. `agent/channels/mcp.ts`: eve's MCP channel with `tools: true`, which serves
   the agent (`agent_*`) and its tools at `/eve/v1/mcp`.
5. **The MCP App.** This is all the app had to add:
   - `apps/web/mcp-app/`: the board bundled into one HTML file with Vite.
     `fetch-shim.ts` turns `fetch("/api/…")` into calls to an app-only
     `app_fetch` tool.
   - `apps/web/app/mcp/route.ts`: the endpoint clients connect to. It passes
     everything to eve's channel and adds three things: the UI resource,
     `_meta.ui` on `list_tasks`, and `app_fetch`. `app_fetch` makes the request
     against `/api` with the caller's `Authorization` header.
   - The Add button works without form submission, which a sandboxed iframe may block.

## What this does not cover yet

- **Auth.** The channels use `localDev()`, so production rejects every request.
  With an OAuth provider such as Clerk, the API also has to accept the MCP
  client's bearer token, which `app_fetch` forwards. With Clerk that means
  `auth({ acceptsToken: ["session_token", "oauth_token"] })`.
- **Storage.** Tasks live in a JSON file under `.data/`. A serverless
  deployment needs a database.
- **Live updates.** The board polls every 2 seconds.
- **Testing.** The MCP App has been tested in a minimal host built on the MCP
  Apps SDK's `AppBridge`, not yet inside Claude or ChatGPT.
