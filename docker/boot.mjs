// Container entrypoint (TS-5174): load secrets from Phase into this process's env, then start the Next server.
// Without PHASE_SERVICE_TOKEN it starts the server unchanged, so plain env vars still work for local runs.
import { loadPhaseSecrets, parseMap } from "./phase-secrets.mjs";

const token = process.env.PHASE_SERVICE_TOKEN?.trim();
// The app never needs the Phase token itself, so it is gone before any app code runs.
delete process.env.PHASE_SERVICE_TOKEN;

if (token) {
  const { entries, errors } = parseMap(process.env.PHASE_SECRET_MAP);
  const overridden = entries.filter((e) => process.env[e.name]).map((e) => e.name);
  const { loaded, missing } = await loadPhaseSecrets({ token, entries, env: process.env });
  const line = { event: "phase.boot", loaded, missing, mapErrors: errors, plainEnvAlsoSet: overridden };
  (missing.length || errors.length ? console.error : console.log)(JSON.stringify(line));
} else {
  console.log(JSON.stringify({ event: "phase.boot", skipped: "no PHASE_SERVICE_TOKEN" }));
}

await import("./server.js");
