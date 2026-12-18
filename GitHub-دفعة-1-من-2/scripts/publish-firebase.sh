#!/usr/bin/env bash
set -euo pipefail

project=${FIREBASE_PROJECT_ID:-}
backend=${FIREBASE_BACKEND_ID:-yalla-bramaga}
commit=${GITHUB_SHA:-}

if [[ ! "$project" =~ ^[a-z][a-z0-9-]{4,28}[a-z0-9]$ || ! "$backend" =~ ^[a-z][a-z0-9-]{1,28}[a-z0-9]$ || ! "$commit" =~ ^[0-9a-f]{40}$ ]]; then
  echo '::error::Check the Firebase project ID and backend ID, and run the workflow from main.'
  exit 1
fi

firebase=(npx --yes firebase-tools@16.0.0)
args=(--project "$project" --non-interactive)
"${firebase[@]}" apphosting:rollouts:create "$backend" --git-commit "$commit" --force "${args[@]}"

backend_json=$("${firebase[@]}" apphosting:backends:get "$backend" "${args[@]}" --json)
uri=$(jq -er '.result.uri | strings | select(length > 0)' <<<"$backend_json")
site="https://${uri#https://}"
site=${site%/}
if [[ ! "$site" =~ ^https://[a-zA-Z0-9.-]+\.hosted\.app$ ]]; then
  echo '::error::App Hosting did not return a valid hosted.app URL. Check the rollout in Firebase Console.'
  exit 1
fi

if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
  printf '### Firebase App Hosting\n\n- Website: <%s>\n- Rollouts: <https://console.firebase.google.com/project/%s/apphosting>\n' "$site" "$project" >> "$GITHUB_STEP_SUMMARY"
fi

# The first rollout can need a short delay for HTTPS and traffic to become ready.
for ((attempt=1; attempt<=15; attempt++)); do
  if curl --silent --fail --connect-timeout 4 --max-time 12 "$site/api/health" | jq -e '.ok == true' >/dev/null; then
    printf 'Published and verified: %s\n' "$site"
    exit 0
  fi
  sleep 6
done

echo '::error::Rollout completed but the app health check did not pass. Confirm the default Firestore database is ready, then check the Firebase App Hosting logs.'
exit 1
