// Pure body helpers for the journal (feed HTML, plain text, reading time). Imports only types and the pure ./faq-jsonld.ts helper (explicit .ts
// extensions), so plain-node checks can load them (scripts/check-sl-87-pillar-1.ts runs them for real). Re-exported by src/lib/journal.ts.
import type { PortableBlock } from "../content/journal.ts";
import { faqJsonLd } from "./faq-jsonld.ts";

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Simple HTML for feeds (headings, paragraphs, lists; marks dropped). All text is escaped. */
export function bodyHtml(body: PortableBlock[]): string {
  let out = "";
  let open: "ul" | "ol" | null = null;
  const close = () => {
    if (open) out += `</${open}>`;
    open = null;
  };
  for (const b of body) {
    if (b.table) {
      close();
      const t = b.table;
      out += `<table><caption>${esc(t.caption)}</caption><thead><tr>${t.header.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${t.rows.map((r) => `<tr>${r.map((c, n) => (n === 0 ? `<th>${esc(c)}</th>` : `<td>${esc(c)}</td>`)).join("")}</tr>`).join("")}</tbody></table>`;
      continue;
    }
    const text = esc(b.children.map((c) => c.text).join(""));
    if (b.listItem) {
      const tag = b.listItem === "number" ? "ol" : "ul";
      if (open !== tag) {
        close();
        out += `<${tag}>`;
        open = tag;
      }
      out += `<li>${text}</li>`;
      continue;
    }
    close();
    out += b.style === "h2" ? `<h2>${text}</h2>` : b.style === "h3" ? `<h3>${text}</h3>` : b.style === "blockquote" ? `<blockquote>${text}</blockquote>` : `<p>${text}</p>`;
  }
  close();
  return out;
}

/** Plain text of a body, for reading time and feeds. */
export function bodyText(body: PortableBlock[]): string {
  return body.map((b) => (b.table ? [b.table.caption, b.table.header.filter(Boolean).join(" | "), ...b.table.rows.map((r) => r.join(": "))].join("\n") : b.children.map((c) => c.text).join(""))).join("\n\n");
}

export const readingMinutes = (body: PortableBlock[]) => Math.max(1, Math.round(bodyText(body).split(/\s+/).filter(Boolean).length / 220));

const blockText = (b: PortableBlock) => b.children.map((c) => c.text).join("");

/** The visible FAQ of a body: each h3 question under the "Frequently asked questions" h2, with the one paragraph right after it as its answer. */
export function bodyFaq(body: PortableBlock[]): { q: string; a: string }[] {
  const at = body.findIndex((b) => b.style === "h2" && blockText(b) === "Frequently asked questions");
  if (at < 0) return [];
  const out: { q: string; a: string }[] = [];
  for (let i = at + 1; i < body.length; i++) {
    const b = body[i];
    if (b.style === "h2") break;
    const next = body[i + 1];
    if (b.style === "h3" && next && !next.table && !next.listItem && !next.style?.startsWith("h")) out.push({ q: blockText(b), a: blockText(next) });
  }
  return out;
}

/** FAQPage JSON-LD built from the visible FAQ, or null when the body has none. */
export function bodyFaqJsonLd(body: PortableBlock[]) {
  const faq = bodyFaq(body);
  return faq.length > 0 ? faqJsonLd(faq) : null;
}
