// JSON Schema for subscription CLI `--json-schema` (claude -p, agy -p).
import { JOURNAL_TAG_IDS } from "../../src/content/journal.ts";

const GBP_CTAS = ["LEARN_MORE", "CALL", "BOOK", "ORDER", "SHOP", "SIGN_UP"] as const;

export const DRAFT_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "title",
    "excerpt",
    "tags",
    "body_markdown",
    "facebook",
    "instagram_caption",
    "instagram_hashtags",
    "gbp_text",
    "gbp_cta",
    "needs_confirm",
  ],
  properties: {
    title: { type: "string" },
    excerpt: { type: "string" },
    tags: { type: "array", items: { type: "string", enum: [...JOURNAL_TAG_IDS] } },
    body_markdown: { type: "string" },
    facebook: { type: "string" },
    instagram_caption: { type: "string" },
    instagram_hashtags: { type: "array", items: { type: "string" } },
    gbp_text: { type: "string" },
    gbp_cta: { type: "string", enum: GBP_CTAS },
    video_hook: { type: "string" },
    needs_confirm: { type: "array", items: { type: "string" } },
  },
} as const;