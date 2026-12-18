#!/bin/sh
set -e

# Source Docker environment variables dumped by cron-entrypoint.sh
set -a
# shellcheck source=/dev/null
. /etc/environment
set +a

cd /app
npm run scrape-opinions && npm run upload-opinions
