#!/usr/bin/env bash

# Mirrors the quality job in .github/workflows/ci.yml (the gate on push/PR).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

run() {
  if [[ -f flake.nix ]] && command -v nix >/dev/null 2>&1; then
    nix develop -c "$@"
  else
    "$@"
  fi
}

step() {
  echo
  echo "==> ci-local: $1"
}

# Content hashes of tracked and untracked (non-ignored) files. Compared before
# and after formatting so a dirty working tree doesn't count as a rewrite.
tree_fingerprint() {
  git ls-files -z --cached --others --exclude-standard \
    | xargs -0 -r sha1sum 2>/dev/null || true
}

step "install dependencies (npm ci)"
run npm ci

step "audit (npm run audit)"
run npm run audit

step "format (npm run fmt)"
before_fmt="$(tree_fingerprint)"
run npm run fmt
after_fmt="$(tree_fingerprint)"
if [[ "$before_fmt" != "$after_fmt" ]]; then
  echo "ci-local: npm run fmt rewrote files; review and commit them:" >&2
  diff <(echo "$before_fmt") <(echo "$after_fmt") \
    | awk '/^>/ { print "  " $3 }' >&2
  exit 1
fi

step "lint (npm run lint)"
run npm run lint

step "typecheck (npm run check)"
run npm run check

step "test (npm test)"
run npm test

if [[ "${CI_LOCAL_DOCKER:-}" == "1" ]]; then
  step "docker build (Release workflow on main)"
  docker build \
    --build-arg "GIT_COMMIT=$(git rev-parse HEAD 2>/dev/null || echo unknown)" \
    -t scotus-helper:local \
    .
fi

echo
echo "ci-local: all checks passed"
