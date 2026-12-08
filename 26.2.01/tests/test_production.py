from pathlib import Path
import os, subprocess, tempfile, unittest
ROOT=Path(__file__).resolve().parents[1]
class Production(unittest.TestCase):
 def shell(self, target, text):
  env={**os.environ,'YK_SDK_TARGET':target,'YK_SDK_HOME':'','YK_MAVEN_REPO':''}
  return subprocess.run(['bash','-c',f'source "{ROOT}/tools/common.sh" || exit 1; '+text],env=env,capture_output=True,text=True)
 def test_sdk_target_matrix(self):
  target=(ROOT/'config/sdk-target.txt').read_text().strip()
  node={'26.2.01':'22.23.2','26.3.01':'22.23.2'}[target]
  p=self.shell(target,'printf "%s\\n" "$SDK_VERSION" "$NODE_VERSION" "$RELEASE_DIR" "$(project_path library)" "$MAVEN_REPO"');self.assertEqual(p.returncode,0,p.stderr)
  lines=p.stdout.splitlines();self.assertEqual(lines[:2],[target+'-SNAPSHOT',node]);self.assertTrue(lines[2].endswith(f'/release/{target}/0.9.50'));self.assertIn(f'/.sdk-build/{target}-0.9.50/',lines[3]);self.assertTrue(lines[4].endswith('yrell-kanban-26.2.01' if target=='26.2.01' else 'repository'))
 def test_other_target_rejected(self):
  target=(ROOT/'config/sdk-target.txt').read_text().strip();other='26.2.01' if target=='26.3.01' else '26.3.01'
  self.assertNotEqual(self.shell(other,'echo BAD').returncode,0)
 def test_maven_hotfix_arguments(self):
  target=(ROOT/'config/sdk-target.txt').read_text().strip()
  p=self.shell(target,'printf "%s\\n" "${MAVEN[@]}"');self.assertEqual(p.returncode,0,p.stderr)
  self.assertEqual(p.stdout.splitlines(),['mvn'] if target=='26.3.01' else ['mvn', '-Dmaven.repo.local='+str(Path.home()/'.m2/yrell-kanban-26.2.01')])
 def test_unknown_target_rejected(self):
  self.assertNotEqual(self.shell('26.1.01','echo BAD').returncode,0)
 def test_pom_wrong_sdk_rejected(self):
  with tempfile.TemporaryDirectory() as t:
   p=Path(t);(p/'pom.xml').write_text('<project><properties><rx-sdk.bundleId>com.yrell.kanban.lib</rx-sdk.bundleId><rx-sdk.version>26.3.01-SNAPSHOT</rx-sdk.version><rx-sdk.bundleIsApplication>false</rx-sdk.bundleIsApplication></properties></project>')
   cmd=['python3',str(ROOT/'tools/configure-project.py'),t,'library','0.9.50']
   self.assertEqual(subprocess.run(cmd+['26.3.01-SNAPSHOT'],capture_output=True).returncode,0)
   self.assertNotEqual(subprocess.run(cmd+['26.2.01-SNAPSHOT'],capture_output=True).returncode,0)
 def test_latest_same_sdk_lock_preferred(self):
  # Test the actual lock-selection loop, not a release-specific literal list.
  import re
  s=(ROOT/'tools/build.sh').read_text()
  version=self.shell((ROOT/'config/sdk-target.txt').read_text().strip(),'printf "%s" "$VERSION"')
  self.assertEqual(version.returncode,0,version.stderr)
  current=tuple(map(int,version.stdout.split('.')))
  match=re.search(r'^  for prior in ([^\n]+);do\n.*?^  done$',s,re.M|re.S)
  self.assertIsNotNone(match,'Missing previous lock-selection loop')
  # Limit the version list to the first line of the matched block.
  versions=match.group(1).split()
  self.assertTrue(all(re.fullmatch(r'\d+\.\d+\.\d+',v) for v in versions))
  parsed=[tuple(map(int,v.split('.'))) for v in versions]
  self.assertEqual(parsed,sorted(set(parsed),reverse=True))
  self.assertTrue(all(v<current for v in parsed))
  if current[2]>0:
   self.assertEqual(parsed[0],(current[0],current[1],current[2]-1))
  target=(ROOT/'config/sdk-target.txt').read_text().strip()
  other='26.3.01' if target=='26.2.01' else '26.2.01'
  with tempfile.TemporaryDirectory() as t:
   def lock(sdk,v):
    p=Path(t)/'.sdk-build'/f'{sdk}-{v}'/'library/lib/bundle/src/main/webapp/yarn.lock'
    p.parent.mkdir(parents=True,exist_ok=True);return p
   def selected():
    p=subprocess.run(['bash','-c',match.group(0)+'\nprintf "%s" "$previous_lock"'],env={**os.environ,'ROOT':t,'SDK_TARGET':target,'previous_lock':''},capture_output=True,text=True)
    self.assertEqual(p.returncode,0,p.stderr);return p.stdout
   foreign=lock(other,versions[0]);foreign.write_text('other SDK')
   self.assertEqual(selected(),'')
   newest=lock(target,versions[0]);oldest=lock(target,versions[-1]);oldest.write_text('same SDK')
   if newest!=oldest:
    self.assertEqual(selected(),str(oldest))
    newest.touch();self.assertEqual(selected(),str(oldest))
    newest.unlink();newest.symlink_to(foreign);self.assertEqual(selected(),str(oldest))
    newest.unlink();newest.write_text('latest same SDK')
   self.assertEqual(selected(),str(newest))
 def test_app_upgrade_requires_compatibility_and_no_seeds(self):
  if (ROOT/'config/sdk-target.txt').read_text().strip()!='26.3.01':return
  env={**os.environ,'YK_COMPATIBLE_APP_UPGRADE':'0','YK_SEED_CASE_DEMO':'0','YK_SEED_AVATARS':'0','YK_SEED_CASE_DELTA':'0'}
  cmd=['bash',str(ROOT/'deploy.sh'),'--all','--upgrade','--reactor']
  p=subprocess.run(cmd,env=env,capture_output=True,text=True);self.assertNotEqual(p.returncode,0);self.assertIn('requires a clean first-deploy',p.stdout+p.stderr)
  p=subprocess.run(cmd,env={**env,'YK_COMPATIBLE_APP_UPGRADE':'1','YK_SEED_CASE_DEMO':'1'},capture_output=True,text=True);self.assertNotEqual(p.returncode,0);self.assertIn('requires a clean first-deploy',p.stdout+p.stderr)
 def test_default_target_matches_nvmrc(self):
  target=(ROOT/'config/sdk-target.txt').read_text().strip();self.assertIn(target,['26.2.01','26.3.01']);self.assertEqual((ROOT/'.nvmrc').read_text().strip(),{'26.2.01':'22.23.2','26.3.01':'22.23.2'}[target])
if __name__=='__main__':unittest.main(verbosity=2)
