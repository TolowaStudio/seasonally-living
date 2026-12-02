# Deploy, launch and rollback runbook

Service `seasonally-living`, GCP project `tolowa-studio`, region `us-west1`. Canonical host **https://www.seasonallyliving.com**; the bare domain 301s to www in `src/proxy.ts` (nowhere else). DNS is at **bunny.net**; mail is **Google Workspace** (never touch MX, SPF, DKIM or DMARC for Workspace).

Tickets: TS-4974 (mail), TS-4975 (www), TS-4979 (domain and TLS), TS-4980 (analytics), TS-4981 (this runbook), TS-4982 (cutover, **needs Jake's go-ahead**).

---

## 1. Build args and runtime secrets

`NEXT_PUBLIC_*` values are baked in at **build** time, so they are Docker build args. Everything else is a **runtime** env var, mounted from Secret Manager. No value is ever committed.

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

### Runtime secrets (Secret Manager -> Cloud Run `--set-secrets`)

| Env var | Secret Manager name | Needed for |
| --- | --- | --- |
| `RESEND_API_KEY` | `seasonally-living-resend-api-key` (exists; preview used Klarity's key, replace with a key for the seasonallyliving.com domain) | staff and confirmation email (TS-4974) |
| `RESEND_AUDIENCE_ID` | `seasonally-living-resend-audience-id` | note list after double opt-in |
| `NOTE_SIGNING_SECRET` | `seasonally-living-note-signing-secret` | note confirm / unsubscribe links. 32+ random bytes |
| `TWENTY_API_URL` | `seasonally-living-twenty-api-url` | lead store of record (TS-4997) |
| `TWENTY_API_KEY` | `seasonally-living-twenty-api-key` | lead store of record (TS-4997) |
| `LEAD_FROM_EMAIL` | plain env: `Seasonally Living <noreply@seasonallyliving.com>` | sender (the preview used noreply@tolowastudio.com) |
| `LEAD_TO_EMAIL` | plain env: `sales@seasonallyliving.com` | staff inbox (the preview sent to Jake) |
| `TRUSTED_PROXY_HOPS` | plain env: `1` behind the load balancer, `0` on a domain mapping | rate-limit client IP |
| `CONTENT_APPROVE_SECRET`, `SANITY_WRITE_TOKEN` | existing | content engine (dark at launch) |

Create a missing secret (value from stdin, never on the command line):

```bash
printf '%s' "$VALUE" | gcloud secrets create seasonally-living-twenty-api-key --project=tolowa-studio --data-file=-
gcloud secrets add-iam-policy-binding seasonally-living-twenty-api-key --project=tolowa-studio \
  --member=serviceAccount:seasonally-living-runtime@tolowa-studio.iam.gserviceaccount.com --role=roles/secretmanager.secretAccessor
```

---

## 2. Deploy

From a clean checkout of the commit to release (`main` after Jeramey merges):

```bash
TAG=$(git rev-parse --short HEAD)
IMAGE=us-west1-docker.pkg.dev/tolowa-studio/cloud-run-source-deploy/seasonally-living:$TAG

# Build with the build args (cloudbuild.yaml passes them to docker build)
gcloud builds submit --project=tolowa-studio --region=us-west1 --config=cloudbuild.yaml \
  --substitutions=_TAG=$TAG,_GA4_ID="$GA4_ID",_POSTHOG_KEY="$POSTHOG_KEY"

# HOPS=0 while Cloud Run serves directly (run.app or a domain mapping); 1 once the load balancer is in front.
gcloud run deploy seasonally-living --project=tolowa-studio --region=us-west1 --image="$IMAGE" \
  --service-account=seasonally-living-runtime@tolowa-studio.iam.gserviceaccount.com \
  --set-secrets=RESEND_API_KEY=seasonally-living-resend-api-key:latest,RESEND_AUDIENCE_ID=seasonally-living-resend-audience-id:latest,NOTE_SIGNING_SECRET=seasonally-living-note-signing-secret:latest,TWENTY_API_URL=seasonally-living-twenty-api-url:latest,TWENTY_API_KEY=seasonally-living-twenty-api-key:latest \
  --set-env-vars=LEAD_FROM_EMAIL="Seasonally Living <noreply@seasonallyliving.com>",LEAD_TO_EMAIL=sales@seasonallyliving.com,TRUSTED_PROXY_HOPS=$HOPS \
  --min-instances=0 --max-instances=4 --allow-unauthenticated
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

**Provider: Resend** (Jeramey's decision register, 2026-10-18; Resend is also the note list). PR #39 (Postmark) is recommended for close.

1. Resend dashboard > Domains > Add `seasonallyliving.com`, region us-east-1. Use the **`send` subdomain** for the return path (Resend's default), so the root SPF record that Google Workspace uses is never edited.
2. Add at bunny.net exactly the records Resend shows. They are typically:
   - `TXT resend._domainkey` = `p=...` (DKIM)
   - `MX send` = `feedback-smtp.us-east-1.amazonses.com` priority 10
   - `TXT send` = `v=spf1 include:amazonses.com ~all`
   These are new names and do not touch the apex MX, SPF, `google._domainkey` or `_dmarc`. **Adding them is still a live DNS change: Jake's go-ahead first.**
3. Wait for Resend to show Verified. Create an API key scoped to sending from this domain; store it as `seasonally-living-resend-api-key` (new version).
4. Set `LEAD_FROM_EMAIL` and `LEAD_TO_EMAIL` as above, deploy, run the form checks in section 3.

DMARC: if `_dmarc` is `p=quarantine` or `p=reject`, Resend's DKIM aligns on the root domain, so mail passes; no change needed.

---

## 6. Custom domain and TLS (TS-4979)

**Recommended: a global external Application Load Balancer with a Certificate Manager certificate authorized by DNS.**

Why: the certificate is issued **before** cutover (DNS authorization works while the domain still points at Squarespace), so there is no 15 to 60 minute HTTPS gap at the switch. A Cloud Run domain mapping only issues its certificate after DNS points at Google, which leaves visitors on a certificate error for that window. Cost: about $18 a month for the forwarding rule. If that is not worth it, the domain mapping works at $0; do the cutover at the quietest hour and accept the gap. **Jake picks.**

### Load balancer setup (no live DNS change until the last step)

```bash
P=tolowa-studio
gcloud certificate-manager dns-authorizations create sl-www --domain=www.seasonallyliving.com --project=$P
gcloud certificate-manager dns-authorizations create sl-apex --domain=seasonallyliving.com --project=$P
gcloud certificate-manager dns-authorizations describe sl-www --project=$P --format='value(dnsResourceRecord)'
gcloud certificate-manager dns-authorizations describe sl-apex --project=$P --format='value(dnsResourceRecord)'
# -> two CNAMEs like _acme-challenge.www.seasonallyliving.com -> <id>.authorize.certificatemanager.goog.
#    Add both at bunny.net ahead of time (new names; they don't change how the site resolves).

gcloud certificate-manager certificates create sl-cert --domains=www.seasonallyliving.com,seasonallyliving.com \
  --dns-authorizations=sl-www,sl-apex --project=$P
gcloud certificate-manager maps create sl-map --project=$P
gcloud certificate-manager maps entries create sl-www --map=sl-map --hostname=www.seasonallyliving.com --certificates=sl-cert --project=$P
gcloud certificate-manager maps entries create sl-apex --map=sl-map --hostname=seasonallyliving.com --certificates=sl-cert --project=$P

gcloud compute network-endpoint-groups create sl-neg --region=us-west1 --network-endpoint-type=serverless --cloud-run-service=seasonally-living --project=$P
gcloud compute backend-services create sl-backend --global --load-balancing-scheme=EXTERNAL_MANAGED --project=$P
gcloud compute backend-services add-backend sl-backend --global --network-endpoint-group=sl-neg --network-endpoint-group-region=us-west1 --project=$P
gcloud compute url-maps create sl-urlmap --default-service=sl-backend --global --project=$P
gcloud compute target-https-proxies create sl-https --url-map=sl-urlmap --certificate-map=sl-map --global --project=$P
gcloud compute addresses create sl-ip --global --ip-version=IPV4 --project=$P
gcloud compute forwarding-rules create sl-https-rule --global --load-balancing-scheme=EXTERNAL_MANAGED \
  --address=sl-ip --target-https-proxy=sl-https --ports=443 --project=$P
# HTTP -> HTTPS
gcloud compute url-maps import sl-http-redirect --global --project=$P --source=/dev/stdin <<'YAML'
name: sl-http-redirect
defaultUrlRedirect: { httpsRedirect: true, redirectResponseCode: MOVED_PERMANENTLY_DEFAULT }
YAML
gcloud compute target-http-proxies create sl-http --url-map=sl-http-redirect --global --project=$P
gcloud compute forwarding-rules create sl-http-rule --global --load-balancing-scheme=EXTERNAL_MANAGED --address=sl-ip --target-http-proxy=sl-http --ports=80 --project=$P

gcloud compute addresses describe sl-ip --global --project=$P --format='value(address)'   # LB_IP
gcloud certificate-manager certificates describe sl-cert --project=$P --format='value(managed.state)'  # wait for ACTIVE
```

Then restrict the service to the load balancer: `gcloud run services update seasonally-living --ingress=internal-and-cloud-load-balancing` (after cutover, so run.app checks still work before it) and set `TRUSTED_PROXY_HOPS=1`.

### Cutover-day records at bunny.net (TS-4982, Jake's go-ahead)

| Name | Type | Before | After |
| --- | --- | --- | --- |
| `@` (apex) | A | 198.185.159.144, 198.185.159.145, 198.49.23.145 | `LB_IP` (only) |
| `www` | CNAME -> A | ext-sq.squarespace.com | delete the CNAME, add A `LB_IP` |
| `_acme-challenge.www`, `_acme-challenge` | CNAME | (added ahead) | unchanged |
| MX, SPF, `google._domainkey`, `_dmarc`, Resend records | | | **unchanged** |

The bare domain reaches the app and is 301'd to www by `src/proxy.ts`, keeping path and query. Nothing else redirects.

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
