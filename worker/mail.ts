import type { EmailMessageBuilder } from "@cloudflare/workers-types";
import { email as inbox, type Language } from "../src/pages.ts";
import { reasons, type Reason } from "../src/reasons.ts";

export const sender = "contact@portfolio.thomastp.ch";
export type ContactMessage = {
  name: string;
  email: string;
  message: string;
  lang: Language;
  reason?: Reason;
};
const escape = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const clock = new Intl.DateTimeFormat("fr-CH", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Zurich",
});

// Tables and inline defaults keep the message usable in mail clients without CSS support.
export function composeMail(input: ContactMessage, now = new Date()): EmailMessageBuilder {
  const { name, email, message, lang } = input;
  const topic = input.reason && reasons[input.reason][0];
  const subject = `Portfolio · ${topic ? topic + " · " : ""}Message de ${name}`;
  const date = clock.format(now);
  const language = lang === "fr" ? "Français" : "Anglais";
  const link = `mailto:${encodeURIComponent(email).replace("%40", "@")}`;
  const text = `Nouveau message de ${name}
${email}
${date} (Genève) · Formulaire en ${language.toLowerCase()}${topic ? " · " + topic : ""}

${message}

Répondre à ${email}
https://thomastp.ch`;
  const html = layout({
    lang: "fr",
    subject,
    preview: Array.from(message).slice(0, 105).join(""),
    headline: topic || "Nouveau message",
    stamp: date + " · Genève / " + language,
    content: `<div class="sub" style="font-size:11px;letter-spacing:1.6px;font-weight:bold;color:#616169">DE LA PART DE</div>
<div class="who ink" style="margin:7px 0 4px;font-size:26px;font-weight:bold;letter-spacing:-1px;color:#151517;overflow-wrap:anywhere;word-break:break-word" dir="auto">${escape(name)}</div>
<a class="sub" style="color:#55555e;font-size:15px;line-height:1.5;text-decoration:underline;word-break:break-all" href="${escape(link)}">${escape(email)}</a>
<div class="line ink" dir="auto" style="margin:24px 0 26px;border-top:1px solid #e2e2e6;padding-top:24px;font-size:17px;line-height:1.6;color:#202025;overflow-wrap:anywhere;word-break:break-word">${escape(
      message,
    )
      .replace(/ (?=[?!:;])/g, "&nbsp;")
      .replaceAll("\n", "<br>")}</div>
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td class="yellow" bgcolor="#ffde29" style="border-radius:15px;mso-padding-alt:16px 24px">
<a class="yellow" style="display:inline-block;padding:16px 24px;font-size:16px;font-weight:bold;color:#101011;text-decoration:none;border-radius:15px" href="${escape(link)}">Répondre &nbsp; ↗</a>
</td></tr></table>
`,
  });
  return {
    to: inbox,
    from: { email: sender, name: "Thomas Prud’homme · Portfolio" },
    replyTo: email,
    subject,
    text,
    html,
  };
}

