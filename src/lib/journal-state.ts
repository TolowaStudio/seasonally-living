// Journal posting state (SL-49). The post document is the editor's: title, text, status, publishAt.
// Everything the automation records about a post lives in a SEPARATE document, "postState-<post id>",
// that the Studio never edits: result links, the posted time, the last error and the claim marker.
// A Studio edit published later therefore cannot overwrite what was posted, so the next run cannot post again.
// No value imports, so plain-node checks can load it.

import type { JournalStatus } from "../content/journal.ts";

/** Id of the posting-state document for a post. A plain "-" id (not a "." path) so the public site can read it. */
export const postStateId = (postId: string) => `postState-${postId.replace(/^drafts\./, "")}`;

/** Every field that belongs to the postState document. A post (or an imported draft) must never carry one. */
export const POST_STATE_KEYS = [
  "results", "posted", "postState", "state", "facebookUrl", "instagramUrl", "gbpUrl", "postedAt", "lastError", "claimedAt", "claimedBy", "failedRev",
] as const;

/** Statuses a person sets on the post. "hidden" takes an already-posted article off the site without unpublishing the post. */
export const POST_STATUSES: JournalStatus[] = ["draft", "approved", "scheduled", "published", "hidden"];
const VISIBLE: JournalStatus[] = ["approved", "scheduled", "published"];

/** GROQ: true when any channel has a result link in the post's own postState document. `^` is the post. */
export const POSTED_GROQ = `count(*[_type == "postState" && _id == "postState-" + ^._id && (defined(facebookUrl) || defined(instagramUrl) || defined(gbpUrl))]) > 0`;

/** True when the post should be on the public site right now. */
export function isVisible(p: { status: JournalStatus; publishAt?: string; posted?: boolean }, now = Date.now()): boolean {
  if (p.status === "hidden") return false; // taken down on purpose: wins over "already posted"
  if (p.posted) return true; // already linked from Facebook / Instagram / Google, so the link must not 404
  if (!VISIBLE.includes(p.status)) return false;
  return !p.publishAt || Date.parse(p.publishAt) <= now;
}
