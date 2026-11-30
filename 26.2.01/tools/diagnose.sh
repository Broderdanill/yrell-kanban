#!/usr/bin/env bash
source "$(dirname "${BASH_SOURCE[0]}")/common.sh" || exit 1
# Read-only SDK inspection; no network, no credentials, no deploy.
for kind in library app;do
 p="$(project_path "$kind")"
 if [[ "$kind" == library ]];then id=com.yrell.kanban.lib;else id=com.yrell.kanban;fi
 z="$p/package/target/$id-$VERSION.zip"
 echo "=== $kind ==="
 if [[ -f "$z" ]];then
  ls -lh "$z"
  sha256sum "$z"
  unzip -l "$z"
  unzip -p "$z" '*.manifest'
 else echo "Not built: $z";fi
 if [[ -f "$p/package/pom.xml" ]];then
  echo '=== SDK deployment execution names/goals (no properties/credentials) ==='
  python3 - "$p/package/pom.xml" <<'PY'
import sys,xml.etree.ElementTree as ET
r=ET.parse(sys.argv[1]).getroot()
for e in r.iter():
 if e.tag.split('}')[-1]=='execution':
  d={x.tag.split('}')[-1]:x for x in e}
  goals=[x.text for x in d.get('goals',[])]
  if any('deploy' in (g or '') or 'export' in (g or '') for g in goals):
   print('execution:',d['id'].text if 'id' in d else '(default)','goals:',goals)
PY
 fi
done
printf '\n=== SDK deployment classes ===\n'
jar tf "$RX_SDK_HOME/lib/com.bmc.arsys.rx.bundledeployment-$SDK_TARGET.jar" 2>/dev/null | grep -Ei '(^com/bmc/.*(Deploy|RestClient).*\.class$)' | head -80
printf '\nInspect Helix server logs at the failing time (arextension.log, arerror.log and deployment logs). No remote calls made.\n'
