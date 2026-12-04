#!/usr/bin/env python3
"""Transactional-ish local replacement: preserve .git; move old files to sibling backup."""
import sys, shutil, tempfile, pathlib, datetime, hashlib
src=pathlib.Path(sys.argv[1]).resolve(); raw=pathlib.Path(sys.argv[2]).expanduser()
if raw.is_symlink():raise SystemExit('Refusing a symlink repository root')
dst=raw.resolve()
if src==dst or src in dst.parents or dst in src.parents:raise SystemExit('Extract release outside the destination repository')
if not dst.is_dir():raise SystemExit(f'Existing project directory required: {dst}')
# Validate all delivered files before replacing anything.
for line in (src/'SHA256SUMS').read_text().splitlines():
 digest, name=line.split('  ',1); path=src/name
 if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest()!=digest:raise SystemExit('Release integrity failure: '+name)
print('Destination:',dst)
print('Old project files will be moved to a sibling backup; .git stays intact. --keep-builds retains generated builds and release archives.')
backup=pathlib.Path(tempfile.mkdtemp(prefix=dst.name+'-before-0.9.23-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S')+'-',dir=dst.parent))
stage=pathlib.Path(tempfile.mkdtemp(prefix=dst.name+'-install-stage-',dir=dst.parent))
preserve_builds=len(sys.argv)>3 and sys.argv[3]=='--keep-builds'
keep={'.git'} | ({'.sdk-build','release'} if preserve_builds else set())
moved=[]; installed=[]
try:
 for item in src.iterdir():
  if item.name in keep:continue
  if item.is_symlink():raise RuntimeError('Symlink in release: '+item.name)
  if item.is_dir():shutil.copytree(item,stage/item.name)
  else:shutil.copy2(item,stage/item.name)
 for item in list(dst.iterdir()):
  if item.name in keep:continue
  item.rename(backup/item.name);moved.append(item.name)
 for item in list(stage.iterdir()):
  item.rename(dst/item.name);installed.append(item.name)
except BaseException:
 for n in reversed(installed):(dst/n).rename(stage/n)
 for n in reversed(moved):(backup/n).rename(dst/n)
 print('Installation rolled back; inspect:',backup,stage,file=sys.stderr);raise
finally:
 if stage.exists():shutil.rmtree(stage)
print('Backup:',backup);print('Installed:',dst);print('No Git commands executed; .git untouched.')
