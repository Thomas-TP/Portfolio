import { bindings, defineConfig } from "cf/config";
export default defineConfig({
  worker: {
    name: "portfolio-thomastp",
    domains: ["thomastp.ch", "www.thomastp.ch"],
    workersDev: true,
    previewUrls: false,
    observability: { enabled: true, headSamplingRate: 0.1, redactQueryString: true },
    compatibilityDate: "2026-12-01",
    entrypoint: "./worker/index.ts",
    env: { ASSETS: bindings.assets(), CV: bindings.r2({ name: "thomastp-portfolio-cv" }) },
    assets: {
      runWorkerFirst: [
        "/api/check",
        "/admin",
        "/admin/*",
        "/cv-fr.pdf",
        "/cv-en.pdf",
        "/cv/",
        "/en/resume/",
        "/api/cv/*",
      ],
    },
  },
});
