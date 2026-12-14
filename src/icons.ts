import type { IconNode } from "lucide";

// Only render the bundled Lucide paths, so the same markup works at build time and in the browser.
export function icon(nodes: IconNode) {
  const paths = nodes
    .map(([tag, attrs]) => {
      const attributes = Object.entries(attrs)
        .map(([key, value]) => `${key}="${value}"`)
        .join(" ");
      return `<${tag} ${attributes} />`;
    })
    .join("");
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}
