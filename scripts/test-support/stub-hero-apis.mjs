// Preloaded (node --import) by check-sl-135-hero-edit.ts: answers the Gemini and Cloudinary calls that
// generate-heroes.mjs makes, and logs each one to STUB_LOG as a JSON line. Nothing reaches the network.
import { appendFileSync } from "node:fs";

const log = (entry) => appendFileSync(process.env.STUB_LOG, `${JSON.stringify(entry)}\n`);
const PNG = Buffer.from("generated").toString("base64");

globalThis.fetch = async (input, init) => {
  const url = String(input);
  if (url.startsWith("https://res.cloudinary.com/")) {
    log({ kind: "base", url });
    return new Response(`base:${url.split("/").pop()}`);
  }
  if (url.includes("/models?")) {
    log({ kind: "models", url });
    return Response.json({ models: process.env.STUB_MODELS.split(",").map((m) => ({ name: `models/${m}` })) });
  }
  if (url.endsWith(":generateContent")) {
    log({ kind: "generate", model: url.split("/").pop().replace(":generateContent", ""), body: JSON.parse(init.body) });
    if (process.env.STUB_FAIL) return new Response("stubbed failure", { status: 500 });
    return Response.json({ candidates: [{ content: { parts: [{ inlineData: { data: PNG } }] } }] });
  }
  throw new Error(`unexpected request: ${url}`);
};
