import { NextRequest } from "next/server";
import { handleAsk } from "@/lib/chem-ask-handler";

// SL-71: POST { question } -> grounded answer from the chemical knowledge base, or a counter fallback.
// Logic lives in src/lib/chem-ask-handler.ts so scripts/check-sl-71-chem-qa.ts can drive it (rate limits included).
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  return handleAsk(req);
}
