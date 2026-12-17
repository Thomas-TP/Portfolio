import { expect, test } from "bun:test";
import { shareLink } from "../src/share";

test("Le partage transmet le lien localisé et respecte une annulation", async () => {
  const url = "https://thomastp.ch/en/";
  let copied = "";
  const clipboard = {
    async writeText(text: string) {
      copied = text;
    },
  };
  expect(
    await shareLink(url, {
      clipboard,
      async share(data) {
        expect(data?.url).toBe(url);
      },
    }),
  ).toBe("shared");
  expect(
    await shareLink(url, {
      clipboard,
      async share() {
        throw new DOMException("Cancelled", "AbortError");
      },
    }),
  ).toBe("cancelled");
  expect(copied).toBe("");
  expect(await shareLink(url, { clipboard })).toBe("copied");
  expect(copied).toBe(url);
  expect(await shareLink(url, {})).toBe("manual");
});
