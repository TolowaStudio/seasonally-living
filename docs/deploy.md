# Deploy, launch and rollback runbook

Service `seasonally-living`, GCP project `tolowa-studio`, region `us-west1`. Canonical host **https://www.seasonallyliving.com**; the bare domain 301s to www in `src/proxy.ts` (nowhere else). DNS is at **bunny.net**; mail is **Google Workspace** (never touch MX, SPF, DKIM or DMARC for Workspace).

Mail is **Brevo** (transactional) and **Kit** (newsletter list), per Jake on 2026-12-02; Resend is retired. Hosting uses Google's free **Cloud Run domain mapping** (Jake, 2026-12-02), no load balancer. Secrets live in **Phase** only (hosted phase.dev; Jake, 2026-12-02). Google Secret Manager is not used: secrets are injected from Phase at deploy time.

Tickets: TS-4974 (mail), TS-4975 (www), TS-4979 (domain and TLS), TS-4980 (analytics), TS-4981 (this runbook), TS-4982 (cutover, **needs Jake's go-ahead**).

---

## 1. Build args and runtime secrets

`NEXT_PUBLIC_*` values are baked in at **build** time, so they are Docker build args. Everything else is a **runtime** env var, injected from Phase when the service is deployed. No value is ever committed or typed on a command line.

### Build args (Dockerfile `ARG`)

| Arg | Launch value | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://www.seasonallyliving.com` | Default in the Dockerfile and in `getSiteUrl()`. Never the bare domain. |
| `NEXT_PUBLIC_NOINDEX` | `0` | `1` makes robots.txt disallow everything. Previews are noindexed by `src/proxy.ts` anyway. |
| `NEXT_PUBLIC_SHOW_COMPS` | `0` | Design-comp switcher. `/comps` is a 404 on www regardless. |
| `NEXT_PUBLIC_GA4_ID` | `G-...` | TS-4980. Loads in Consent Mode v2 (denied until accepted). |
| `NEXT_PUBLIC_POSTHOG_KEY` / `_HOST` | `phc_...` / `https://us.i.posthog.com` | TS-4980. Loads only after consent. |
| `NEXT_PUBLIC_GOOGLE_ADS_ID`, `..._LABEL_*`, `NEXT_PUBLIC_META_PIXEL_ID` | empty at launch | Set when ads start (SL-17). |
| `NEXT_PUBLIC_CONSENT_DEFAULT` | empty (= denied) | |

### Runtime secrets (Phase -> Cloud Run env vars at deploy)

`$PHASE_APP` below is the Phase app that holds Seasonally Living's keys (environment `production`). Names in Phase match the env var names.

| Env var | Source | Needed for |
| --- | --- | --- |
| `BREVO_API_KEY` | Phase | staff and confirmation email (TS-4974) |
| `KIT_API_KEY` | Phase | note list after double opt-in |
| `KIT_TAG_ID` | plain env, optional | tags website signups in Kit |
| `NOTE_SIGNING_SECRET` | Phase (32+ random bytes) | note confirm / unsubscribe links |
| `TWENTY_API_URL`, `TWENTY_API_KEY` | Phase | lead store of record (TS-4997) |
| `SANITY_WRITE_TOKEN`, `CONTENT_APPROVE_SECRET` | Phase | content engine (dark at launch) |
| `LEAD_FROM_EMAIL` | plain env: `Seasonally Living <noreply@seasonallyliving.com>` | sender |
| `LEAD_TO_EMAIL` | plain env: `sales@seasonallyliving.com` | staff inbox |
| `TRUSTED_PROXY_HOPS` | plain env: `0` (Cloud Run serves directly through the domain mapping) | rate-limit client IP |

Add or rotate a secret in the Phase console (or `phase secrets create NAME --app "$PHASE_APP" --env production`, which prompts for the value), then redeploy.

The live service still mounts a few older values from Secret Manager (from before this rule). The deploy below replaces them with Phase values (`--clear-secrets`).

---

## 2. Deploy

From a clean checkout of the commit to release (`main` after Jeramey merges):

```bash
TAG=$(git rev-parse --short HEAD)
IMAGE=us-west1-docker.pkg.dev/tolowa-studio/cloud-run-source-deploy/seasonally-living:$TAG

# Build with the build args (cloudbuild.yaml passes them to docker build)
gcloud builds submit --project=tolowa-studio --region=us-west1 --config=cloudbuild.yaml \
  --substitutions=_TAG=$TAG,_GA4_ID="$GA4_ID",_POSTHOG_KEY="$POSTHOG_KEY"

# HOPS=0: Cloud Run serves directly (run.app or the domain mapping); there is no load balancer.
# phase run puts the Phase secrets in the environment of this one command only; node writes them to a 0600 temp
# file (JSON is valid YAML) so no value ever appears on a command line or in shell history.
phase run --app "$PHASE_APP" --env production -- bash -c '
  set -euo pipefail
  f=$(mktemp); chmod 600 "$f"; trap "rm -f $f" EXIT
  node -e "
    const keys = [\"BREVO_API_KEY\",\"KIT_API_KEY\",\"NOTE_SIGNING_SECRET\",\"TWENTY_API_URL\",\"TWENTY_API_KEY\",\"SANITY_WRITE_TOKEN\",\"CONTENT_APPROVE_SECRET\"];
    const env = { LEAD_FROM_EMAIL: \"Seasonally Living <noreply@seasonallyliving.com>\", LEAD_TO_EMAIL: \"sales@seasonallyliving.com\", TRUSTED_PROXY_HOPS: \"0\" };
    for (const k of keys) if (process.env[k]) env[k] = process.env[k];
    process.stdout.write(JSON.stringify(env));
  " > "$f"
  gcloud run deploy seasonally-living --project=tolowa-studio --region=us-west1 --image="'"$IMAGE"'" \
    --service-account=seasonally-living-runtime@tolowa-studio.iam.gserviceaccount.com \
    --clear-secrets --env-vars-file="$f" \
    --min-instances=0 --max-instances=4 --allow-unauthenticated
'
```

Plain `gcloud builds submit --tag` cannot pass build args, which is why `cloudbuild.yaml` exists. The Dockerfile default already makes `NEXT_PUBLIC_SITE_URL` www, so a forgotten arg can't flip the canonical host.

To deploy without moving traffic (for a check first): add `--no-traffic --tag=candidate`, test `https://candidate---seasonally-living-<hash>.us-west1.run.app`, then `gcloud run services update-traffic seasonally-living --to-latest`.

---

## 3. Post-deploy checks (5 minutes)

Run against www after cutover, or against the run.app URL before it (send `Host: www.seasonallyliving.com` with curl to see www behaviour).

```bash
H=https://www.seasonallyliving.com
curl -s $H/api/health                                  # "complete":true, siteUrl is www, revision is the new one
curl -sI $H/ | grep -i x-robots-tag                    # nothing on www (previews say noindex)
curl -s $H/hot-tubs | grep -o '<link rel="canonical"[^>]*>'   # https://www.seasonallyliving.com/hot-tubs
curl -s $H/robots.txt                                  # Sitemap: https://www.seasonallyliving.com/sitemap.xml
curl -s $H/sitemap.xml | grep -c '<loc>https://www'    # every <loc> is www; no /journal, /guides, /comps
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' "https://seasonallyliving.com/pools?x=1"   # 301 -> www, query kept
curl -s -o /dev/null -w '%{http_code}\n' $H/comps      # 404
for p in /home /gallery /shop /seasonally-living-remodel-sale /calspas /gas-fireplace; do curl -s -o /dev/null -w "$p %{http_code} %{redirect_url}\n" $H$p; done
```

Then submit **one of each form** and confirm each is a new record in Twenty (`seasonallyLivingLeads`, form type shown) **and** an email at sales@: visit (`/visit`), pre-owned inquiry (a spa page), sell/trade-in (`/pre-owned/sell`), arrival alert (`/pre-owned`), review feedback (`/review`), and a note signup whose confirm link works. Delete the test records afterwards.

---

## 4. Rollback

**App problem** (bad page, broken form): send traffic back to the previous revision. Takes seconds.

```bash
gcloud run revisions list --service=seasonally-living --project=tolowa-studio --region=us-west1 --limit=5
gcloud run services update-traffic seasonally-living --project=tolowa-studio --region=us-west1 --to-revisions=<previous-revision>=100
```

**Domain or TLS problem after cutover**: restore the bunny.net zone export taken at T-2 days (section 6). Only the apex and `www` records change at cutover, so put back exactly:

- apex `A` 198.185.159.144, 198.185.159.145, 198.49.23.145 (Squarespace)
- `www` `CNAME` ext-sq.squarespace.com

TTL is 300 from T-2 days, so the old site is back within about five minutes. Squarespace stays paid for 30 days after cutover for this reason.

---

## 5. Mail from seasonallyliving.com (TS-4974)

**Providers: Brevo for transactional mail, Kit for the newsletter list** (Jake, 2026-12-02). Resend is retired and PR #39 (Postmark) is closed. The site sends through Brevo's API (`src/lib/mail.ts`) and adds confirmed note subscribers to Kit (`src/lib/audience.ts`). A domain whose list lives in Brevo instead can set `AUDIENCE_PROVIDER=brevo` and `BREVO_LIST_ID`.

1. Brevo > Senders, Domains & Dedicated IPs > Domains > Add `seasonallyliving.com`, choose manual DNS setup.
2. Add at bunny.net exactly the records Brevo shows. They are typically:
   - `TXT @` = `brevo-code:...` (ownership; a new TXT value next to the existing SPF, which is **not** edited)
   - `CNAME brevo1._domainkey` and `CNAME brevo2._domainkey` -> `b1/b2.seasonallyliving-com.dkim.brevo.com` (DKIM)
   - `_dmarc`: Brevo only needs one to exist. Keep the existing Workspace record; add `v=DMARC1; p=none; rua=mailto:...` only if there is none.
   These are new names and do not touch the apex MX, SPF or `google._domainkey`. **Adding them is still a live DNS change: Jake's go-ahead first.**
3. Wait for Brevo to show Authenticated. Add `noreply@seasonallyliving.com` as a sender. Save the Brevo API key in Phase as `BREVO_API_KEY`.
4. Kit: save the Kit v4 API key in Phase as `KIT_API_KEY`. If newsletters will be sent from Kit as seasonallyliving.com, authenticate the domain in Kit too (Kit shows its own CNAMEs; same go-ahead rule).
5. Set `LEAD_FROM_EMAIL` and `LEAD_TO_EMAIL` as above, deploy, run the form checks in section 3. `/api/health` shows `"mail":true` once `BREVO_API_KEY` is set.

---

## 6. Custom domain and TLS (TS-4979)

**Cloud Run domain mapping (free; Jake's choice, 2026-12-02).** No load balancer.

Trade-off to plan around: the mapping's certificate is only issued after DNS points at Google, so HTTPS can show a certificate error for roughly 15 to 60 minutes after the switch. Do the cutover at the quietest hour (early morning, a weekday), with TTL already at 300.

### Ahead of cutover (no live DNS change)

```bash
P=tolowa-studio
# The deploying account must be a verified owner of the domain in Search Console (once; it gives a TXT record).
gcloud domains list-user-verified --project=$P
gcloud beta run domain-mappings create --service=seasonally-living --domain=www.seasonallyliving.com --region=us-west1 --project=$P
gcloud beta run domain-mappings create --service=seasonally-living --domain=seasonallyliving.com --region=us-west1 --project=$P
gcloud beta run domain-mappings describe --domain=www.seasonallyliving.com --region=us-west1 --project=$P --format='yaml(status.resourceRecords)'
gcloud beta run domain-mappings describe --domain=seasonallyliving.com --region=us-west1 --project=$P --format='yaml(status.resourceRecords)'
```

Both hosts map to the same service; the app 301s the bare domain to www (`src/proxy.ts`). The describe output lists the records to add at cutover (normally the ones in the table below). The Search Console TXT is a new value and doesn't change how the site resolves, but it is still a DNS edit: Jake's go-ahead.

### Cutover-day records at bunny.net (TS-4982, Jake's go-ahead)

| Name | Type | Before | After |
| --- | --- | --- | --- |
| `@` (apex) | A | 198.185.159.144, 198.185.159.145, 198.49.23.145 | 216.239.32.21, 216.239.34.21, 216.239.36.21, 216.239.38.21 |
| `@` (apex) | AAAA | (none) | 2001:4860:4802:32::15, 2001:4860:4802:34::15, 2001:4860:4802:36::15, 2001:4860:4802:38::15 |
| `www` | CNAME | ext-sq.squarespace.com | ghs.googlehosted.com. |
| MX, SPF, `google._domainkey`, `_dmarc`, Brevo and Kit records | | | **unchanged** |

Use the values the describe command prints if they differ from this table. Then watch `gcloud beta run domain-mappings describe ... --format='value(status.conditions)'` until the certificate is Ready, and run section 3.

T-2 days: export the bunny.net zone and save it with the ticket; drop apex and www TTL to 300.

---

## 7. Analytics and Search Console (TS-4980)

The code is done (TOL-3346): GA4 and PostHog load only when their build args are set, behind the consent banner. Launch needs:

1. **IDs.** Create a GA4 property for www.seasonallyliving.com and/or a PostHog project (the PostHog org currently has only `tolowastudio-web`; a separate `seasonally-living` project keeps the data apart). Pass the IDs as build args (section 2).
2. **Key events.** In GA4 mark `lead_submitted`, `preowned_inquiry`, `call_click` as key events (and `booking_started`, `directions_click`, `newsletter_signup` as secondary).
3. **Baseline.** Export Squarespace Analytics, 12 months by page, before cutover; save with SL-2.
4. **Search Console.** Add a Domain property `seasonallyliving.com`, verify with the TXT record it gives at bunny.net (a new TXT value, not the SPF record). After cutover, submit `https://www.seasonallyliving.com/sitemap.xml`.
5. Test: one visit and one test lead show in GA4 DebugView / PostHog live events.

PR #43 (Meta CAPI + one trackConversion per form) is recommended for merge before ads start; it is not needed for launch.

---

## 8. Monitoring (TS-4978)

`ALERT_EMAIL=... HOST=www.seasonallyliving.com scripts/ops/monitoring.sh` prints the commands; add `APPLY=1` to create them. It sets uptime checks on `/`, `/visit` and `/api/health` (matches `"complete":true`), plus alerts on lead errors, Twenty write errors, 5xx and site-down. Run it with the run.app host before cutover and again with www after.
