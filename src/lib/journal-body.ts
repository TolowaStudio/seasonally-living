// Pure body helpers for the journal (feed HTML, plain text, reading time). No value imports, so plain-node
// checks can load them (scripts/check-sl-87-pillar-1.ts runs them for real). Re-exported by src/lib/journal.ts.
import type { PortableBlock } from "../content/journal.ts";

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
