#!/usr/bin/env bash
#
# Print the latest deploy-*.log in DEPLOY_LOG_DIR.
#
# Invoked by: make deploy-log [DEPLOY_LOG_DIR=deploy-logs]

set -euo pipefail

DEPLOY_LOG_DIR="${DEPLOY_LOG_DIR:-deploy-logs}"

shopt -s nullglob
logs=("${DEPLOY_LOG_DIR}"/deploy-*.log)
if [ "${#logs[@]}" -eq 0 ]; then
  echo "No deploy-*.log files found in ${DEPLOY_LOG_DIR}" >&2
  exit 1
fi
latest="${logs[-1]}"

echo "--------------------------------"
echo "Latest deploy log: $latest"
echo "--------------------------------"
echo ""
cat "$latest"
