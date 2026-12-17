import type { RateLimit, SendEmail } from "@cloudflare/workers-types";
import { composeMail, composeReceipt, type ContactMessage } from "./mail";
import { isReason } from "../src/reasons";

export type ContactEnv = {
  CONTACT_TURNSTILE_SECRET: string;
  CONTACT_LIMIT: RateLimit;
  CONTACT_MAIL: SendEmail;
  RECEIPTS: SendEmail;
  RECEIPT_LIMIT: RateLimit;
};

const maxBytes = 16384;
const headers = { "Cache-Control": "no-store" };
const reject = (status: number) => Response.json({ success: false }, { status, headers });
const emailPattern =
  /^[a-z0-9!#$%&'*+/=?^_\x60{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_\x60{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
function parse(data: unknown): (ContactMessage & { token: string }) | null {
  if (!data || typeof data !== "object") return null;
  const { name, email, message, lang, token, reason } = data as Record<string, unknown>;
  if (reason !== undefined && !isReason(reason)) return null;
  if (
    typeof name !== "string" ||
    name.length > 100 ||
    !name.trim() ||
    /[\p{Cc}\p{Zl}\p{Zp}]/u.test(name) ||
    typeof email !== "string" ||
    email.length > 200 ||
    !emailPattern.test(email) ||
    email.split("@")[0].length > 64 ||
    typeof message !== "string" ||
    message.length > 1500 ||
    !message.trim() ||
    message.includes("\0") ||
    (lang !== "fr" && lang !== "en") ||
    typeof token !== "string" ||
    !token.trim() ||
    token.length > 2048
  )
    return null;
  return {
    name: name.trim(),
    email,
    message: message.trim().replace(/\r\n?/g, "\n"),
    lang,
    token,
    reason,
  };
}

async function readBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const bytes = new Uint8Array(maxBytes);
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (length + value.byteLength > maxBytes) {
      await reader.cancel();
      throw new RangeError();
    }
    bytes.set(value, length);
    length += value.byteLength;
  }
  return parse(
    JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, length))),
  );
}

async function acknowledge(env: ContactEnv, { email, lang, reason }: ContactMessage) {
  try {
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(email.toLowerCase()),
    );
    const key = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
    if ((await env.RECEIPT_LIMIT.limit({ key })).success)
      await env.RECEIPTS.send(composeReceipt({ email, lang, reason }));
  } catch {
    // A failed receipt must never cause the visitor to send the original twice.
    console.error("Contact receipt failed");
  }
}
export async function contact(
  request: Request,
  env: ContactEnv,
  verify = fetch,
  ctx?: Pick<import("@cloudflare/workers-types").ExecutionContext, "waitUntil">,
) {
  const url = new URL(request.url);
  if (request.method !== "POST") return reject(405);
  if (
    !["https://thomastp.ch", "https://www.thomastp.ch"].includes(url.origin) ||
    request.headers.get("Origin") !== url.origin
  )
    return reject(403);
  if (
    request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json"
  )
    return reject(415);
  if (Number(request.headers.get("Content-Length")) > maxBytes) return reject(413);
  let data;
  try {
    data = await readBody(request);
  } catch (error) {
    return reject(error instanceof RangeError ? 413 : 400);
  }
  if (!data) return reject(400);
  if (!env.CONTACT_TURNSTILE_SECRET) return reject(503);
  let stage = "limit";
  try {
    const ip = request.headers.get("CF-Connecting-IP");
    if (!ip) return reject(403);
    const { success } = await env.CONTACT_LIMIT.limit({ key: ip });
    if (!success) return reject(429);
    stage = "verification";
    const response = await verify("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({
        secret: env.CONTACT_TURNSTILE_SECRET,
        response: data.token,
        remoteip: ip,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return reject(503);
    const result = (await response.json()) as {
      success?: boolean;
      hostname?: string;
      action?: string;
    };
    if (
      result.success !== true ||
      result.hostname !== url.hostname ||
      result.action !== "portfolio_contact"
    )
      return reject(403);
    stage = "send";
    const { messageId } = await env.CONTACT_MAIL.send(composeMail(data));
    if (!messageId) return reject(502);
    const receipt = acknowledge(env, data);
    if (ctx) ctx.waitUntil(receipt);
    else await receipt;
    return Response.json({ success: true }, { headers });
  } catch {
    // Never log the submitted message, address or Turnstile response.
    console.error("Contact failed", stage);
    return reject(stage === "send" ? 502 : 503);
  }
}
