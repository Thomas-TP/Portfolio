type Sharing = {
  share?: Navigator["share"];
  clipboard?: Pick<Clipboard, "writeText">;
};

export async function shareLink(url: string, browser: Sharing) {
  if (browser.share) {
    try {
      await browser.share({ title: "Thomas Prud’homme · Portfolio", url });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
    }
  }
  if (!browser.clipboard) return "manual";
  try {
    await browser.clipboard.writeText(url);
    return "copied";
  } catch {
    return "manual";
  }
}
