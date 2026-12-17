export const reasons = {
  job: ["Stage ou emploi", "Internship or job"],
  project: ["Projet", "Project"],
  question: ["Question", "Question"],
} as const;
export type Reason = keyof typeof reasons;
export function isReason(value: unknown): value is Reason {
  return typeof value === "string" && Object.hasOwn(reasons, value);
}
