#!/usr/bin/env bash
source "$(dirname "${BASH_SOURCE[0]}")/common.sh" || exit 1
usage(){ echo 'Usage: deploy.sh [--all|--library|--app] [--first-deploy|--upgrade|--existing|--manual] [--built] [--trace] [--reactor]'; }
selection=--all; mode=; built=no; trace=no; reactor=no
for arg in "$@"; do
 case "$arg" in
 --all|--library|--app) selection="$arg";;
 --first-deploy|--upgrade|--existing|--manual) [[ -z "$mode" ]] || fail 'Select exactly one deploy mode'; mode="$arg";;
 --built) built=yes;; --trace) trace=yes;; --reactor) reactor=yes;;
 -h|--help) usage;exit 0;; *) usage;fail "Unknown option: $arg";; esac
done
case "$selection" in --all) kinds=(library app);; --library) kinds=(library);; --app) kinds=(app);; esac
[[ -n "$mode" ]] || { usage; fail 'Choose explicit deploy mode'; }
[[ "$mode" != --existing || "$built" != yes ]] || fail '--existing must export and rebuild definitions; --built not allowed'
[[ "$trace" != yes || "$mode" != --manual ]] || fail '--trace is for automated deployment'
if [[ "$mode" == --upgrade ]];then
 [[ "$built" != yes ]] || fail '--built not allowed for upgrade'
 export YK_UPGRADE=1
 reactor=yes
else
 export YK_UPGRADE=0
fi
if [[ "${YK_SEED_CASE_DELTA:-0}" != 0 ]];then fail 'Clean 0.9.18 does not support delta seed; use first-deploy with full data';fi
if [[ "$SDK_TARGET" == 26.2.01 && "$mode" != --manual ]];then fail 'SDK 26.2.01 is ZIP-only; use build.sh --all';fi
if [[ "$selection" != --library && "$mode" == --existing ]];then fail 'App --existing export mode is not supported';fi
if [[ "$selection" != --library && "$mode" == --upgrade ]];then
 [[ "${YK_COMPATIBLE_APP_UPGRADE:-0}" == 1 ]] || fail 'App upgrade requires YK_COMPATIBLE_APP_UPGRADE=1 after verifying the installed compatible 0.9.17 demo schema and backing up the server'
 [[ "${YK_SEED_CASE_DEMO:-0}" == 0 && "${YK_SEED_AVATARS:-0}" == 0 ]] || fail 'Application upgrade must not import demo seeds'
fi
preflight
# Build before password prompt, then validate the actual artifacts.
unset HELIX_PASSWORD
if [[ "$built" != yes ]];then bash "$ROOT/tools/build.sh" "$selection" || fail 'Pre-deploy build failed; nothing deployed';fi
bundle_id(){ [[ "$1" == library ]] && echo com.yrell.kanban.lib || echo com.yrell.kanban; }
check_package(){
 local kind="$1" p bundle zipfile
 p="$(project_path "$kind")";bundle="$(bundle_id "$kind")";zipfile="$p/package/target/$bundle-$VERSION.zip"
 [[ -f "$p/package/pom.xml" && -f "$zipfile" ]] || fail "Build missing: $zipfile"
 python3 "$ROOT/tools/configure-project.py" "$p" "$kind" "$VERSION" "$SDK_VERSION" || fail 'Wrong generated SDK project'
 python3 "$ROOT/tools/verify-package.py" "$zipfile" "$kind" "$VERSION" || fail 'Package validation failed'
 python3 "$ROOT/tools/sync-release.py" "$zipfile" "$RELEASE_DIR/$bundle-$VERSION.zip" || fail 'Could not synchronize validated SDK package to release'
}
for kind in "${kinds[@]}";do check_package "$kind";done
if [[ "$mode" == --manual ]];then
 info 'No server requests made. Install in Workspace, library first, only if absent. Existing bundles need a reviewed migration.'
 for kind in "${kinds[@]}";do printf '%s\n' "$RELEASE_DIR/$(bundle_id "$kind")-$VERSION.zip";done
 exit 0
