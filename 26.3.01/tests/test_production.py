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
  lines=p.stdout.splitlines();self.assertEqual(lines[:2],[target+'-SNAPSHOT',node]);self.assertTrue(lines[2].endswith(f'/release/{target}/0.8.5'));self.assertIn(f'/.sdk-build/{target}-0.8.5/',lines[3]);self.assertTrue(lines[4].endswith('yrell-kanban-26.2.01' if target=='26.2.01' else 'repository'))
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
   cmd=['python3',str(ROOT/'tools/configure-project.py'),t,'library','0.8.5']
   self.assertEqual(subprocess.run(cmd+['26.3.01-SNAPSHOT'],capture_output=True).returncode,0)
   self.assertNotEqual(subprocess.run(cmd+['26.2.01-SNAPSHOT'],capture_output=True).returncode,0)
 def test_latest_same_sdk_lock_preferred(self):
  s=(ROOT/'tools/build.sh').read_text();self.assertIn('for prior in 0.8.4 0.8.3 0.8.2 0.8.1 0.8.0;do',s);self.assertIn('$SDK_TARGET-$prior/library/lib/bundle/src/main/webapp/yarn.lock',s);self.assertIn('! -L "$candidate"',s)
 def test_default_target_matches_nvmrc(self):
  target=(ROOT/'config/sdk-target.txt').read_text().strip();self.assertIn(target,['26.2.01','26.3.01']);self.assertEqual((ROOT/'.nvmrc').read_text().strip(),{'26.2.01':'22.23.2','26.3.01':'22.23.2'}[target])
if __name__=='__main__':unittest.main(verbosity=2)
