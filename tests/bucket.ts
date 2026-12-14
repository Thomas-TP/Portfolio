import type { R2Bucket } from "@cloudflare/workers-types";

export function memoryBucket() {
  const objects = new Map<string, { etag: string; data: string | ArrayBuffer }>();
  return {
    async get(key: string) {
      const item = objects.get(key);
      if (!item) return null;
      const blob = new Blob([item.data]);
      return {
        etag: item.etag,
        body: blob.stream(),
        size: blob.size,
        httpEtag: '"' + item.etag + '"',
        text: () => blob.text(),
        json: async () => JSON.parse(await blob.text()),
      };
    },
    async put(
      key: string,
      data: string | ArrayBuffer,
      options?: { onlyIf?: { etagMatches?: string; etagDoesNotMatch?: string } },
    ) {
      const condition = options?.onlyIf;
      if (condition?.etagMatches && condition.etagMatches !== objects.get(key)?.etag) return null;
      if (condition?.etagDoesNotMatch === "*" && objects.has(key)) return null;
      const item = { etag: crypto.randomUUID(), data };
      objects.set(key, item);
      return item;
    },
  } as unknown as R2Bucket;
}
