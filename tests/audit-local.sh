#!/usr/bin/env bash
set -euo pipefail
export NODE_PATH="${FIXTURE_MODULES:-../fixture-tools/node_modules}"
node tests/check-links.cjs
node tests/cover-batch.cjs
node tests/workflow-check.cjs
node tests/workflow-db.cjs
bash tests/run-postgres.sh
node tests/mobile-profile.cjs
npm run typecheck -- --incremental false
git diff --check
