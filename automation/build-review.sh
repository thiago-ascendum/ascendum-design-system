#!/usr/bin/env bash
set -euo pipefail
: "${RUNNER_TEMP:?}" "${GITHUB_OUTPUT:?}"
cp "$RUNNER_TEMP/figma-snapshot.json" build/ds-snapshot.json
node automation/verify-brand.mjs
GATE=ok
# Removed first, so a crash in 02_build.py cannot pass for "nothing changed".
rm build/tokens.json
python3 pipeline/02_build.py build/ds-snapshot.json governance build > "$RUNNER_TEMP/gate.txt" || GATE=red
test -s build/tokens.json
python3 pipeline/04_catalogue.py build/ds-snapshot.json build > /dev/null
python3 pipeline/05_breaking.py build/before/ds-snapshot.json build/ds-snapshot.json build/breaking.json governance/accepted-breaking.json > "$RUNNER_TEMP/breaking.txt" || GATE=red
python3 pipeline/06_changes.py build/before/ds-snapshot.json build/ds-snapshot.json build > /dev/null
python3 pipeline/06_code_checks.py build/tokens.css src/components > /dev/null || GATE=red
python3 pipeline/07_props_mirror.py build/components.json src/components governance/props-mirror.json > "$RUNNER_TEMP/mirror.txt" || GATE=red
python3 pipeline/09_migrate.py build/before/ds-snapshot.json build/ds-snapshot.json governance/accepted-breaking.json build > /dev/null
node pipeline/tests/migrate_sim.mjs build/before/ds-snapshot.json build/ds-snapshot.json build/migrate.figma.js > /dev/null || GATE=red
python3 pipeline/03_compare.py build/before/report.json build/report.json build/compare.js > /dev/null
python3 pipeline/token_diff.py "$RUNNER_TEMP/previous-snapshot.json" build/ds-snapshot.json > "$RUNNER_TEMP/diff.md"
echo "gate=$GATE" >> "$GITHUB_OUTPUT"
test "$GATE" = ok || { echo "Review failed. No proposal created."; exit 1; }
