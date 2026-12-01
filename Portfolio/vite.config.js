import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dedicated port so this app never shares 5173 with other Vite projects (e.g. PORTAL).
const PORT = 5180;
const SITE_URL = "https://eshabajaj.vercel.app";

// Main sections get their own HTML file with the right title/description baked in, so link
// previews (LinkedIn, WhatsApp, X) and crawlers that don't run JavaScript see them.
// vercel.json routes /recruiter, /explorer and /writer to these files.
const SECTION_PAGES = {
  recruiter: {
    title: "Projects, Skills & Résumé | Esha Bajaj",
    description: "Esha Bajaj's engineering portfolio: full-stack projects, toolkit, education at IIT Patna and PW Institute of Innovation, and résumé. Open to internships and full-time roles.",
  },
  explorer: {
    title: "Product Case Studies | Esha Bajaj",
    description: "Product thinking by Esha Bajaj: case studies on Gen AI, user research, product strategy and the systems behind them.",
  },
  writer: {
    title: "Writing | Esha Bajaj",
    description: "Essays and notes by Esha Bajaj on building products, engineering, AI and what she learns along the way.",
  },
};

function escapeAttr(value) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

function sectionPages() {
  let outDir = "dist";
  return {
    name: "section-pages",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const html = readFileSync(resolve(outDir, "index.html"), "utf8");
      for (const [name, page] of Object.entries(SECTION_PAGES)) {
        const url = `${SITE_URL}/${name}`;
        const title = escapeAttr(page.title);
        const description = escapeAttr(page.description);
        const out = html
          .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
          .replace(/(<meta name="description" content=")[^"]*/, `$1${description}`)
          .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`)
          .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
          .replace(/(<meta property="og:type" content=")[^"]*/, "$1website")
          .replace(/(<meta (?:property="og|name="twitter):title" content=")[^"]*/g, `$1${title}`)
          .replace(/(<meta (?:property="og|name="twitter):description" content=")[^"]*/g, `$1${description}`);
        writeFileSync(resolve(outDir, `${name}.html`), out);
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), sectionPages()],
  base: "/",
  server: {
    port: PORT,
    strictPort: true,
    open: "/",
    proxy: {
      "/api": "http://localhost:5181",
      "/media": "http://localhost:5181",
    },
    hmr: {
      port: PORT,
    },
  },
});
