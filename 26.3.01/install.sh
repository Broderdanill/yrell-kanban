#!/usr/bin/env bash
# Install an extracted single target only into a matching, new SDK directory.
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)" || exit 1
SDK="$(cat "$ROOT/config/sdk-target.txt")"
TARGET="${1:-/mnt/storage_disk/projects/git/yrell-kanban/$SDK}"
[[ "$(basename "$TARGET")" == "$SDK" && ! -e "$TARGET" && ! -L "$TARGET" ]] || { echo 'Use a new directory named exactly '$SDK'; existing directories are not replaced.' >&2; exit 1; }
python3 - "$ROOT" "$TARGET" <<'INNER'
from pathlib import Path
import sys, hashlib, shutil
src,dst=map(Path,sys.argv[1:]);dst=dst.expanduser()
for line in (src/'SHA256SUMS').read_text().splitlines():
 digest,name=line.split('  ',1)
 if hashlib.sha256((src/name).read_bytes()).hexdigest()!=digest: raise SystemExit('Integrity check failed: '+name)
# Only verified source files; no generated builds or local data.
try:
 dst.mkdir(parents=True,exist_ok=False)
 for line in (src/'SHA256SUMS').read_text().splitlines():
  _,name=line.split('  ',1); p=dst/name;p.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(src/name,p)
 shutil.copy2(src/'SHA256SUMS',dst/'SHA256SUMS')
except Exception:
 print('Installation incomplete; inspect destination before retry.',file=sys.stderr);raise
print('Installed:',dst)
INNER
