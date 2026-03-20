#!/usr/bin/env bash
# playwright-wrapper.sh — thin wrapper for playwright-cli in E2E scenario scripts
# Usage: source this file at the top of each *.spec.sh scenario:
#   source "$(dirname "$0")/_lib/playwright-wrapper.sh"

set -euo pipefail

# Use globally installed playwright-cli, fall back to npx
_PWCLI_BIN=""
if command -v playwright-cli &>/dev/null; then
  _PWCLI_BIN="playwright-cli"
elif npx --yes @playwright/cli --version &>/dev/null 2>&1; then
  _PWCLI_BIN="npx @playwright/cli"
else
  echo "ERROR: playwright-cli not found. Install it globally: npm install -g @playwright/cli@latest" >&2
  exit 1
fi

# pwcli — invoke playwright-cli, forwarding all arguments
pwcli() {
  $_PWCLI_BIN "$@"
}

export -f pwcli
