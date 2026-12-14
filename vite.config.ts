import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { entries, renderPage, robots, sitemap } from "./src/static";

function portfolio(): Plugin {
  return {
    name: "portfolio-html",
    enforce: "pre",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url?.split("?")[0];
        if (path === "/robots.txt" || path === "/sitemap.xml") {
          res.setHeader("Content-Type", path.endsWith("xml") ? "application/xml" : "text/plain");
          res.end(path === "/robots.txt" ? robots : sitemap);
          return;
        }
        const entry = entries.find((e) => e.path === path);
        if (!entry) return next();
        const template = readFileSync("index.html", "utf8");
        server
          .transformIndexHtml("/index.html", template)
          .then((html) => {
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            res.end(renderPage(html, entry.page, entry.lang));
          })
          .catch(next);
      });
    },
    generateBundle: {
      order: "post",
      handler(_, bundle) {
        const index = bundle["index.html"];
        if (index?.type !== "asset") return;
        const template = String(index.source);
        for (const { page, lang, path } of entries) {
          const source = renderPage(template, page, lang);
          if (!source.includes('rel="canonical"') || !source.includes("<h1"))
            this.error("Missing portfolio HTML for " + path);
          if (path === "/") index.source = source;
          else this.emitFile({ type: "asset", fileName: path.slice(1) + "index.html", source });
        }
        this.emitFile({ type: "asset", fileName: "robots.txt", source: robots });
        this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap });
      },
    },
  };
}
export default defineConfig({
  environments: {
    client: { build: { rolldownOptions: { input: ["index.html", "admin/index.html"] } } },
  },
  plugins: [portfolio(), cloudflare()],
});
