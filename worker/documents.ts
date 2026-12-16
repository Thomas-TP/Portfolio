import { createRemoteJWKSet, jwtVerify } from "jose";
import type { R2Bucket } from "@cloudflare/workers-types";
import { InputError, type Slot } from "../src/cv";
import { change, readCatalog } from "./catalog";
import { readProfile, writeProfile } from "./profile";
import { running } from "./running";
import { financeAdmin } from "./finance";

export type Env = { CV: R2Bucket; ASSETS: { fetch(request: Request): Promise<Response> } };
declare const HTMLRewriter: typeof import("@cloudflare/workers-types").HTMLRewriter;
const issuer = "https://crimson-disk-2e6c.cloudflareaccess.com";
const audience = "8b0ee8a70183125e42086cf2d8c99bb16d38f4fb59a140b76405a8d276c76d7d";
const keys = createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer));
const origin = "https://thomastp.ch";
const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
};
async function authorized(request: Request) {
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token || new URL(request.url).origin !== origin) return false;
  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer,
      audience,
      algorithms: ["RS256"],
      requiredClaims: ["exp", "iat", "email"],
    });
    if (typeof payload.email !== "string") return false;
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(payload.email.trim().toLowerCase()),
    );
    return (
      Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, "0")).join("") ===
      "0bc09344d62692dc15084c8c3d222436618d3029970321ec2297af98f86ba379"
    );
  } catch {
    return false;
  }
}
async function admin(request: Request, env: Env, path: string) {
  const headers = privateHeaders;
  const error = (status: number, message: string) =>
    Response.json({ error: message }, { status, headers });
  if (!(await authorized(request))) return error(403, "Accès refusé.");
  if (path === "/admin/api/running" || path === "/admin/running/callback")
    return running(request, env.CV);
  if (path === "/admin/api/parqet" || path === "/admin/parqet/callback")
    return financeAdmin(request, env.CV);
  if (request.method === "GET") {
    if (path === "/admin" || path === "/admin/") {
      const page = await env.ASSETS.fetch(new Request(origin + "/admin/"));
      if (!page.ok) return error(503, "Interface indisponible.");
      return new Response(page.body, {
        headers: {
          ...headers,
          "Content-Type": "text/html; charset=utf-8",
          "Content-Security-Policy":
            "default-src 'self'; script-src 'self'; img-src 'self' data:; frame-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'",
        },
      });
    }
    if (path === "/admin/api/profile") return Response.json(await readProfile(env.CV), { headers });
    if (path === "/admin/api/catalog")
      return Response.json((await readCatalog(env.CV)).catalog, { headers });
    return error(404, "Introuvable.");
  }
  if (request.method !== "POST") return error(405, "Méthode non autorisée.");
  if (request.headers.get("Origin") !== origin || request.headers.get("X-CV-Action") !== "1")
    return error(403, "Origine refusée.");
  const match = /^\/admin\/api\/(preview|restore|publish|profile)$/.exec(path);
  if (!match) return error(404, "Introuvable.");
  const length = Number(request.headers.get("Content-Length"));
  if (!length || length > 21 * 1024 * 1024) return error(413, "Envoi trop volumineux ou vide.");
  if (!request.headers.get("Content-Type")?.startsWith("multipart/form-data;"))
    return error(415, "Envoi invalide.");
  const form = await request.formData().catch(() => null);
  if (!form) return error(400, "Envoi illisible.");
  if (match[1] === "profile") {
    if (length > 12000) return error(413, "Profil trop long.");
    try {
      const result = await writeProfile(env.CV, form);
      return result
        ? Response.json(result, { headers })
        : error(409, "Une version plus récente existe. Recharge la page.");
    } catch {
      return error(400, "Publication impossible. Vérifie les informations du profil.");
    }
  }
  try {
    return Response.json(await change(env.CV, match[1], form), { headers });
  } catch (e) {
    if (e instanceof InputError) return error(e.status, e.message);
    throw e;
  }
}
const routes: Record<string, Slot> = {
  "/cv-fr.pdf": "fr-pdf",
  "/cv-en.pdf": "en-pdf",
  "/cv/": "fr-html",
  "/en/resume/": "en-html",
  "/api/cv/fr": "fr-html",
  "/api/cv/en": "en-html",
};
export async function documents(request: Request, env: Env) {
  const path = new URL(request.url).pathname;
  if (path === "/admin" || path.startsWith("/admin/")) return admin(request, env, path);
  if (!Object.hasOwn(routes, path)) return new Response(null, { status: 404 });
  if (!["GET", "HEAD"].includes(request.method)) return new Response(null, { status: 405 });
  const slot = routes[path];
  const { catalog } = await readCatalog(env.CV);
  const current = catalog.versions[0].files[slot];
  const fragment = path.startsWith("/api/cv/");
  const headers = {
    "Cache-Control": "no-cache, must-revalidate",
    "X-Content-Type-Options": "nosniff",
  };
  if (!current) {
    if (fragment) return new Response(null, { status: 204, headers });
    const asset = await env.ASSETS.fetch(request);
    const response = new Response(asset.body, asset);
    response.headers.set("Cache-Control", headers["Cache-Control"]);
    return response;
  }
  const file = await env.CV.get(current.key);
  if (!file) throw new Error("Missing CV");
  const head = request.method === "HEAD";
  if (slot.endsWith("pdf")) {
    return new Response(head ? null : (file.body as unknown as ReadableStream), {
      headers: {
        ...headers,
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="Thomas-Prudhomme-${slot.slice(0, 2)}.pdf"`,
        "Content-Length": String(file.size),
        ETag: file.httpEtag,
      },
    });
  }
  const html = await file.text();
  if (fragment) return Response.json({ html }, { headers });
  // A fresh template avoids a 304 from the static asset while the CV has changed.
  const page = await env.ASSETS.fetch(new Request(request.url));
  if (!page.ok) return page;
  const result = new HTMLRewriter()
    .on(".resume", {
      element(el) {
        el.setInnerContent(html, { html: true });
      },
    })
    .transform(page as unknown as import("@cloudflare/workers-types").Response);
  const response = new Response(head ? null : (result.body as unknown as ReadableStream), {
    headers: new Headers(page.headers),
  });
  for (const key of ["Content-Length", "ETag", "Last-Modified", "Content-Encoding"])
    response.headers.delete(key);
  response.headers.set("Cache-Control", headers["Cache-Control"]);
  return response;
}
