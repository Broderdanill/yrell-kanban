#!/usr/bin/env bash
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)" || exit 1
for f in "$ROOT/install.sh" "$ROOT"/tools/*.sh;do bash -n "$f" || exit 1;done
python3 "$ROOT/tests/test_package.py" || exit 1
python3 "$ROOT/tests/test_design_system.py" || exit 1
python3 "$ROOT/tests/test_case_demo.py" || exit 1
python3 "$ROOT/tests/test_hotfix.py" || exit 1
python3 "$ROOT/tests/test_production.py" || exit 1
python3 "$ROOT/tests/test_board_authorization_probe.py" || exit 1
# Use the official SDK installed TypeScript if available; otherwise a local tsc.
source "$ROOT/tools/common.sh" || exit 1
TSC="$(project_path library)/bundle/src/main/webapp/node_modules/.bin/tsc"
if [[ ! -x "$TSC" ]];then
 for candidate in "$ROOT"/.sdk-build/"$SDK_TARGET"-*/library/lib/bundle/src/main/webapp/node_modules/.bin/tsc;do
  if [[ -x "$candidate" ]];then TSC="$candidate";fi
 done
fi
if [[ ! -x "$TSC" ]];then TSC="$(command -v tsc)";fi
if [[ -z "$TSC" ]];then echo '[YK] No local TypeScript compiler. Build library first, then rerun test.sh.';exit 1;fi
TMP="$(mktemp -d)" || exit 1
trap 'rm -rf -- "$TMP"' EXIT
"$TSC" --strict --target ES2022 --module commonjs --lib ES2022,DOM --outDir "$TMP" "$ROOT"/library/src/shared/*.ts || exit 1
node "$ROOT/tests/performance-diagnostics.test.cjs" "$TMP" || exit 1
node "$ROOT/tests/paging-benchmark.test.cjs" "$TMP" || exit 1
node "$ROOT/tests/reorder-geometry.test.cjs" "$TMP" || exit 1
node "$ROOT/tests/card-window.test.cjs" "$TMP" || exit 1
node "$ROOT/tests/server-paging.test.cjs" "$TMP" || exit 1
node "$ROOT/tests/core.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/move-theme.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/personal-storage.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/default-storage.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/area.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/release0923.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/related-values.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/custom-card-roles.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/primary-card-roles.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/bidirectional-relations.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/large-directory.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/assignment-directory.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/mixed-rule-types.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/contextual-status.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/combined-workflow.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/context-navigation.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/presentation.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/display-names-colors.test.cjs" "$TMP" || exit 1
node "$ROOT/tests/tags-performance.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/release098.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/card-actions.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/sections.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/designer-guidance.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/native-mapping.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/ar-mapping.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/regression060.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/ungrouped.test.cjs" "$TMP" "$ROOT" || exit 1
node "$ROOT/tests/sdk-resolver.test.cjs" "$TSC" "$ROOT" || exit 1

# Local structural compile against small mock SDK shapes, not a proprietary SDK build.
mapfile -d '' sources < <(find "$ROOT/library/src" -name '*.ts' -print0)
"$TSC" --strict --target ES2022 --module commonjs --lib ES2022,DOM --experimentalDecorators --rootDir "$ROOT/library/src" --outDir "$TMP/component" "$ROOT/tests/sdk-shape-stubs.d.ts" "${sources[@]}" || exit 1
echo "[YK] Runtime and designer TypeScript structural check PASS (mock SDK shapes)"

node "$ROOT/tests/relation-designer.test.cjs" "$TMP/component" "$ROOT" || exit 1
node "$ROOT/tests/runtime-state.test.cjs" "$TMP/component" "$ROOT" || exit 1
