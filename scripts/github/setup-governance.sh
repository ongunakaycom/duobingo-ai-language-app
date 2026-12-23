#!/usr/bin/env bash
# Enterprise governance setup for ongunakaycom/duobingo-ai-language-app.
#
# Idempotently:
#   1. Verifies gh auth (repo / admin:repo_hook) for the target repository.
#   2. Updates repository metadata (description, homepage URL, SEO/GEO topics).
#   3. Enables PR hygiene settings (delete_branch_on_merge, squash merge, auto merge).
#   4. Creates or updates the `main-enterprise-protection` Repository Ruleset
#      from scripts/github/ruleset-main.json.
#   5. Prints active rulesets for verification.
#
# Usage: ./scripts/github/setup-governance.sh
set -euo pipefail

OWNER="ongunakaycom"
REPO="duobingo-ai-language-app"
HOMEPAGE="https://duobingo-is-a-duolingo-inspired-web-application.vercel.app"
TOPICS="ai,language-learning,vue3,vite,nodejs,groq,mongodb-atlas,vector-search,serverless,vercel,devsecops,agent-ready"
RULESET_FILE="scripts/github/ruleset-main.json"
RULESET_NAME="main-enterprise-protection"

REPO_FULL="${OWNER}/${REPO}"

echo "==> [1/5] Verifying GitHub CLI authentication and permissions..."
if ! gh auth status --hostname github.com >/dev/null 2>&1; then
  echo "ERROR: gh CLI is not authenticated. Run: gh auth login" >&2
  exit 1
fi

ACTIVE_USER="$(gh api user --jq '.login')"
if [ "${ACTIVE_USER}" != "${OWNER}" ]; then
  echo "ERROR: authenticated as '${ACTIVE_USER}', expected '${OWNER}'" >&2
  exit 1
fi

# Verify the token can administer this repository.
PERMS="$(gh api "repos/${REPO_FULL}" --jq '.permissions')"
CAN_ADMIN="$(echo "${PERMS}" | jq -r '.admin // false')"
CAN_PUSH="$(echo "${PERMS}" | jq -r '.push // false')" 2>/dev/null || true
if [ "${CAN_ADMIN}" != "true" ]; then
  echo "ERROR: token lacks admin permission on ${REPO_FULL}." >&2
  echo "       Grant 'administration:write' scope and retry." >&2
  exit 1
fi
echo "     Authenticated as ${ACTIVE_USER} with admin rights on ${REPO_FULL}."

echo "==> [2/5] Updating repository metadata (description, homepage, topics)..."
DESCRIPTION="Duobingo — AI-Powered Spanish & Language Learning App (Vue 3 + Vite 8 + Node.js 24 serverless). SEO, GEO, and Agent-ready."
gh api -X PATCH "repos/${REPO_FULL}" \
  -f description="${DESCRIPTION}" \
  -f homepage="${HOMEPAGE}" \
  -f allow_update_branch=true \
  -f delete_branch_on_merge=true \
  -f allow_squash_merge=true \
  -f allow_merge_commit=false \
  -f allow_auto_merge=true \
  -f topics="${TOPICS}" >/dev/null

echo "     homepage -> ${HOMEPAGE}"
echo "     topics   -> ${TOPICS}"
echo "     PR hygiene: delete_branch_on_merge=true, allow_squash_merge=true, allow_auto_merge=true"

echo "==> [3/5] Loading ruleset payload from ${RULESET_FILE}..."
if [ ! -f "${RULESET_FILE}" ]; then
  echo "ERROR: ${RULESET_FILE} not found." >&2
  exit 1
fi
RULESET_JSON="$(cat "${RULESET_FILE}")"

echo "==> [4/5] Creating or updating Repository Ruleset '${RULESET_NAME}'..."
EXISTING_ID="$(gh api "repos/${REPO_FULL}/rulesets" --jq \
  '.[] | select(.name == "'"${RULESET_NAME}"'") | .id' 2>/dev/null || true)"

if [ -n "${EXISTING_ID}" ]; then
  echo "     Ruleset exists (id=${EXISTING_ID}); updating via PATCH..."
  echo "${RULESET_JSON}" | gh api -X PATCH "repos/${REPO_FULL}/rulesets/${EXISTING_ID}" \
    --input - \
    -f name="${RULESET_NAME}" \
    -f enforcement=active >/dev/null
  echo "     Ruleset updated."
else
  echo "     Ruleset not found; creating via POST..."
  echo "${RULESET_JSON}" | gh api -X POST "repos/${REPO_FULL}/rulesets" \
    --input - \
    -f name="${RULESET_NAME}" \
    -f enforcement=active >/dev/null
  echo "     Ruleset created."
fi

echo "==> [5/5] Printing active rulesets for verification..."
gh api "repos/${REPO_FULL}/rulesets" --jq '
  .[] | {
    id, name, enforcement, target,
    conditions, rule_types: [.rules[].type],
    bypass_actors: [.bypass_actors[].actor_type + ":" + (.bypass_actors[].actor_id|tostring)]
  }'

echo
echo "Done. Enterprise governance is active on ${REPO_FULL}."
echo "Only repository owner @${OWNER} can approve/merge Pull Requests into main."
