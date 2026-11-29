import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { marked } from "marked";

// Render Markdown to an HTML string at build time, not in the browser.
function markdown() {
  return {
    name: "markdown-to-html",
    enforce: "pre",
    transform(src, id) {
      if (!id.endsWith(".md")) return null;
      return {
        code: `export default ${JSON.stringify(marked.parse(src))};`,
        map: null,
      };
    },
  };
}

export default defineConfig({
  plugins: [vue(), markdown()],
  base: "./",
});