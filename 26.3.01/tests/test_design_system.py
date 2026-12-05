from pathlib import Path
import json,re,unittest
ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/'library/src/view-components/yrell-kanban'
class DesignSystem(unittest.TestCase):
 def test_shared_tokens(self):
  a=(BASE/'runtime/yrell-kanban.component.scss').read_text();b=(BASE/'design/yrell-kanban-design.component.scss').read_text()
  token=lambda s:re.search(r':host\s*\{([^}]+)\}',s).group(1)
  self.assertEqual(token(a),token(b))
  for name,value in [('none','0px'),('tag','2px'),('control','4px'),('card','4px'),('panel','4px'),('overlay','6px'),('round','50%')]:self.assertIn(f'--yk-radius-{name}:{value};',token(a))
  self.assertIn('--yk-shadow-rest:none;',token(a))
  self.assertTrue((ROOT/'docs/DESIGN-SYSTEM.md').is_file())
 def test_native_action_labels(self):
  actions=[]
  def walk(d):
   for c in d.get('componentDefinitions',[]):
    if c.get('type')=='rx-action-button':actions.append(c['propertiesByName'])
    walk(c)
  for p in (ROOT/'app/definitions/db/view').glob('*.def'):walk(json.loads('\n'.join(re.findall(r'^   definition     : (.*)$',p.read_text(),re.M))))
  self.assertEqual(sum(a.get('label')=='Spara' and a.get('style')=='primary' for a in actions),32)
  self.assertEqual(sum(a.get('label')=='Avbryt' and a.get('style')=='secondary' for a in actions),32)
  self.assertFalse(any(a.get('label') in ('Save','Cancel','Ny post') for a in actions))
if __name__=='__main__':unittest.main()
