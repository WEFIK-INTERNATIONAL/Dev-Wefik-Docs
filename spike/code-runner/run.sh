#!/bin/sh
# usage: ./run.sh <script> <chromium|firefox|webkit> [arguments]     for example: ./run.sh final.mjs webkit
# One browser engine in the Playwright container, capped at 4 processors and 2.8 GB. It has no network and sees this folder only.
set -e
cd "$(dirname "$0")"
[ -d node_modules ] || npm install --ignore-scripts --no-audit --no-fund
[ -d metered ] || node meter.mjs
node make-final.mjs
exec docker run --rm --network none --ipc=host --init --cpus="${CPUS:-4}" --memory="${MEM:-2800m}" --user "$(id -u):$(id -g)" -v "$PWD:/spike" -w /spike -e HOME=/tmp/h \
  mcr.microsoft.com/playwright:v1.66.1-noble sh -c 'mkdir -p /tmp/h; node server.mjs >/tmp/server.log 2>&1 & for i in $(seq 50); do curl -s -o /dev/null http://127.0.0.1:4801/ && break; sleep 0.1; done; node "$@"' -- "$@"
