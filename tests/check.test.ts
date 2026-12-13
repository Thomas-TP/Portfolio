import { test, expect } from "bun:test";
import { check } from "../worker";
const request = (query: string) => new Request("https://portfolio.example/api/check?" + query);
for (const size of [3, 5]) {
  test("vérification de " + size + " réponses dans l’ordre", async () => {
    const words = ["chèvre", "Cuba", "", "C", "Camille"].slice(0, size);
    const query = new URLSearchParams({ lang: "fr", letter: "C", extra: "ignore" });
    for (const word of words) query.append("w", word);
    const results = words.map((word, i) => ({
      letter: !!word,
      long: word.length > 1,
      known: i === 0 ? null : word.length > 1,
    }));
    const response = await check(request(query.toString()), async (url) => {
      const dest = new URL(String(url));
      expect(dest.origin + dest.pathname).toBe("https://kategor.app/check");
      expect(dest.searchParams.has("extra")).toBe(false);
      expect(dest.searchParams.getAll("w")).toEqual(words);
      return Response.json({ results });
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ results });
  });
}
test("refuse les lettres, langues et tailles non prises en charge", async () => {
  for (const query of [
    "lang=de&letter=C&w=a&w=b&w=c",
    "lang=en&letter=CC&w=a&w=b&w=c",
    "lang=fr&letter=A&w=a",
    "lang=en&letter=A&w=a&w=b&w=" + "x".repeat(41),
  ]) {
    expect(
      (
        await check(request(query), async () => {
          throw Error();
        })
      ).status,
    ).toBe(400);
  }
});
test("aucun verdict inventé si la réponse est incomplète ou hors ligne", async () => {
  const req = request("lang=en&letter=B&w=bear&w=black&w=blue");
  expect((await check(req, async () => Response.json({ results: [] }))).status).toBe(502);
  expect(
    (
      await check(req, async () => {
        throw Error();
      })
    ).status,
  ).toBe(503);
  expect((await check(req, async () => new Response(null, { status: 429 }))).status).toBe(429);
});
