import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// Bundles mcp-app/index.html, with the app's own components and CSS, into one
// self-contained mcp-app/dist/index.html: an MCP App is a single HTML document.
const web = fileURLToPath(new URL("..", import.meta.url));

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: { alias: [{ find: /^@\//, replacement: `${web}/` }] },
  build: { outDir: "dist", emptyOutDir: true, target: "es2022" },
});
