#!/usr/bin/env bash
# Upgrade or install two source trees. Preserve existing SDK build/release directories and all Git state.
(
 ZIP="${1:-$HOME/Downloads/Yrell-Kanban-0.8.4-Dual-SDK-FULL-SOURCE.zip}"
 ROOT="${2:-/mnt/storage_disk/projects/yrell-kanban}"
 [[ $# -le 2 ]] || { echo 'Usage: installer [ZIP] [repository]' >&2; exit 1; }
 python3 - "$ZIP" "$ROOT" <<'PY'
from pathlib import Path, PurePosixPath
import sys, zipfile, hashlib, tempfile, stat, os, shutil
archive, raw=sys.argv[1:]; raw=Path(raw).expanduser()
if raw.is_symlink() or not raw.is_dir():raise SystemExit('Existing non-symlink repository directory required: '+str(raw))
dst=raw.resolve(); targets=('26.2.01','26.3.01'); prefix='Yrell-Kanban-0.8.4-Dual-SDK'
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def exists(p):return p.exists() or p.is_symlink()
def verify(base):
 listed=set()
 for line in (base/'SHA256SUMS').read_text().splitlines():
  h,n=line.split('  ',1); rel=PurePosixPath(n)
  if rel.is_absolute() or '..' in rel.parts or n in listed or n=='SHA256SUMS':raise SystemExit('Invalid manifest entry: '+n)
  p=base/n
  if not p.is_file() or digest(p)!=h:raise SystemExit('SHA256 mismatch: '+n)
  listed.add(n)
 actual={p.relative_to(base).as_posix() for p in base.rglob('*') if p.is_file() and p!=base/'SHA256SUMS'}
 if listed!=actual:raise SystemExit('Manifest does not cover all archive files')
 return listed
with tempfile.TemporaryDirectory(prefix='.yk-dual-stage-',dir=dst.parent) as tmp:
 stage=Path(tmp)
 with zipfile.ZipFile(Path(archive).expanduser()) as z:
  if z.testzip() is not None:raise SystemExit('ZIP CRC failure')
  seen=set()
  for info in z.infolist():
   rel=PurePosixPath(info.filename); parts=rel.parts
   if rel.is_absolute() or '..' in parts or not parts or parts[0]!=prefix or '\\' in info.filename or stat.S_ISLNK(info.external_attr>>16):raise SystemExit('Unsafe archive path: '+info.filename)
   if info.is_dir():continue
   if rel in seen:raise SystemExit('Duplicate ZIP path: '+info.filename)
   seen.add(rel); p=stage.joinpath(*parts);p.parent.mkdir(parents=True,exist_ok=True)
   p.write_bytes(z.read(info));p.chmod(0o755 if (info.external_attr>>16)&0o111 else 0o644)
 src=stage/prefix
 if {p.name for p in src.iterdir()}!=set(targets)|{'README-SDK.md','SHA256SUMS','.gitignore','.gitattributes'}:raise SystemExit('Unexpected archive layout')
 verify(src)
 planned=[]; preserve={'.gitignore','.gitattributes','.git','.sdk-build','.sdk-project','release','diagnostics','sdk-locks'}
 for sdk in targets:
  source=src/sdk; verify(source)
  if (source/'config/sdk-target.txt').read_text().strip()!=sdk:raise SystemExit('SDK target mismatch: '+sdk)
  target=dst/sdk
  if target.is_symlink():raise SystemExit('Refusing symlink target: '+str(target))
  if not target.exists():planned.append((source,target));continue
  marker=target/'tools/common.sh'; cfg=target/'config/sdk-target.txt'
  if not target.is_dir() or (target/'tools').is_symlink() or (target/'config').is_symlink() or marker.is_symlink() or cfg.is_symlink() or not marker.is_file() or not cfg.is_file() or cfg.read_text().strip()!=sdk or not any('VERSION='+v+'\n' in marker.read_text() for v in ('0.8.0','0.8.1','0.8.2','0.8.3','0.8.4')):raise SystemExit('Existing SDK tree is not a recognized 0.8.0/0.8.1/0.8.2/0.8.3/0.8.4 project: '+str(target))
  for entry in sorted(source.iterdir()):
   out=target/entry.name
   if entry.name in preserve and exists(out):continue
   if out.is_symlink():raise SystemExit('Refusing to replace symlink: '+str(out))
   if entry.is_file() and out.is_file() and digest(entry)==digest(out):continue
   if entry.is_dir() and out.is_dir():
    old={p.relative_to(out).as_posix():digest(p) for p in out.rglob('*') if p.is_file() and not p.is_symlink() and '__pycache__' not in p.parts}
    new={p.relative_to(entry).as_posix():digest(p) for p in entry.rglob('*') if p.is_file()}
    if old==new and not any(p.is_symlink() for p in out.rglob('*')):continue
   planned.append((entry,out))
 for name in ('README-SDK.md','.gitignore','.gitattributes'):
  target=dst/name
  if name in preserve and exists(target):continue
  if target.is_symlink():raise SystemExit('Refusing symlink: '+str(target))
  if target.is_file() and digest(target)==digest(src/name):continue
  planned.append((src/name,target))
 if not planned:
  print('[YK] Both SDK projects already installed; no changes.');sys.exit(0)
 backup=Path(tempfile.mkdtemp(prefix=dst.name+'-before-0.8.4-',dir=dst.parent));backup.chmod(0o700)
 moved=[];installed=[]
 try:
  for source,target in planned:
   if exists(target):
    saved=backup/target.relative_to(dst);saved.parent.mkdir(parents=True,exist_ok=True)
    target.rename(saved);moved.append((saved,target))
   source.rename(target);installed.append((source,target))
 except BaseException:
  for source,target in reversed(installed):target.rename(source)
  for saved,target in reversed(moved):saved.rename(target)
  print('[YK] Installation rolled back. Backup:',backup,file=sys.stderr);raise
 print('[YK] Source backup:',backup)
 print('[YK] Installed Yrell Kanban 0.8.4 in:',dst)
 print('[YK] Existing .sdk-build, release, diagnostics, Git settings and unknown top-level files retained.')
 print('[YK] No Git commands, SDK installation, builds or deployment performed.')
PY
)
