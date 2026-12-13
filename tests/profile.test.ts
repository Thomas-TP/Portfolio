import { expect, test } from "bun:test";
import { profileAt } from "../src/profile";
test("âge à minuit en Suisse", () => {
  expect(profileAt(new Date("2027-03-17T22:59:59Z")).age).toBe(19);
  expect(profileAt(new Date("2027-03-17T23:00:00Z")).age).toBe(20);
});
test("dates de stage inclusives en Suisse, y compris à l’heure d’été", () => {
  expect(profileAt(new Date("2026-11-08T22:59:59Z")).intern).toBe(false);
  expect(profileAt(new Date("2026-11-08T23:00:00Z")).intern).toBe(true);
  expect(profileAt(new Date("2027-07-31T21:59:59Z")).intern).toBe(true);
  expect(profileAt(new Date("2027-07-31T22:00:00Z")).intern).toBe(false);
});
