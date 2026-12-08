/**
 * The MCP endpoint people connect Claude or ChatGPT to: /mcp.
 *
 * It passes everything through to eve's MCP channel (/eve/v1/mcp, which
 * serves the agent and its tools) and adds the three things eve's channel
 * doesn't do:
 *
 * - the UI resource, ui://tasks/app.html: the board, built by mcp-app/;
 * - `_meta.ui` on list_tasks, so listing the tasks opens the board;
 * - app_fetch, an app-only tool that the board's fetch() calls turn into
 *   (mcp-app/fetch-shim.ts). It makes the request against the app's own API
 *   with the caller's Authorization header, so /api sees the same user.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

const EVE_MCP = "/eve/v1/mcp";
const UI = "ui://tasks/app.html";
const UI_MIME = "text/html;profile=mcp-app";
const API_PREFIX = "/api/";
const FORWARDED = ["authorization", "mcp-protocol-version", "mcp-session-id"];

type Rpc = { jsonrpc: "2.0"; id?: string | number; method?: string; params?: any; result?: any; error?: any };

const APP_FETCH_TOOL = {
  name: "app_fetch",
  description: "Lets the Tasks app call the app's own API. Not for the model.",
  inputSchema: {
    type: "object",
    properties: { method: { type: "string" }, path: { type: "string" }, body: { type: "string" } },
    required: ["method", "path"],
  },
  _meta: { ui: { visibility: ["app"] } },
};

export async function POST(request: Request) {
  const origin = process.env.APP_URL ?? new URL(request.url).origin;
  const message = (await request.json()) as Rpc;
  const reply = (result: unknown) => Response.json({ jsonrpc: "2.0", id: message.id, result });

  // Handled here
  switch (message.method) {
    case "resources/list":
      return reply({ resources: [{ uri: UI, name: "Tasks board", mimeType: UI_MIME }] });
    case "resources/templates/list":
      return reply({ resourceTemplates: [] });
    case "resources/read":
      if (message.params?.uri !== UI) break;
      return reply({ contents: [{ uri: UI, mimeType: UI_MIME, text: await appHtml() }] });
    case "tools/call":
      if (message.params?.name !== APP_FETCH_TOOL.name) break;
      return reply(await appFetch(origin, request, message.params.arguments ?? {}));
  }

  // Everything else goes to eve
  const upstream = await fetch(new URL(EVE_MCP, origin), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      ...pick(request.headers, FORWARDED),
    },
    body: JSON.stringify(message),
  });
  if (upstream.status === 202 || !upstream.ok) {
    // notifications, and errors such as 401 with their WWW-Authenticate challenge
    return new Response(upstream.status === 202 ? null : await upstream.text(), {
      status: upstream.status,
      headers: pick(upstream.headers, ["content-type", "www-authenticate", "mcp-session-id"]),
    });
  }
  const answer = await readRpc(upstream, message.id);

  if (message.method === "initialize" && answer?.result) {
    answer.result.capabilities = { ...answer.result.capabilities, resources: {} };
  }
  if (message.method === "tools/list" && answer?.result) {
    for (const tool of answer.result.tools) {
      if (tool.name === "list_tasks") tool._meta = { ...tool._meta, ui: { resourceUri: UI } };
    }
    answer.result.tools.push(APP_FETCH_TOOL);
  }
  return Response.json(answer, { headers: pick(upstream.headers, ["mcp-session-id"]) });
}

export function GET() {
  return new Response(null, { status: 405, headers: { allow: "POST" } });
}

/** One request against the app's own API, as the MCP caller. */
async function appFetch(
  origin: string,
  request: Request,
  { method = "GET", path: target, body }: { method?: string; path?: string; body?: string },
) {
  const url = new URL(target ?? "", origin);
  if (url.origin !== new URL(origin).origin || !url.pathname.startsWith(API_PREFIX)) {
    return { isError: true, content: [{ type: "text", text: `app_fetch only reaches ${API_PREFIX}*` }] };
  }
  const response = await fetch(url, {
    method,
    body,
    headers: {
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...pick(request.headers, ["authorization"]),
    },
  });
  const text = await response.text();
  return {
    content: [{ type: "text", text: `${response.status} ${text.slice(0, 200)}` }],
    structuredContent: {
      status: response.status,
      headers: pick(response.headers, ["content-type"]),
      body: text,
    },
  };
}

/** eve answers with JSON or a short SSE stream; take the response to our request. */
async function readRpc(response: Response, id: Rpc["id"]): Promise<Rpc | undefined> {
  const text = await response.text();
  if (!response.headers.get("content-type")?.includes("text/event-stream")) return JSON.parse(text);
  const messages = text
    .split("\n")
    .filter((line) => line.startsWith("data:"))
    .map((line) => JSON.parse(line.slice(5)) as Rpc);
  return messages.find((m) => m.id === id) ?? messages.at(-1);
}

function pick(headers: Headers, names: string[]): Record<string, string> {
  return Object.fromEntries(names.flatMap((name) => (headers.has(name) ? [[name, headers.get(name)!]] : [])));
}

// `next dev apps/web` runs from the example root; `next dev` from apps/web.
async function appHtml() {
  for (const dir of ["apps/web/mcp-app/dist", "mcp-app/dist"]) {
    try {
      return await readFile(path.join(process.cwd(), dir, "index.html"), "utf8");
    } catch {}
  }
  throw new Error("MCP App not built: run `pnpm build:mcp-app`");
}
