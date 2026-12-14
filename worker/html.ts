import { parse, type DefaultTreeAdapterMap } from "parse5";
import { InputError } from "../src/cv";

// Rebuild only the portfolio's CV vocabulary. Never pass through the document head,
// CSS, scripts, custom attributes, remote resources or arbitrary UI class names.
const classes = new Set(
  "cert certs contact cv-name cv-title date footer hero ico interests item experience-item label linkline main meta mini-grid mini-line muted objective photo portfolio-highlight qr-link qrbox role section experience-section side-section side-title sidebar skill-list timeline experience-list top".split(
    " ",
  ),
);
const tags = new Set(
  "a article aside b blockquote br div em h2 h3 h4 h5 h6 header footer i img li ol p section small span strong time ul table thead tbody tr th td".split(
    " ",
  ),
);
const skip = new Set(
  "head script style object template form iframe noscript embed audio video".split(" "),
);
const escape = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export function cleanCV(source: string) {
  let count = 0,
    letters = 0,
    sidebar = false,
    main = false,
    blocks = 0;
  if (!/<(?:html|main|article|section|aside|div|p|h1)\b/i.test(source))
    throw new InputError("Choisis un document HTML contenant du texte.");
  const doc = parse(source);
  function render(node: DefaultTreeAdapterMap["node"], depth: number): string {
    if (++count > 12000 || depth > 55) throw new InputError("La structure HTML est trop complexe.");
    if ("value" in node) {
      letters += node.value.trim().length;
      return escape(node.value);
    }
    if (!("childNodes" in node)) return "";
    const children = () => node.childNodes.map((child) => render(child, depth + 1)).join("");
    if (!("tagName" in node)) return children();
    const tag = node.tagName;
    if (skip.has(tag) || node.namespaceURI !== "http://www.w3.org/1999/xhtml") return "";
    const attr = (key: string) => node.attrs.find((entry) => entry.name === key)?.value ?? "";
    const names = attr("class")
      .split(/\s+/)
      .map((c) => (c === "name" ? "cv-name" : c === "title" ? "cv-title" : c))
      .filter((c) => classes.has(c));
    const name = tag === "h1" ? (names.includes("cv-name") ? "div" : "h2") : tag;
    if (!tags.has(name)) return children();
    blocks++;
    if (names.includes("main")) main = true;
    if (names.includes("sidebar")) sidebar = true;
    let attrs = names.length ? ` class="${names.join(" ")}"` : "";
    if (name === "img") {
      const src = attr("src");
      if (
        src !== "/thomas.jpg" &&
        !/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=\s]+$/i.test(src)
      )
        return "";
      return `<img${attrs} src="${escape(src)}" alt="${escape(attr("alt"))}">`;
    }
    if (name === "br") return "<br>";
    if (name === "a") {
      const href = attr("href").trim();
      if (!/^(https:\/\/|mailto:)/i.test(href)) return children();
      attrs += ` href="${escape(href)}" target="_blank" rel="noopener noreferrer"`;
    }
    return `<${name}${attrs}>${children()}</${name}>`;
  }
  const content = render(doc, 0).trim();
  if (!blocks || letters < 20) throw new InputError("Le CV contient trop peu de texte lisible.");
  return sidebar && main ? content : `<div class="cv-document">${content}</div>`;
}