fi
# Do not transmit deployment credentials over cleartext outside an explicitly opted-in sandbox.
if [[ "$HELIX_URL" != https://* && "$HELIX_URL" != http://ars.sandbox:8008 && "${YK_ALLOW_HTTP:-0}" != 1 ]];then
 fail 'HTTPS required for deployment; set YK_ALLOW_HTTP=1 only for an isolated HTTP sandbox'
fi
printf '\nTarget: %s\nSDK target: %s\nUser: %s\nBundles: %s\nMode: %s\n' "$HELIX_URL" "$SDK_TARGET" "$HELIX_USERNAME" "${kinds[*]}" "$mode"
if [[ "$mode" == --existing ]];then
 info 'Existing mode exports definitions first; only use for compatible split installation after independent server backup. New app definitions are not merged automatically.'
elif [[ "$mode" == --upgrade ]];then info 'Upgrade: existing split bundles only. Backup database and export custom definitions first. Deploy reviewed source. Old demo seed data omitted. No undeploy or deletion.'
else info 'First deploy: selected bundles must not exist. No automatic undeploy or deletion.';fi
if [[ "$trace" == yes ]];then
 [[ "$HELIX_URL" == http://* ]] || fail '--trace supports isolated HTTP sandboxes only'
 info 'Trace uses a localhost relay; no request payload or auth response bodies logged. Inspect private error logs before sharing; redaction is best effort.'
fi
if [[ "${YK_UPGRADE:-0}" == 1 && "${YK_SEED_CASE_DEMO:-0}" == 1 ]];then
 info 'WARNING: new Case demo seed import enabled. MERGE may overwrite matching Case demo rows. Use ONLY when introducing Case demo for the first time.'
fi
read -r -p 'Confirm target and backup/absence as appropriate (type YES): ' ok </dev/tty || exit 1
[[ "$ok" == YES ]] || fail 'Cancelled'
credentials
trap 'unset HELIX_PASSWORD' EXIT
umask 077
mkdir -p "$ROOT/diagnostics" || exit 1
run_id="$(date +%Y%m%d-%H%M%S)-$$"
for kind in "${kinds[@]}";do
 p="$(project_path "$kind")";bundle="$(bundle_id "$kind")";zipfile="$p/package/target/$bundle-$VERSION.zip"
 if [[ "$mode" == --existing ]];then
  backup="$ROOT/.sdk-build/export-backups/$run_id-$kind";mkdir -p "$backup" || exit 1
  (cd "$p" && "${MAVEN[@]}" -B install -Pexport) || fail "$kind export failed; no deploy attempted for it"
  [[ -d "$p/package/src/main/definitions" ]] || fail 'Expected export staging directory missing'
  cp -a "$p/package/src/main/definitions" "$backup/" || exit 1
  info "Export snapshot: $backup (definitions only; not server data backup)"
  (cd "$p" && "${MAVEN[@]}" -B clean install) || fail 'Rebuild after export failed'
  cp "$zipfile" "$RELEASE_DIR/" || exit 1
  check_package "$kind"
 fi
 sha256sum "$zipfile" || exit 1
 if [[ "$reactor" == yes ]];then
  cmd=("${MAVEN[@]}" -B clean install -Pdeploy)
 else
  # Invoke the exact lifecycle execution shown by the SDK log, avoiding an Angular rebuild.
  cmd=("${MAVEN[@]}" -B -f package/pom.xml -Pdeploy "com.bmc.arsys:rx-sdk-maven-plugin:$SDK_VERSION:deploy-package@server-deployment")
 fi
 if [[ "$trace" == yes ]];then cmd=(python3 "$ROOT/tools/deploy-trace.py" --log "$ROOT/diagnostics/$run_id-$kind-http.log" -- "${cmd[@]}");fi
 log="$ROOT/diagnostics/$run_id-$kind-maven.log"
 # Never enable Maven -X; it may expand password-bearing properties.
 (cd "$p" && set -o pipefail && "${cmd[@]}" 2>&1 | python3 "$ROOT/tools/redact-log.py" | tee "$log") || {
  printf '\n[YK] Failed: %s\n[YK] Maven log: %s\n[YK] Inspect Workspace/deployment state before retrying. No automatic retry.\n' "$kind" "$log" >&2
  [[ "$trace" != yes ]] || printf '[YK] HTTP error details: %s\n' "$ROOT/diagnostics/$run_id-$kind-http.log" >&2
  [[ "$reactor" == yes ]] || printf '[YK] If direct execution failed before contacting Helix, --reactor uses the full SDK lifecycle.\n' >&2
  fail "$kind deploy failed; stop before next bundle"
 }
 grep -Eq 'Final Status:[[:space:]]*Deployed([[:space:]]|$)' "$log" || fail "$kind Maven completed without confirmed deployment status; verify Workspace"
 info "Deployed $kind (verify Workspace and server logs)"
done
info 'DEPLOY COMPLETE'
