#!/usr/bin/env node
// After www serves the SL-82 google-site-verification meta tag: verify Search Console and submit sitemap.
// Usage: node scripts/ops/sl-82-gsc-submit.mjs
// Needs: gcloud auth with https://www.googleapis.com/auth/siteverification and .../auth/webmasters

import { execSync } from "node:child_process";

const site = "https://www.seasonallyliving.com/";
const sitemap = "https://www.seasonallyliving.com/sitemap.xml";
const encSite = encodeURIComponent(site);
const encSitemap = encodeURIComponent(sitemap);

const token = execSync(
  "gcloud auth print-access-token --scopes=https://www.googleapis.com/auth/siteverification,https://www.googleapis.com/auth/webmasters",
  { encoding: "utf8" },
).trim();

async function api(url, init = {}) {
  const res = await fetch(url, { ...init, headers: { Authorization: `Bearer ${token}`, ...(init.headers ?? {}) } });
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${url}\n${text}`);
  return text ? JSON.parse(text) : null;
}

await api("https://www.googleapis.com/siteVerification/v1/webResource?verificationMethod=META", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ site: { type: "SITE", identifier: site } }),
});
await api(`https://www.googleapis.com/webmasters/v3/sites/${encSite}`, { method: "PUT" });
await api(`https://www.googleapis.com/webmasters/v3/sites/${encSite}/sitemaps/${encSitemap}`, { method: "PUT" });

const sites = await api("https://www.googleapis.com/webmasters/v3/sites");
const entry = sites.siteEntry?.find((s) => s.siteUrl === site);
if (!entry) throw new Error(`SL-82: ${site} is not in the Search Console site list after verification`);
console.log(JSON.stringify({ event: "sl82.gsc", site, sitemap, permissionLevel: entry.permissionLevel }));