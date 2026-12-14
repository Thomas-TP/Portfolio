import { sender } from "./worker/mail.ts";
import { email } from "./src/pages.ts";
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
    env: {
      CONTACT_TURNSTILE_SECRET: bindings.secret(),
      CONTACT_MAIL: bindings.sendEmail({
        allowedSenderAddresses: [sender],
        allowedDestinationAddresses: [email],
      }),
      RECEIPTS: bindings.sendEmail({ allowedSenderAddresses: [sender] }),
      RECEIPT_LIMIT: bindings.rateLimit({ namespace: "670215", simple: { limit: 1, period: 60 } }),
      CONTACT_LIMIT: bindings.rateLimit({ namespace: "670214", simple: { limit: 5, period: 60 } }),
      ASSETS: bindings.assets(),
      CV: bindings.r2({ name: "thomastp-portfolio-cv" }),
    },
    assets: {
      runWorkerFirst: [
        "/api/check",
        "/api/contact",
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
