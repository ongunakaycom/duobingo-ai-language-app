#!/usr/bin/env bash
# Manage repository collaborators for ongunakaycom/duobingo-ai-language-app.
#
# Usage:
#   ./scripts/github/manage-contributors.sh <github_username> [push|triage|maintain]
#
# Permission mapping:
#   push        -> Write access (push feature branches + open Pull Requests) [DEFAULT]
#   triage      -> Triage (label/categorize issues and PRs)
#   maintain    -> Maintain (repository write access, no admin rights)
#
# Admin rights are NEVER assigned: only repository owner @ongunakaycom retains
# owner/merge-to-main authority. All changes enter main via Pull Request.
set -euo pipefail

OWNER="ongunakaycom"
REPO="duobingo-ai-language-app"
REPO_FULL="${OWNER}/${REPO}"
DEFAULT_PERMISSION="push"

if [ $# -lt 1 ]; then
  echo "Usage: $0 <github_username> [push|triage|maintain]" >&2
  echo "       Default permission: ${DEFAULT_PERMISSION}" >&2
  exit 1
fi

USERNAME="$1"
PERMISSION="${2:-${DEFAULT_PERMISSION}}"

case "${PERMISSION}" in
  push|triage|maintain) ;;
  *)
    echo "ERROR: invalid permission '${PERMISSION}'. Use push, triage, or maintain." >&2
    exit 1
    ;;
esac

if [ "${PERMISSION}" = "admin" ] || [ "${USERNAME}" = "${OWNER}" ]; then
  echo "ERROR: admin assignment and owner reassignment are blocked. Only @${OWNER} holds merge-to-main authority." >&2
  exit 1
fi

if ! gh auth status --hostname github.com >/dev/null 2>&1; then
  echo "ERROR: gh CLI is not authenticated. Run: gh auth login" >&2
  exit 1
fi

ACTIVE_USER="$(gh api user --jq '.login')"
if [ "${ACTIVE_USER}" != "${OWNER}" ]; then
  echo "ERROR: authenticated as '${ACTIVE_USER}', expected '${OWNER}' to manage collaborators." >&2
  exit 1
fi

echo "==> Adding/updating collaborator ${USERNAME} with permission '${PERMISSION}' on ${REPO_FULL}..."
gh api --method PUT "repos/${REPO_FULL}/collaborators/${USERNAME}" \
  -f permission="${PERMISSION}" >/dev/null

echo "     Done. ${USERNAME} now has '${PERMISSION}' access (Write = feature branches + PRs)."
echo "     Admin/merge-to-main authority remains exclusively with @${OWNER}."
