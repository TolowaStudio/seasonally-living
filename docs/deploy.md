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
| `NEXT_PUBLIC_POSTHOG_KEY` / `_HOST` | `phc_...` / `https://us.i.posthog.com` | TS-4980. On by default; off after No thanks (SL-137). |
| `NEXT_PUBLIC_GOOGLE_ADS_ID`, `..._LABEL_*`, `NEXT_PUBLIC_META_PIXEL_ID` | empty at launch | Set when ads start (SL-17). |
| `NEXT_PUBLIC_CONSENT_DEFAULT` | empty (= denied) | |

### Runtime secrets (loaded from Phase when the container starts, TS-5174)

Secret values are **not** stored in the Cloud Run revision. Plain env vars on a revision can be read by anyone with
`run.services.get` (`gcloud run services describe --format=json`), so the image starts through `docker/boot.mjs`. That
script reads each secret from Phase over the REST API, puts it in the server process's env, drops the Phase token, and
then starts `server.js`. It logs one `phase.boot` line listing **names** that loaded or are missing, never values. A key
that fails to load is left unset, so `/api/health` shows that check as false.

The revision holds only two Phase settings:

| Env var | What it is |
| --- | --- |
| `PHASE_SERVICE_TOKEN` | A **read-only** Phase service-account token that can read only the apps below. Revoking it in Phase cuts the site off from every key at once. Stored in Phase as `seasonally-living-boot-token` in the site's own app `seasonally-living` (Production), which holds only the keys below. |
| `PHASE_SECRET_MAP` | JSON naming where each secret lives, with no values: `[{"name":"BREVO_API_KEY","app_id":"<uuid>","env":"Production","path":"/","key":"brevo-api-key"}, ...]` |

Current map (Phase key names differ from the env var names):

| Env var | Phase app / env / path | Phase key | Needed for |
| --- | --- | --- | --- |
| `BREVO_API_KEY` | seasonally-living / Production / `/` (copied from shop) | `brevo-api-key` | staff and confirmation email (TS-4974) |
| `TWENTY_API_URL` | seasonally-living / Production / `/` (copied from shop) | `motion-twenty-crm-api-url` | lead store of record (TS-4997): the shared Twenty instance |
| `TWENTY_API_KEY` | seasonally-living / Production / `/` (copied from shop) | `seasonally-living-twenty-api-key` | the client's own Twenty workspace (SL-139); see the cutover below |
| `SANITY_WRITE_TOKEN` | seasonally-living / Production / `/` (copied from shop) | `seasonally-living-sanity-write-token` | content engine |
| `NOTE_SIGNING_SECRET` | seasonally-living / Production / `/` (copied from gcp-tolowa-studio `/gcp`) | `seasonally-living-note-signing-secret` | note confirm / unsubscribe links |
| `KIT_API_KEY` | seasonally-living / Production / `/` (copied from shop) | `KIT_API_KEY` | newsletter list (SL-147) |
| `CONTENT_APPROVE_SECRET` | add when it exists in Phase (TS-5173) | | |

Plain (non-secret) env, set on the revision:

| Env var | Value |
| --- | --- |
| `LEAD_FROM_EMAIL` | `Seasonally Living <noreply@seasonallyliving.com>` (until Brevo verifies the domain, TS-5172: the verified Tolowa sender) |
| `LEAD_TO_EMAIL` | `sales@seasonallyliving.com` |
| `KIT_TAG_ID` | optional; tags website signups in Kit |
| `TRUSTED_PROXY_HOPS` | `0` (Cloud Run serves directly through the domain mapping) |

### One-time cutover to the client's Twenty workspace (SL-139)

The app refuses any Twenty key that is not the Seasonally Living workspace's, so the new code and the new map entry must ship together. Releasing the new code with the old `phase-secret-map.json` shows `"crm":false` on the candidate's `/api/health`: do not move traffic.

Run the two scripts with `TWENTY_API_URL` and `TWENTY_API_KEY` (the client key, Phase `shop` / `seasonally-living-twenty-api-key`) set; the migration also needs `TWENTY_SOURCE_API_KEY` (the old Tolowa key, `motion-twenty-crm-api-token`). Both are dry runs without `--apply`.

1. Note the revision serving now (rollback target).
2. Copy `seasonally-living-twenty-api-key` from Phase app `shop` into app `seasonally-living` (Production, `/`).
3. `node --experimental-strip-types scripts/twenty-add-lead-fields.ts --apply` (safe to re-run).
4. `node --experimental-strip-types scripts/twenty-migrate-leads.ts --apply` must end `count check passed`.
5. Point `TWENTY_API_KEY` in the release machine's `phase-secret-map.json` at `seasonally-living-twenty-api-key`, then deploy as in section 2 and move traffic.
6. Run the migration again with `--apply`: it picks up leads the old revision wrote between steps 4 and 5.
7. Submit a test lead on the live form. It must appear in the client workspace and not in the Tolowa one. Delete it.

Rollback: send traffic back to the revision from step 1 (old code and old key). If later releases make that revision too old, revert the SL-139 pull request, point the map entry back to `motion-twenty-crm-api-token` and redeploy. Either way, leads written to the client workspace stay there. The old leads are copied, not moved, so nothing needs restoring.

To rotate a key: change it in Phase, then start new instances (deploy the same image again, or any redeploy). No
value is copied into Cloud Run. Never run `gcloud run services describe` with `--format=json` or `yaml` without filtering
out env values.

---

## 2. Deploy

From a clean checkout of the commit to release (`main` after Jeramey merges):

