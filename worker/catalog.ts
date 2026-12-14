import type { R2Bucket } from "@cloudflare/workers-types";
import {
  baseline,
  InputError,
  isPDF,
  isSlot,
  slots,
  sizeLimit,
  type Catalog,
  type Revision,
  type Slot,
} from "../src/cv";
import { cleanCV } from "./html";

const pointer = "catalog.json";
export async function readCatalog(bucket: R2Bucket) {
  const entry = await bucket.get(pointer);
  const catalog: Catalog = entry ? await entry.json<Catalog>() : { versions: [baseline] };
  return { catalog, etag: entry?.etag };
}
function conflict(): never {
  throw new InputError("La version en ligne a changé. Recharge la page avant de publier.", 409);
}
async function prepare(slot: Slot, file: File) {
  if (!file.size || file.size > sizeLimit(slot))
    throw new InputError("Fichier vide ou trop volumineux.");
  const ext = slot.split("-")[1];
  if (!file.name.toLowerCase().endsWith("." + ext))
    throw new InputError("Format de fichier incorrect.");
  const bytes = await file.arrayBuffer();
  if (isPDF(slot)) {
    const decoder = new TextDecoder();
    if (
      !decoder.decode(bytes.slice(0, 8)).startsWith("%PDF-") ||
      !decoder.decode(bytes.slice(-1024)).includes("%%EOF")
    )
      throw new InputError("Le fichier PDF est incomplet ou illisible.");
    return bytes;
  }
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new InputError("Enregistre le HTML en UTF-8.");
  }
  return cleanCV(text);
}
export async function change(bucket: R2Bucket, action: string, data: FormData) {
  if (action === "preview") {
    const file = data.get("file");
    if (!(file instanceof File)) throw new InputError("Fichier manquant.");
    return { html: await prepare("fr-html", file) };
  }
  const { catalog, etag } = await readCatalog(bucket);
  const current = catalog.versions[0];
  if (data.get("base") !== current.id) conflict();
  const id = crypto.randomUUID();
  const next: Revision = {
    id,
    date: new Date().toISOString(),
    files: { ...current.files },
    changed: [],
  };
  if (action === "restore") {
    const target = catalog.versions.find((v) => v.id === data.get("target"));
    if (!target || target.id === current.id) throw new InputError("Version indisponible.");
    next.files = target.files;
    next.restored = target.id;
    next.changed = slots.filter((slot) => target.files[slot]?.key !== current.files[slot]?.key);
  } else if (action === "publish") {
    const pending: { key: string; body: string | ArrayBuffer }[] = [];
    for (const [slot, file] of data) {
      if (slot === "base") continue;
      if (!isSlot(slot) || !(file instanceof File) || next.changed.includes(slot))
        throw new InputError("Sélection de fichiers invalide.");
      const body = await prepare(slot, file);
      const key = `documents/${id}/${slot}`;
      pending.push({ key, body });
      next.files[slot] = {
        key,
        name: file.name.slice(0, 128),
        size: typeof body === "string" ? new TextEncoder().encode(body).length : body.byteLength,
      };
      next.changed.push(slot);
    }
    if (!pending.length) throw new InputError("Sélectionne au moins un fichier.");
    for (const item of pending) await bucket.put(item.key, item.body);
  } else throw new InputError("Action inconnue.", 404);
  // Only a successful conditional write makes the entire batch visible.
  catalog.versions.unshift(next);
  const saved = await bucket.put(pointer, JSON.stringify(catalog), {
    onlyIf: etag ? { etagMatches: etag } : { etagDoesNotMatch: "*" },
  });
  if (!saved) conflict();
  return catalog;
}
