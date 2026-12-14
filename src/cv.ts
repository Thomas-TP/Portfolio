export const slots = ["fr-pdf", "fr-html", "en-pdf", "en-html"] as const;
export type Slot = (typeof slots)[number];
export function isSlot(value: string): value is Slot {
  return slots.some((slot) => slot === value);
}
export const isPDF = (slot: Slot) => slot.endsWith("pdf");
export const sizeLimit = (slot: Slot) => (isPDF(slot) ? 8 : 2) * 1024 * 1024;
export type Revision = {
  id: string;
  date: string | null;
  files: Partial<Record<Slot, { key: string; name: string; size: number }>>;
  changed: Slot[];
  restored?: string;
};
export type Catalog = { versions: Revision[] };
export const baseline: Revision = { id: "initial", date: null, files: {}, changed: [] };
export class InputError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