```bash
TAG=$(git rev-parse --short HEAD)
IMAGE=us-west1-docker.pkg.dev/tolowa-studio/cloud-run-source-deploy/seasonally-living:$TAG

# Build with the build args (cloudbuild.yaml passes them to docker build)
gcloud builds submit --project=tolowa-studio --region=us-west1 --config=cloudbuild.yaml \
  --substitutions=_TAG=$TAG,_POSTHOG_KEY="$POSTHOG_KEY",_GOOGLE_SITE_VERIFICATION="$GOOGLE_SITE_VERIFICATION"

# HOPS=0: Cloud Run serves directly (run.app or the domain mapping); there is no load balancer.
# phase run puts the boot token in the environment of this one command only; node writes the env file (0600) so no
# value appears on a command line or in shell history. --env-vars-file replaces ALL env vars, which is what removes any
# older plain secret values from the revision. PHASE_SECRET_MAP holds no secrets; copy phase-secret-map.example.json to phase-secret-map.json and fill in the app ids (not secret).
phase run --app seasonally-living --env production -- bash -c '
  set -euo pipefail
  f=$(mktemp); chmod 600 "$f"; trap "rm -f $f" EXIT
  node -e "
    const fs = require(\"fs\");
    const env = { LEAD_FROM_EMAIL: \"Seasonally Living <noreply@seasonallyliving.com>\", LEAD_TO_EMAIL: \"sales@seasonallyliving.com\", TRUSTED_PROXY_HOPS: \"0\" };
    env.PHASE_SERVICE_TOKEN = process.env[\"SEASONALLY-LIVING-BOOT-TOKEN\"] || process.env.SEASONALLY_LIVING_BOOT_TOKEN;
    if (!env.PHASE_SERVICE_TOKEN) throw new Error(\"boot token missing from Phase\");
    env.PHASE_SECRET_MAP = JSON.stringify(JSON.parse(fs.readFileSync(\"phase-secret-map.json\", \"utf8\")));
    process.stdout.write(JSON.stringify(env));
  " > "$f"
  gcloud run deploy seasonally-living --project=tolowa-studio --region=us-west1 --image="'"$IMAGE"'" \
    --service-account=seasonally-living-runtime@tolowa-studio.iam.gserviceaccount.com \
    --clear-secrets --env-vars-file="$f" \
    --min-instances=0 --max-instances=4 --allow-unauthenticated --no-traffic --tag=candidate
'
```

Plain `gcloud builds submit --tag` cannot pass build args, which is why `cloudbuild.yaml` exists. The Dockerfile default already makes `NEXT_PUBLIC_SITE_URL` www, so a forgotten arg can't flip the canonical host.

Before the first release that includes SL-147: confirm `KIT_API_KEY` is in Phase app `seasonally-living` (Production, `/`), copying it from `shop` if not (the boot token cannot read `shop`), and add its entry from `phase-secret-map.example.json` to the release machine's `phase-secret-map.json`. Without both, the candidate shows `"list":false` and reads incomplete.

The deploy above never moves traffic. Check `https://candidate---seasonally-living-<hash>.us-west1.run.app/api/health`: it must say `"complete":true` and name the new revision. Check the revision's `phase.boot` log line too: `missing` and `mapErrors` must both be empty. Then pin traffic **by name**: `gcloud run services update-traffic seasonally-living --to-revisions=<new-revision>=100`.

Cloud Run gotchas (2026-12-03): a revision deployed with `--no-traffic` and **no** tag never starts, so it never becomes "latest ready". Prefer pinning by name over `--to-latest`. To add a tag, use `update-traffic --update-tags`; `--set-tags` replaces every existing tag.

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
5. Set `LEAD_FROM_EMAIL` and `LEAD_TO_EMAIL` as above, deploy, run the form checks in section 3. `/api/health` shows `"mail":true` once `BREVO_API_KEY` is set, and `"list":true` with `"listProvider":"kit"` once `KIT_API_KEY` is (or `"brevo"` with `AUDIENCE_PROVIDER=brevo`, `BREVO_API_KEY` and `BREVO_LIST_ID`).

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

The code is done (TOL-3346): GA4 and PostHog load only when their build args are set. PostHog is on unless the visitor picks No thanks; GA4 cookies wait for Accept. Launch needs:

1. **IDs.** Create a GA4 property for www.seasonallyliving.com and/or a PostHog project (the PostHog org currently has only `tolowastudio-web`; a separate `seasonally-living` project keeps the data apart). Pass the IDs as build args (section 2).
2. **Key events.** In GA4 mark `lead_submitted`, `preowned_inquiry`, `call_click` as key events (and `booking_started`, `directions_click`, `newsletter_signup` as secondary).
3. **Baseline.** Export Squarespace Analytics, 12 months by page, before cutover; save with SL-2.
4. **Search Console.** Add a Domain property `seasonallyliving.com`, verify with the TXT record it gives at bunny.net (a new TXT value, not the SPF record). After cutover, submit `https://www.seasonallyliving.com/sitemap.xml`.
5. Test: one visit and one test lead show in GA4 DebugView / PostHog live events.

PR #43 (Meta CAPI + one trackConversion per form) is recommended for merge before ads start; it is not needed for launch.

---

## 8. Monitoring (TS-4978)

`ALERT_EMAIL=... HOST=www.seasonallyliving.com scripts/ops/monitoring.sh` prints the commands; add `APPLY=1` to create them. It sets uptime checks on `/`, `/visit` and `/api/health` (matches `"complete":true`), plus alerts on lead errors, Twenty write errors, 5xx and site-down. Run it with the run.app host before cutover and again with www after.
