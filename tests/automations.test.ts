import { expect, test } from "bun:test";
import { extras } from "../src/discovery";
import { translate } from "../src/pages";
import { watering } from "../src/automations";

test("Le jardin réduit l’arrosage avant le seuil de fermeture à 4 mm", () => {
  expect(watering(0)).toBe("on");
  expect(watering(1)).toBe("reduced");
  expect(watering(3)).toBe("reduced");
  expect(watering(4)).toBe("off");
  expect(watering(8)).toBe("off");
});

test("Les exemples sont lisibles dans les deux langues avant le chargement des simulations", () => {
  for (const lang of ["fr", "en"] as const) {
    const html = extras(translate(lang));
    expect(html).toContain("Raspberry Pi 4");
    expect(html).toContain(lang === "fr" ? "photo sur Discord" : "photo on Discord");
    expect(html).toContain(lang === "fr" ? "MétéoSuisse" : "MeteoSwiss");
    expect(html).toContain("4 mm");
    expect(html).not.toContain("ha-scene");
  }
});
