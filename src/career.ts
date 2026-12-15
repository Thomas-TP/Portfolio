import type { Language } from "./pages";

export const initialCareer = {
  school: "Geneva Institute of Technology",
  start: "2024",
  end: "2028",
  courseFr: "Exploitation et infrastructure",
  courseEn: "Operations and infrastructure",
  employer: "CMS Suisse",
  place: "Lancy-Pont-Rouge",
  from: "2026-11-09",
  to: "2027-07-31",
  roleFr: "Stage IT",
  roleEn: "IT intern",
  workFr:
    "Dans l’équipe IT de l’étude d’avocats, je découvre comment les serveurs virtualisés sous VMware vSphere, les services Azure et les outils métier comme Abacus fonctionnent ensemble. J’accompagne aussi les avocats et les équipes administratives au quotidien.",
  workEn:
    "In the law firm’s IT team, I’m learning how VMware vSphere, Azure services and business tools such as Abacus work together. I also help lawyers and administrative staff with their day-to-day IT needs.",
  tools: "Zammad, Teams, Abacus, vSphere, Azure",
  available: "2027-08",
  sportUrl: "https://www.strava.com/athletes/120946596",
};
export type Career = typeof initialCareer;
export const limits: Partial<Record<keyof Career, number>> = {
  school: 70,
  employer: 32,
  place: 48,
  roleFr: 36,
  roleEn: 36,
  courseFr: 36,
  courseEn: 36,
  workFr: 570,
  workEn: 570,
  tools: 110,
  sportUrl: 100,
};
export function cleanCareer(raw: unknown): Career {
  const c = { ...initialCareer };
  const invalid = () => {
    throw new Error("Vérifie les champs du profil et l’ordre des dates.");
  };
  for (const k of Object.keys(c) as (keyof Career)[]) {
    const v = (raw as Career)?.[k];
    if (
      typeof v !== "string" ||
      v.trim().length > (limits[k] ?? 12) ||
      /[<>]/.test(v) ||
      Array.from(v).some((ch) => ch.charCodeAt(0) < 32) ||
      (!v.trim() && initialCareer[k] && k !== "available" && k !== "sportUrl")
    )
      invalid();
    c[k] = v.trim();
  }
  const date = (s: string) =>
    /^20\d\d-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().startsWith(s);
  if (
    !/^20\d\d$/.test(c.start) ||
    !/^20\d\d$/.test(c.end) ||
    +c.end <= +c.start ||
    +c.end - +c.start > 6 ||
    !date(c.from) ||
    !date(c.to) ||
    c.to < c.from ||
    (c.available && !date(c.available + "-01"))
  )
    invalid();
  if (c.sportUrl && !/^https:\/\/(www\.)?strava\.com\/athletes\/[\w-]+\/?$/.test(c.sportUrl))
    throw new Error("Utilise le lien public strava.com/athletes/…");
  return c;
}
export function escapeText(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
export function snapshot(lang: Language, c = initialCareer, now = new Date()) {
  const fr = lang === "fr",
    locale = fr ? "fr-CH" : "en-GB";
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich" }).format(now);
  const grade = +date.slice(0, 4) - Number(c.start) + Number(date.slice(5, 7) >= "08");
  const studying = grade > 0 && grade <= +c.end - +c.start;
  const student = fr ? "CFC d’informaticien" : "IT apprenticeship";
  const year = studying
    ? fr
      ? grade + (grade === 1 ? "re" : "e") + " année"
      : "Year " + grade
    : "";
  const course = fr ? c.courseFr : c.courseEn;
  const role = fr ? c.roleFr : c.roleEn;
  const employer = !fr && c.employer === "CMS Suisse" ? "CMS Switzerland" : c.employer;
  const active = date >= c.from && date <= c.to;
  const month =
    c.available &&
    new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(
      new Date(c.available + "-01"),
    );
  const availability = !month
    ? ""
    : date.slice(0, 7) >= c.available
      ? fr
        ? "Disponible maintenant"
        : "Available now"
      : (fr ? "Disponible dès " : "Available from ") + month;
  const title = year ? student + " · " + year : fr ? "Informatique" : "Information technology";
  const status = active
    ? fr
      ? role + " · " + employer
      : role + " · " + employer.replace("CMS Switzerland", "CMS")
    : fr
      ? "Mon expérience"
      : "My experience";
  const summary = [
    studying
      ? fr
        ? `En ${year} de CFC d’informaticien à Genève, je me spécialise en ${course.toLowerCase()}.`
        : `I'm in ${year.toLowerCase()} of my IT apprenticeship in Geneva, studying ${course.toLowerCase()}.`
      : course + ".",
    active ? status + "." : "",
    availability ? availability + "." : "",
  ]
    .filter(Boolean)
    .join(" ");
  return {
    year,
    studying,
    course,
    role,
    employer,
    active,
    title,
    status,
    availability,
    summary,
    date,
  };
}
export function clientCareer(): Career {
  const data = typeof document !== "undefined" && document.querySelector("main")?.dataset.career;
  return data ? cleanCareer(JSON.parse(decodeURIComponent(data))) : initialCareer;
}
