#!/usr/bin/env bash
source "$(dirname "${BASH_SOURCE[0]}")/common.sh" || exit 1
case "${1:---all}" in --all) kinds=(library app);; --library) kinds=(library);; --app) kinds=(app);; *) fail 'Usage: build.sh [--all|--library|--app]';; esac
[[ "${YK_SEED_AVATARS:-0}" =~ ^[01]$ ]] || fail 'Invalid avatar demo seed flag'
[[ "${YK_SEED_AVATARS:-0}" != 1 || "${YK_UPGRADE:-0}" != 1 ]] || fail 'Avatar demo seed requires a fresh installation'
preflight
mkdir -p "$RELEASE_DIR" || exit 1
# Environment references in generated POMs; build normally requires no server access.
export HELIX_PASSWORD="${HELIX_PASSWORD:-}"
for kind in "${kinds[@]}"; do
 p="$(project_path "$kind")"; parent="$(dirname "$p")"
 if [[ "$kind" == library ]];then group=com.yrell.kanban; artifact=lib; name='Yrell Kanban Library'; isapp=false; skip=false;else group=com.yrell; artifact=kanban; name='Yrell Kanban'; isapp=true; skip=true;fi
 if [[ ! -f "$p/pom.xml" ]];then
  [[ ! -e "$p" ]] || fail "Incomplete SDK tree: $p (rename it before retry)"
  mkdir -p "$parent" || exit 1
  (cd "$parent" && "${MAVEN[@]}" -B org.apache.maven.plugins:maven-archetype-plugin:3.4.1:generate \
   -DarchetypeGroupId=com.bmc.arsys -DarchetypeArtifactId=rx-sdk-archetype-application "-DarchetypeVersion=$SDK_VERSION" -DarchetypeCatalog=local \
   "-DgroupId=$group" "-DartifactId=$artifact" "-Dversion=$VERSION" "-Dpackage=$group.$artifact" "-Dname=$name" "-DisApplication=$isapp" "-DskipUICodeGeneration=$skip" -DinteractiveMode=false) || fail 'Archetype generation failed'
 fi
 python3 "$ROOT/tools/configure-project.py" "$p" "$kind" "$VERSION" "$SDK_VERSION" || fail 'SDK identity/dependency check failed'
 python3 "$ROOT/tools/ensure-sdk-helix-auth.py" "$p/pom.xml" || exit 1
 python3 "$ROOT/tools/pin-aspectj.py" "$p" || fail 'AspectJ POM pin failed'
 python3 "$ROOT/tools/pin-jest-dom.py" "$p" "$kind" || fail 'SDK Jest DOM dependency pin failed'
 if [[ "$kind" == library ]];then
  web="$p/bundle/src/main/webapp"
  previous_lock=""
  for prior in 0.9.53 0.9.52 0.9.51 0.9.50 0.9.49 0.9.48 0.9.47 0.9.46 0.9.45 0.9.44 0.9.43 0.9.42 0.9.41 0.9.40 0.9.39 0.9.38 0.9.37 0.9.36 0.9.35 0.9.34 0.9.33 0.9.32 0.9.31 0.9.30 0.9.29 0.9.28 0.9.27 0.9.26 0.9.25 0.9.24 0.9.23 0.9.22 0.9.21 0.9.20 0.9.19 0.9.18 0.9.17 0.9.16 0.9.15 0.9.14 0.9.13 0.9.12 0.9.11 0.9.10 0.9.9 0.9.8 0.9.7 0.9.6 0.9.5 0.9.4 0.9.3 0.9.2 0.9.1 0.9.0 0.8.10 0.8.9 0.8.8 0.8.7 0.8.6 0.8.5 0.8.4 0.8.3 0.8.2 0.8.1 0.8.0;do
   candidate="$ROOT/.sdk-build/$SDK_TARGET-$prior/library/lib/bundle/src/main/webapp/yarn.lock"
   if [[ -s "$candidate" && ! -L "$candidate" ]];then previous_lock="$candidate";break;fi
  done
  if [[ ! -e "$web/yarn.lock" && -s "$previous_lock" && ! -L "$previous_lock" ]];then
   cp "$previous_lock" "$web/yarn.lock" || fail 'Could not reuse previous SDK yarn.lock'
   info "Reused previous same-SDK yarn.lock as initial dependency resolution"
  fi
  # The full clean build is the bootstrap path from the selected SDK.
  if ! find "$web/libs" -mindepth 4 -maxdepth 4 -name '*.module.ts' -print -quit 2>/dev/null | grep -q .;then
   (cd "$p" && "${MAVEN[@]}" -B clean install) || fail 'SDK frontend bootstrap failed'
  fi
  node "$ROOT/tools/sync-sdk.mjs" "$p" || fail 'Component sync failed'
  dest="$p/package/src/main/definitions"
  mkdir -p "$dest" || exit 1
  cp -a "$ROOT/library/definitions/." "$dest/" || fail 'Library storage definition staging failed'
  rm -f -- "$dest/db/record/YK User Avatar.data" "$dest/db/record/YK User Avatar.options" || fail 'Could not clear previous avatar seed'
  if [[ "${YK_SEED_AVATARS:-0}" == 1 ]];then
   [[ "${YK_UPGRADE:-0}" != 1 ]] || fail 'Avatar demo seed is only allowed on fresh installations'
   cp "$ROOT/app/demo/avatars/YK User Avatar.data" "$ROOT/app/demo/avatars/YK User Avatar.options" "$dest/db/record/" || fail 'Avatar seed staging failed'
  fi
  mapfile -t metadata_files < <(find "$web/libs" -path '*/view-components/yrell-kanban/design/sdk-metadata.ts' -type f)
  [[ "${#metadata_files[@]}" == 1 ]] || fail 'Expected one generated metadata bridge'
  node "$ROOT/tools/resolve-metadata-sdk.cjs" "$web" "${metadata_files[0]}" || fail 'Native metadata SDK exports not verified; no deployment attempted' 
 else
  dest="$p/package/src/main/definitions"
  mkdir -p "$dest" || exit 1
  python3 - "$dest" <<'PY' || fail 'Could not clean app definition staging'
from pathlib import Path
import shutil,sys
p=Path(sys.argv[1]); db=p/"db"
if db.is_symlink():raise SystemExit("Refusing symlink db staging")
if db.exists():shutil.rmtree(db)
PY
  cp -a "$ROOT/app/definitions/." "$dest/" || fail 'App definition staging failed'
  python3 "$ROOT/tools/stage-demo-seeds.py" "$dest" || fail 'Could not stage demo seed files'
 fi
 (cd "$p" && "${MAVEN[@]}" -B clean install) || fail "$kind Maven build failed"
 bundle="$group.$artifact"; zipfile="$p/package/target/$bundle-$VERSION.zip"
 [[ -f "$zipfile" ]] || fail "Expected SDK archive missing: $zipfile"
 python3 "$ROOT/tools/verify-package.py" "$zipfile" "$kind" "$VERSION" || fail 'Package content check failed'
 cp "$zipfile" "$RELEASE_DIR/" || exit 1
 info "Built $RELEASE_DIR/$bundle-$VERSION.zip"
done
info 'BUILD COMPLETE (no deployment)'