// Keep the automated receipt independent of the visitor's free-form text.
export function composeReceipt({
  email,
  lang,
  reason,
}: Pick<ContactMessage, "lang" | "email" | "reason">): EmailMessageBuilder {
  const fr = lang === "fr";
  const topic = reason && reasons[reason][fr ? 0 : 1];
  const subject = fr
    ? "J’ai bien reçu ton message · Thomas Prud’homme"
    : "I received your message · Thomas Prud’homme";
  const headline = fr ? "Message reçu" : "Message received";
  const intro = fr ? "Merci de m’avoir écrit !" : "Thanks for getting in touch!";
  const copy = fr
    ? "Ton message est bien arrivé. Je le lirai et je te répondrai dès que possible. Si tu veux ajouter une précision, tu peux répondre directement à cet e-mail."
    : "Your message has reached me. I’ll read it and get back to you as soon as I can. If you’d like to add anything, just reply to this email.";
  const notice = fr
    ? "Si tu ne m’as pas écrit, tu peux ignorer cet e-mail."
    : "If you didn’t contact me, you can ignore this email.";
  const website = fr ? "https://thomastp.ch/" : "https://thomastp.ch/en/";
  const html = layout({
    lang,
    subject,
    preview: intro,
    headline,
    stamp: topic || (fr ? "Confirmation de contact" : "Contact confirmation"),
    content: `<div class="who ink" style="font-size:26px;font-weight:bold;letter-spacing:-1px;color:#151517">${intro}</div>
 <p class="ink" style="margin:18px 0;font-size:17px;line-height:1.6;color:#202025">${copy}</p>
 <p class="ink" style="font-size:17px;font-weight:bold;color:#151517;margin:0 0 25px">Thomas</p>
 <a class="yellow" href="${website}" style="display:inline-block;padding:16px 24px;border-radius:15px;background-color:#ffde29;color:#101011;text-decoration:none;font-size:16px;font-weight:bold">${fr ? "Mon portfolio" : "My portfolio"} &nbsp; ↗</a>
 <div class="sub line" style="margin-top:26px;padding-top:18px;border-top:1px solid #e2e2e6;color:#616169;font-size:13px;line-height:1.5">${notice}</div>`,
  });
  return {
    to: email,
    from: { name: "Thomas Prud’homme", email: sender },
    replyTo: inbox,
    subject,
    html,
    text: [topic, intro, copy, "Thomas", website, notice].filter(Boolean).join("\n\n"),
  };
}
function layout({
  lang,
  subject,
  preview,
  headline,
  stamp,
  content,
}: {
  lang: Language;
  subject: string;
  preview: string;
  headline: string;
  stamp: string;
  content: string;
}) {
  return `<!doctype html>
<html lang="${lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<title>${escape(subject)}</title>
<style>
:root{color-scheme:light dark;supported-color-schemes:light dark}
body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}
table{border-spacing:0;mso-table-lspace:0;mso-table-rspace:0}
@media(max-width:520px){
 .outer{padding:16px 10px!important}
 .pad{padding-left:22px!important;padding-right:22px!important}
 .headline{font-size:36px!important;letter-spacing:-1.8px!important}
 .who{font-size:23px!important}
 .stamp{font-size:12px!important}
 .dots{display:none!important}
}
@media(prefers-color-scheme:dark){
 .back{background-color:#0b0b0c!important}
 .paper{background-color:#1b1b1e!important}
 .ink{color:#f7f7fa!important}
 .sub{color:#bebec7!important}
 .line{border-color:#39393d!important}
 .head{background-color:#151517!important}
 .yellow{background-color:#ffde29!important;color:#101011!important}
}
</style></head>
<body class="back" style="margin:0;background-color:#efeff2;font-family:Arial,Helvetica,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${escape(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="back" bgcolor="#efeff2">
<tr><td class="outer" align="center" style="padding:42px 16px">
<!--[if mso]><table role="presentation" width="600"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;table-layout:fixed;text-align:left;font-family:Arial,Helvetica,sans-serif">
<tr><td class="pad head" bgcolor="#141416" style="border-radius:28px 28px 0 0;padding:30px 36px 32px;background-color:#141416">
<table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr>
<td class="yellow" bgcolor="#ffde29" width="44" height="44" align="center" style="border-radius:13px;color:#111113;font:900 25px/44px Arial,Helvetica,sans-serif;letter-spacing:-2px">TP</td>
<td style="padding-left:13px;font-size:17px;letter-spacing:-.6px;font-weight:bold;color:#fafafa">Thomas Prud’homme</td>
<td class="dots" align="right" aria-hidden="true" style="font:15px/10px monospace;letter-spacing:4px;color:#ffde29">••••••<br>••••••<br>••••••</td>
</tr></table>
<h1 class="headline" style="margin:36px 0 12px;font-size:46px;font-weight:700;line-height:1.04;letter-spacing:-2.5px;color:#fff">${escape(headline)}<span style="color:#ffde29">.</span></h1>
<div class="stamp" style="font-size:14px;line-height:1.6;color:#cccdd2">${escape(stamp)}</div>
</td></tr>
<tr><td class="paper pad" bgcolor="#ffffff" style="padding:30px 36px 32px;border-radius:0 0 28px 28px;background-color:#fff">
${content}
</td></tr>
<tr><td align="center" class="sub" style="padding:22px 10px 0;font-size:13px;line-height:1.6;color:#606068">${lang === "fr" ? "Formulaire de contact" : "Contact form"} &nbsp;·&nbsp; <a class="sub" href="https://thomastp.ch/" style="color:#44444a;font-weight:bold;text-decoration:none">thomastp.ch</a></td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
}
