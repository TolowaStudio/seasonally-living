#!/usr/bin/env bash
# TS-4978: uptime checks and alerts for the Seasonally Living site (GCP project tolowa-studio).
# Prints every gcloud command; nothing changes unless APPLY=1.
#
#   ALERT_EMAIL=jake@example.com HOST=www.seasonallyliving.com scripts/ops/monitoring.sh          # dry run
#   ALERT_EMAIL=jake@example.com HOST=www.seasonallyliving.com APPLY=1 scripts/ops/monitoring.sh  # create
#
# Before cutover, run it with HOST set to the run.app host to watch the preview; re-run with www after.
# What it creates (all names start with "seasonally-living"):
#   - email notification channel to ALERT_EMAIL
#   - uptime checks: /  and /visit (status 200), /api/health (body contains "complete":true)
#   - log-based metrics: lead errors (lead.error, lead.mail_error), lead store errors (lead.store_error)
#   - alert policies: any uptime check failing, any lead error, any store error, 5xx from the service
set -euo pipefail
PROJECT="${PROJECT:-tolowa-studio}"
SERVICE="${SERVICE:-seasonally-living}"
HOST="${HOST:?set HOST, e.g. www.seasonallyliving.com}"
ALERT_EMAIL="${ALERT_EMAIL:?set ALERT_EMAIL (who gets paged)}"
APPLY="${APPLY:-0}"

run() { echo "+ $*"; if [ "$APPLY" = "1" ]; then "$@"; fi; }

# 1. Notification channel
run gcloud beta monitoring channels create --project="$PROJECT" \
  --display-name="seasonally-living alerts" --type=email --channel-labels=email_address="$ALERT_EMAIL"
CHANNEL="${CHANNEL:-$( [ "$APPLY" = "1" ] && gcloud beta monitoring channels list --project="$PROJECT" --filter='displayName="seasonally-living alerts"' --format='value(name)' | head -1 || echo projects/$PROJECT/notificationChannels/CHANNEL_ID)}"

# 2. Uptime checks
for path in / /visit; do
  slug=$(echo "$path" | tr '/' '-' | sed 's/^-$/-home/')
  run gcloud monitoring uptime create "seasonally-living$slug" --project="$PROJECT" \
    --resource-type=uptime-url --resource-labels=host="$HOST",project_id="$PROJECT" \
    --path="$path" --protocol=https --period=5 --timeout=10 --status-codes=200
done
run gcloud monitoring uptime create "seasonally-living-health" --project="$PROJECT" \
  --resource-type=uptime-url --resource-labels=host="$HOST",project_id="$PROJECT" \
  --path=/api/health --protocol=https --period=5 --timeout=10 \
  --matcher-content='"complete":true' --matcher-type=contains-string

# 3. Log-based metrics (the route logs one JSON line per event)
BASE="resource.type=\"cloud_run_revision\" AND resource.labels.service_name=\"$SERVICE\""
run gcloud logging metrics create seasonally-living-lead-errors --project="$PROJECT" \
  --description="Lead form errors (TS-4978)" \
  --log-filter="$BASE AND (jsonPayload.event=\"lead.error\" OR jsonPayload.event=\"lead.mail_error\" OR textPayload:\"\\\"event\\\":\\\"lead.error\\\"\" OR textPayload:\"\\\"event\\\":\\\"lead.mail_error\\\"\")"
run gcloud logging metrics create seasonally-living-lead-store-errors --project="$PROJECT" \
  --description="Twenty lead-store write failures (TS-4997)" \
  --log-filter="$BASE AND (jsonPayload.event=\"lead.store_error\" OR textPayload:\"\\\"event\\\":\\\"lead.store_error\\\"\")"

# 4. Alert policies
policy() { # name, filter, comparison threshold, duration
  local file; file=$(mktemp)
  cat > "$file" <<JSON
{
  "displayName": "$1",
  "combiner": "OR",
  "notificationChannels": ["$CHANNEL"],
  "conditions": [{
    "displayName": "$1",
    "conditionThreshold": {
      "filter": "$2",
      "comparison": "COMPARISON_GT",
      "thresholdValue": $3,
      "duration": "$4",
      "aggregations": [{ "alignmentPeriod": "300s", "perSeriesAligner": "${5:-ALIGN_SUM}" }]
    }
  }],
  "alertStrategy": { "autoClose": "86400s" }
}
JSON
  echo "  (policy file: $file)"
  run gcloud alpha monitoring policies create --project="$PROJECT" --policy-from-file="$file"
}
policy "seasonally-living: lead form error" 'metric.type=\"logging.googleapis.com/user/seasonally-living-lead-errors\" AND resource.type=\"cloud_run_revision\"' 0 0s
policy "seasonally-living: lead not saved in Twenty" 'metric.type=\"logging.googleapis.com/user/seasonally-living-lead-store-errors\" AND resource.type=\"cloud_run_revision\"' 0 0s
policy "seasonally-living: 5xx responses" "metric.type=\\\"run.googleapis.com/request_count\\\" AND resource.type=\\\"cloud_run_revision\\\" AND resource.label.service_name=\\\"$SERVICE\\\" AND metric.label.response_code_class=\\\"5xx\\\"" 2 300s
# Site down: check_passed is a boolean per checker region. Count the regions whose latest result is false, per
# check, and alert when more than one region fails (one region alone is usually a network blip). This is the
# same shape as Cloud Monitoring's own uptime alert; a plain "check_passed > 1" can never fire.
down=$(mktemp)
cat > "$down" <<JSON
{
  "displayName": "seasonally-living: site down",
  "combiner": "OR",
  "notificationChannels": ["$CHANNEL"],
  "conditions": [{
    "displayName": "seasonally-living: site down",
    "conditionThreshold": {
      "filter": "metric.type=\"monitoring.googleapis.com/uptime_check/check_passed\" AND resource.type=\"uptime_url\" AND resource.label.host=\"$HOST\"",
      "comparison": "COMPARISON_GT",
      "thresholdValue": 1,
      "duration": "60s",
      "aggregations": [{
        "alignmentPeriod": "1200s",
        "perSeriesAligner": "ALIGN_NEXT_OLDER",
        "crossSeriesReducer": "REDUCE_COUNT_FALSE",
        "groupByFields": ["metric.label.check_id"]
      }]
    }
  }],
  "alertStrategy": { "autoClose": "86400s" }
}
JSON
echo "  (policy file: $down)"
run gcloud alpha monitoring policies create --project="$PROJECT" --policy-from-file="$down"

echo
echo "Test alert: submit the visit form on $HOST with no BREVO/TWENTY secrets on a test revision, or run:"
echo "  gcloud logging write seasonally-living-test '{\"event\":\"lead.error\",\"code\":\"test\"}' --payload-type=json --project=$PROJECT"
echo "(the metric filter is scoped to the Cloud Run service, so for the end-to-end test use the service itself)."
