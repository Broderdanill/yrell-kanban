#!/usr/bin/env python3
from pathlib import Path
from zipfile import ZipFile
import sys, io, os, runpy
seed_helpers=runpy.run_path(str(Path(__file__).with_name("stage-demo-seeds.py")));omitted_seed=seed_helpers["omitted_seed"]
p=Path(sys.argv[1]);kind=sys.argv[2];version=sys.argv[3]
expected='com.yrell.kanban.lib' if kind=='library' else 'com.yrell.kanban'
with ZipFile(p) as z:
 assert z.testzip() is None,'Corrupt deployment ZIP'
 names=z.namelist(); jars=[n for n in names if n.rsplit('/',1)[-1]==expected+'-'+version+'.jar'];assert len(jars)==1,('Expected bundle JAR missing',names)
 with ZipFile(io.BytesIO(z.read(jars[0]))) as j:
  mf=j.read('META-INF/MANIFEST.MF').decode().replace('\r\n ','').replace('\n ','')
  attrs=dict(line.split(': ',1) for line in mf.splitlines() if ': ' in line)
  assert attrs.get('Bundle-SymbolicName','').split(';')[0]==expected,attrs
  assert attrs.get('Bundle-Version')==version,attrs
  assert attrs.get('RxBundle-IsApplication','').lower()==str(kind=='app').lower(),attrs
  if kind=='library':
   # Runtime frontend must be present somewhere inside bundle or package, not just generated on disk.
   assets=[n for n in j.namelist()+names if n.endswith('.js')];assert assets,'No JavaScript in package or bundle'
   for f in ('YK Stored Board.def','YK Stored Preferences.def','YK User Avatar.def'):
    assert any(n.endswith('db/record/'+f) for n in names),('Library storage definition missing',f)
   seeded={n.rsplit('/',1)[-1] for n in names if n.endswith(('.data','.options')) and 'db/record/' in n}
   expected_seed={'YK User Avatar.data','YK User Avatar.options'} if os.environ.get('YK_SEED_AVATARS')=='1' and os.environ.get('YK_UPGRADE')!='1' else set()
   assert seeded==expected_seed,('Unexpected library avatar seed content',seeded,expected_seed)
  else:
   assert 'com.yrell.kanban.lib;'+version in attrs.get('RxBundle-Dependencies',''),attrs
 if kind=='app':
  root=Path(__file__).resolve().parents[1]/'app/definitions'
  upgrade=os.environ.get('YK_UPGRADE')=='1'
  seed=[f for f in root.rglob('*') if f.is_file() and f.suffix in {'.data','.options'}]
  if upgrade:assert not any(n.endswith(str(f.relative_to(root))) for f in seed if omitted_seed(f) for n in names),'Upgrade ZIP contains demo seed data'
  missing=[str(f.relative_to(root)) for f in root.rglob('*') if f.is_file() and not omitted_seed(f) and not any(n.endswith(str(f.relative_to(root))) for n in names)]
  assert not missing,('App definitions missing from SDK package',missing)
  for n in names:
   if 'db/view/' in n or 'db/record/' in n:
    relative=n[n.index('db/'):]; assert (root/relative).is_file() or not n.endswith(('.def','.data','.options')), ('Unexpected app definition in clean package',relative)
print('[YK] Package identity and content PASS:',p)
