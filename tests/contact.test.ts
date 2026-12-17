import { expect, test } from "bun:test";
import { contact, type ContactEnv } from "../worker/contact";
import { composeMail, sender } from "../worker/mail";
import { email as inbox } from "../src/pages";
import type { EmailMessageBuilder } from "@cloudflare/workers-types";

const sample = {
  name: "Léa D’Angelo",
  email: "lea+portfolio@example.org",
  message: "Bonjour Thomas,\r\n\r\nUne question sur Kategora ?",
  lang: "fr" as const,
  token: "test-validation",
};
const request = (values: Record<string, unknown> = {}, domain = "thomastp.ch") =>
  new Request("https://" + domain + "/api/contact", {
    method: "POST",
    headers: {
      Origin: "https://" + domain,
      "Content-Type": "application/json",
      "CF-Connecting-IP": "192.0.2.1",
    },
    body: JSON.stringify({ ...sample, ...values }),
  });
function fixture(checked = {}, limit = true) {
  const sent: EmailMessageBuilder[] = [];
  const receipts: EmailMessageBuilder[] = [];
  let verified = 0;
  const env: ContactEnv = {
    CONTACT_TURNSTILE_SECRET: "test-only",
    CONTACT_LIMIT: {
      async limit() {
        return { success: limit };
      },
    },
    RECEIPT_LIMIT: {
      async limit() {
        return { success: true };
      },
    },
    RECEIPTS: {
      async send(mail) {
        receipts.push(mail as EmailMessageBuilder);
        return { messageId: "receipt" };
      },
    },
    CONTACT_MAIL: {
      async send(mail) {
        sent.push(mail as EmailMessageBuilder);
        return { messageId: "test-only" };
      },
    },
  };
  const verify = (async (url, init) => {
    verified++;
    expect(String(url)).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    if (!(init?.body instanceof URLSearchParams)) throw new Error("Missing verification form");
    expect(init.body.get("response")).toBe(sample.token);
    return Response.json({
      success: true,
      hostname: "thomastp.ch",
      action: "portfolio_contact",
      ...checked,
    });
  }) as typeof fetch;
  return {
    sent,
    receipts,
    env,
    verified: () => verified,
    submit: (req: Request) => contact(req, env, verify),
  };
}
test("Envoie au propriétaire avec réponse directe au visiteur, sans inclure le jeton", async () => {
  const f = fixture();
  const result = await f.submit(request());
  expect(result.status).toBe(200);
  expect(await result.json()).toEqual({ success: true });
  expect(f.sent).toHaveLength(1);
  expect(f.receipts).toHaveLength(1);
  expect(f.receipts[0]).toMatchObject({ to: sample.email, replyTo: inbox });
  expect(f.receipts[0].html).toContain("Message reçu");
  expect(JSON.stringify(f.receipts)).not.toContain("Kategora");
  expect(JSON.stringify(f.receipts)).not.toContain(sample.name);
  const mail = f.sent[0];
  expect(mail.to).toBe(inbox);
  expect(mail.replyTo).toBe(sample.email);
  expect(mail.from).toMatchObject({ email: sender });
  expect(mail.html).toContain("mailto:lea%2Bportfolio@example.org");
  expect(mail.html).toContain("Thomas,<br><br>Une question");
  expect(mail.text).toContain("Thomas,\n\nUne question");
  expect(JSON.stringify(mail)).not.toContain(sample.token);
});
test("Le motif est traduit pour les deux destinataires et limité aux choix proposés", async () => {
  const f = fixture();
  expect((await f.submit(request({ reason: "job", lang: "en" }))).status).toBe(200);
  expect(f.sent[0].subject).toContain("Stage ou emploi");
  expect(f.sent[0].text).toContain("Stage ou emploi");
  expect(f.receipts[0].html).toContain("Internship or job");
  for (const reason of ["__proto__", "other", ["job"], "job\r\nCc: example"]) {
    expect((await f.submit(request({ reason }))).status).toBe(400);
  }
  expect(f.sent).toHaveLength(1);
});
test("Conserve accents et retours en texte, échappe le HTML et utilise l’heure suisse", () => {
  const mail = composeMail(
    { ...sample, message: "<b>Démo</b> & suite", lang: "en" },
    new Date("2026-07-01T12:04:00Z"),
  );
  expect(mail.html).toContain("&lt;b&gt;Démo&lt;/b&gt; &amp; suite");
  expect(mail.text).toContain("<b>Démo</b> & suite");
  expect(mail.html).toContain("14:04");
  expect(mail.html).toContain("Anglais");
  expect(mail.html).toContain("#ffde29");
});
test("Accepte le formulaire anglais sur www", async () => {
  const f = fixture({ hostname: "www.thomastp.ch" });
  expect((await f.submit(request({ lang: "en" }, "www.thomastp.ch"))).status).toBe(200);
  expect(f.sent[0].html).toContain("Anglais");
  expect(f.receipts[0].html).toContain("Message received");
});
test("Refuse champs invalides et requêtes trop longues avant envoi", async () => {
  const f = fixture();
  for (const fields of [
    { name: " " },
    { message: " " },
    { email: "incorrect" },
    { message: "a".repeat(1501) },
    { lang: "de" },
    { token: "" },
    { name: "Nom\nSuite" },
  ])
    expect((await f.submit(request(fields))).status).toBe(400);
  expect((await f.submit(request({ message: "a".repeat(20000) }))).status).toBe(413);
  expect(f.verified()).toBe(0);
  expect(f.sent).toHaveLength(0);
  expect(f.receipts).toHaveLength(0);
});
test("Ne transmet rien si la vérification du formulaire échoue", async () => {
  for (const check of [{ success: false }, { hostname: "example.org" }, { action: "other" }]) {
    const f = fixture(check);
    expect((await f.submit(request())).status).toBe(403);
    expect(f.sent).toHaveLength(0);
  }
});
test("Respecte la limite et attend la confirmation du service d’envoi", async () => {
  const limited = fixture({}, false);
  expect((await limited.submit(request())).status).toBe(429);
  expect(limited.verified()).toBe(0);
  const f = fixture();
  f.env.CONTACT_MAIL.send = async () => ({ messageId: "" });
  expect((await f.submit(request())).status).toBe(502);
  expect(f.receipts).toHaveLength(0);
});
test("La limite des confirmations ne bloque pas le message principal", async () => {
  const f = fixture();
  f.env.RECEIPT_LIMIT.limit = async () => ({ success: false });
  expect((await f.submit(request())).status).toBe(200);
  expect(f.sent).toHaveLength(1);
  expect(f.receipts).toHaveLength(0);
});
