import { defineConfig } from "cf/config";
export default defineConfig({
  worker: {
    name: "portfolio-thomastp",
    domains: ["thomastp.ch", "www.thomastp.ch"],
    workersDev: true,
    previewUrls: false,
    observability: { enabled: true, headSamplingRate: 0.1, redactQueryString: true },
    compatibilityDate: "2026-12-01",
    entrypoint: "./worker/index.ts",
    assets: { runWorkerFirst: ["/api/check"] },
  },
});
