import type { overview } from "../worker/index";

// Start one request per page load. Reopening a panel or switching language
// reuses this promise, even if the first request is still pending.
export const snapshot = fetch("/api/activity/overview", {
  priority: "low",
  signal: AbortSignal.timeout(20000),
})
  .then(async (response): ReturnType<typeof overview> => {
    if (!response.ok) throw Error("Overview unavailable");
    return response.json();
  })
  .catch(() => ({ markets: null, running: null }));
