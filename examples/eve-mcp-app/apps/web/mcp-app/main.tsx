/**
 * The MCP App: the dashboard's board, unchanged, inside Claude or ChatGPT.
 * Built into one HTML file (vite.config.ts) and served as ui://tasks/app.html
 * by app/mcp/route.ts.
 */
import { App, PostMessageTransport } from "@modelcontextprotocol/ext-apps/app-with-deps";
import { createRoot } from "react-dom/client";
import { TasksBoard } from "@/app/_components/tasks-board";
import { installFetchShim } from "./fetch-shim";
import "./styles.css";

const app = new App({ name: "Tasks", version: "1.0.0" });
await app.connect(new PostMessageTransport(window.parent, window.parent));

// The board calls fetch("/api/tasks"); inside the host that becomes a tool call.
installFetchShim(app, "/api/");

createRoot(document.getElementById("root")!).render(<TasksBoard />);
