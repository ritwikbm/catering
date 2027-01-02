#!/usr/bin/env bash
set -euo pipefail
export NODE_PATH="${FIXTURE_MODULES:-../fixture-tools/node_modules}"
bin="$(realpath "$NODE_PATH/@embedded-postgres/linux-x64/native/bin")"
dir=$(mktemp -d /tmp/catering-XXXXXXXX)
trap '"$bin/pg_ctl" -D "$dir/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf -- "$dir"' EXIT
export PGPASSWORD=$(node -p "crypto.randomUUID()")
printf '%s\n' "$PGPASSWORD" > "$dir/pw"
export PGPORT=$(node -e "const s=require('net').createServer();s.listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})")
"$bin/initdb" -A scram-sha-256 --pwfile="$dir/pw" -U fixture --no-locale -E UTF8 -D "$dir/data" >/dev/null
"$bin/pg_ctl" -D "$dir/data" -l "$dir/log" -o "-k '' -h 127.0.0.1 -p $PGPORT -c statement_timeout=5000" -w start || { cat "$dir/log"; exit 1; }
node tests/quotation-cycle.cjs "$dir"
