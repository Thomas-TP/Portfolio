import { test, expect } from "bun:test";
import { memoryBucket } from "./bucket";
import { change, readCatalog } from "../worker/catalog";
import { cleanCV } from "../worker/html";
import { documents } from "../worker/documents";

const source =
  "<main><h1>CV de démonstration</h1><p>Compétences et expérience en informatique.</p></main>";
const pdf = "%PDF-1.7\nexample\n%%EOF";
const example = (base = "initial") => {
  const data = new FormData();
  data.append("base", base);
  data.append("fr-pdf", new File([pdf], "example.pdf"));
  data.append("en-html", new File([source], "example.html"));
  return data;
};
const fixture = () => ({
  CV: memoryBucket(),
  ASSETS: {
    async fetch() {
      return new Response('<div class="resume">Original</div>');
    },
  },
});
const url = (path: string) => new Request("https://thomastp.ch" + path);
test("Refuse l’accès sans authentification à l’interface et aux opérations", async () => {
  for (const path of [
    "/admin",
    "/admin/",
    "/admin/api/catalog",
    "/admin/api/preview",
    "/admin/api/publish",
    "/admin/api/restore",
  ]) {
    expect((await documents(url(path), fixture())).status).toBe(403);
  }
});
test("Reprend le modèle de CV, conserve les liens et exclut les ressources et styles externes", () => {
  const html = cleanCV(
    '<html><head><title>Ignore</title></head><body><aside class="sidebar"><h1 class="name">Jean Exemple</h1></aside><section class="main"><h2 class="title">Mes liens professionnels</h2><a href="https://example.org">Site web</a><img src="https://example.org/photo.jpg"><style>body{color:red}</style></section></body></html>',
  );
  expect(html).toContain('class="cv-name"');
  expect(html).toContain('class="cv-title"');
  expect(html).toContain('href="https://example.org"');
  expect(html).not.toMatch(/Ignore|<style|<img|<h1/);
  expect(() => cleanCV("<p></p>")).toThrow();
});
test("Un lot invalide ne remplace aucun document", async () => {
  const env = fixture();
  const data = example();
  data.append("en-pdf", new File(["incomplet"], "bad.pdf"));
  await expect(change(env.CV, "publish", data)).rejects.toThrow("PDF");
  expect((await readCatalog(env.CV)).catalog.versions).toHaveLength(1);
});
test("Aperçu sans publication puis publication, lecture, mise à jour partielle et restauration", async () => {
  const env = fixture();
  const read = (path: string) => documents(url(path), env);
  const first = example();
  const preview = new FormData();
  preview.append("file", first.get("en-html")!);
  expect(await change(env.CV, "preview", preview)).toEqual({ html: cleanCV(source) });
  expect((await read("/api/cv/en")).status).toBe(204);
  await change(env.CV, "publish", first);
  const v1 = (await readCatalog(env.CV)).catalog.versions[0];
  expect(await (await read("/cv-fr.pdf")).text()).toBe(pdf);
  expect(await (await read("/en/resume/")).text()).toContain(cleanCV(source));
  expect(await (await read("/api/cv/en")).json()).toEqual({ html: cleanCV(source) });
  expect((await read("/api/cv/fr")).status).toBe(204);
  await expect(change(env.CV, "publish", example())).rejects.toThrow("changé");
  const second = example(v1.id);
  second.delete("fr-pdf");
  await change(env.CV, "publish", second);
  const v2 = (await readCatalog(env.CV)).catalog.versions[0];
  expect(v2.files["fr-pdf"]).toEqual(v1.files["fr-pdf"]);
  const restore = new FormData();
  restore.append("base", v2.id);
  restore.append("target", "initial");
  await change(env.CV, "restore", restore);
  expect((await read("/api/cv/en")).status).toBe(204);
  expect((await readCatalog(env.CV)).catalog.versions).toHaveLength(4);
});
test("Un seul lot peut être publié à partir de la même version", async () => {
  const bucket = memoryBucket();
  const results = await Promise.allSettled([
    change(bucket, "publish", example()),
    change(bucket, "publish", example()),
  ]);
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  expect((await readCatalog(bucket)).catalog.versions).toHaveLength(2);
});
