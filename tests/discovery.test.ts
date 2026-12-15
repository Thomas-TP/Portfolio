import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { cleanCareer, initialCareer, snapshot } from "../src/career";
import { readProfile, writeProfile, personalize } from "../worker/profile";
import { renderPage } from "../src/static";
import { memoryBucket } from "./bucket";
import { extremes, securities, market, type Holding } from "../worker/finance";
import { gitData, playData } from "../worker/activity";
const career = { ...initialCareer, school: "IT & Cloud", employer: "Test", available: "2027-09" };
test("Année, fin de stage et disponibilité en heure suisse", () => {
  const a = snapshot("fr", career, new Date("2027-07-31T21:59:59Z"));
  expect(a.year).toBe("3e année");
  expect(a.active).toBe(true);
  const b = snapshot("en", career, new Date("2027-07-31T22:00:00Z"));
  expect(b.active).toBe(false);
  expect(b.year).toBe("Year 4");
  expect(b.availability).toContain("September 2027");
  expect(snapshot("fr", career, new Date("2027-08-31T22:00:00Z")).availability).toBe(
    "Disponible maintenant",
  );
  expect(snapshot("fr", { ...career, available: "" }).availability).toBe("");
});
test("Profil protégé contre les dates impossibles, les liens externes et les conflits", async () => {
  for (const patch of [
    { to: "2027-02-31" },
    { from: "2028-01-01" },
    { workFr: "<script>" },
    { sportUrl: "https://example.com" },
  ])
    expect(() => cleanCareer({ ...career, ...patch })).toThrow();
  const bucket = memoryBucket(),
    form = new FormData();
  form.append("version", "initial");
  form.append("career", JSON.stringify(career));
  expect((await readProfile(bucket)).career).toEqual(initialCareer);
  expect((await writeProfile(bucket, form))?.career).toEqual(career);
  expect(await writeProfile(bucket, form)).toBeNull();
  expect((await readProfile(bucket)).career.school).toBe("IT & Cloud");
});
test("Le HTML et les données structurées rendent le profil publié", () => {
  for (const [name, url] of [
    ["home", "/"],
    ["parcours", "/parcours/"],
    ["profil", "/profil/"],
  ] as const) {
    const html = personalize(
      renderPage(readFileSync("index.html", "utf8"), name, "fr"),
      url,
      career,
    );
    expect(html).toContain("data-career=");
    expect(html).not.toContain("Geneva Institute of Technology");
    expect(html).toContain("IT & Cloud");
    expect(html.match(/application\/ld\+json/g)).toHaveLength(1);
    expect(html).toContain('type="module"');
  }
});
const holding = (name: string, price: number): Holding => ({
  asset: { name, isin: name, type: "security" },
  position: { shares: 99, isSold: false },
  startQuote: { price: 100, datetime: "2026-12-14T15:00Z", currency: "CHF" },
  quote: { price, datetime: "2026-12-15T15:00Z", currency: "CHF" },
});
test("Les deux extrêmes omettent prix, quantités, ETF exclus, positions soldées et données manquantes", async () => {
  const rows = securities([
    holding("A", 103),
    holding("B", 95),
    holding("C", 101),
    holding("ETF", 250),
    { ...holding("D", 500), position: { shares: 0, isSold: true } },
    { ...holding("E", 200), startQuote: undefined },
  ]);
  const result = extremes(rows, ["A", "B", "C", "D", "E"]);
  expect(result.up).toEqual({ name: "A", pct: 3, at: "2026-12-15T15:00Z" });
  expect(result.down?.pct).toBe(-5);
  expect(extremes(rows, ["B"]).up).toBeNull();
  const bucket = memoryBucket();
  const request = new Request("https://thomastp.ch/api/activity/markets");
  expect(await (await market(request, bucket)).json()).toBeNull();
  const data = {
    auth: { access: "private" },
    stocks: ["A", "B"],
    portfolio: "private",
    result,
    next: Date.now() + 60000,
  };
  await bucket.put("private/parqet-v1", JSON.stringify(data));
  expect(await (await market(request, bucket)).json()).toBeNull();
  await bucket.put("private/parqet-v1", JSON.stringify({ ...data, published: true }));
  expect(await (await market(request, bucket)).json()).toEqual(result);
});
test("Seuls des résultats valides de GitHub et de Google Play sont utilisables", () => {
  expect(playData("Kategora<div>50+</div><div>Downloads</div>")).toEqual({ downloads: "50+" });
  expect(() => playData("Other game")).toThrow();
  expect(() => gitData("", [])).toThrow();
});
