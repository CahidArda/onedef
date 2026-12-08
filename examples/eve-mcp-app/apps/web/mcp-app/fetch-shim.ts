import type { App } from "@modelcontextprotocol/ext-apps/app-with-deps";

/**
 * Inside an MCP App the page has no origin to fetch from and no cookie to send.
 * This turns fetch() calls under `prefix` into calls to the app-only
 * `app_fetch` tool, which makes the same request on the server as the
 * signed-in MCP user, and rebuilds the Response. Other URLs fetch as usual.
 */
export function installFetchShim(app: App, prefix: string) {
  const fetchOriginal = window.fetch.bind(window);

  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (!url.startsWith(prefix)) return fetchOriginal(input, init);

    const method = init?.method ?? (input instanceof Request ? input.method : "GET");
    const body = typeof init?.body === "string" ? init.body : undefined;
    const result = await app.callServerTool({
      name: "app_fetch",
      arguments: { method, path: url, ...(body === undefined ? {} : { body }) },
    });
    if (result.isError) {
      const text = result.content?.find((part) => part.type === "text");
      throw new TypeError(text && "text" in text ? text.text : "app_fetch failed");
    }
    const response = result.structuredContent as {
      status: number;
      headers: Record<string, string>;
      body: string;
    };
    const empty = response.status === 204 || response.status === 304;
    return new Response(empty ? null : response.body, {
      status: response.status,
      headers: response.headers,
    });
  };
}
