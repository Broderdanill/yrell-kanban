import csv,json,re,unittest,xml.etree.ElementTree as ET,os,tempfile,shutil,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];DEMO=ROOT/'app/demo/case';REC=ROOT/'app/definitions/db/record';AR=DEMO/'developer-studio'
NAMES=json.loads((DEMO/'new-seed-records.json').read_text());COUNTS=json.loads((DEMO/'seed-counts.json').read_text())
def csvrows(n):
 with (AR/(n+'.csv')).open() as f:return list(csv.DictReader(f))
def data(n):return ET.fromstring(''.join(re.findall(r'^   data           : (.*)$',(REC/(n+'.data')).read_text(),re.M)).replace('\x01','\n'))
class CaseDemo(unittest.TestCase):
 def test_counts_xml_and_csv(self):
  self.assertEqual(len(NAMES),17);self.assertEqual(sum(COUNTS.values()),3562)
  for n in NAMES:
   self.assertEqual(len(data(n)),COUNTS[n],n)
   if n!='CaseBoard':self.assertEqual(len(csvrows(n)),COUNTS[n],n)
 def test_case_references_and_base_status(self):
  cases=csvrows('Case');types={r['CaseTypeId'] for r in csvrows('CaseType')};statuses={r['CaseTypeStatusId']:r for r in csvrows('CaseStatusWorkflow') if not r['ToStatus']};priorities={r['CasePriorityId']:r for r in csvrows('CasePriority')};groups={r['CaseAssignmentGroupId']:r for r in csvrows('CaseAssignmentGroup')};members={(r['LoginId'],r['CaseAssignmentGroupId']) for r in csvrows('CaseAssignmentMembership')};base={'0':'New','1':'Assigned','2':'Fixed','3':'Rejected','4':'Closed'}
  for c in cases:
   t=c['CaseTypeId'];self.assertIn(t,types);self.assertEqual(statuses[c['CaseTypeStatusId']]['CaseTypeId'],t);self.assertEqual(priorities[c['CasePriorityId']]['CaseTypeId'],t);self.assertEqual(c['Status'],base[statuses[c['CaseTypeStatusId']]['BaseStatus']]);g=c['CaseAssignmentGroupId'];self.assertEqual(groups[g]['GroupLevel'],'3');self.assertEqual(groups[groups[g]['ParentGroupId']]['GroupLevel'],'2');self.assertEqual(groups[groups[groups[g]['ParentGroupId']]['ParentGroupId']]['GroupLevel'],'1');
   if c['AssigneeLoginId']:self.assertIn((c['AssigneeLoginId'],g),members)
  ids={c['CaseId'] for c in cases};self.assertEqual(len(ids),315)
  for n in ('CaseFlag','CaseRelation','CaseHistory','CaseWorklog'):
   for r in csvrows(n):self.assertIn(r['CaseId'],ids)
  for r in csvrows('CaseRelation'):
   if r['RelatedCaseId']:self.assertIn(r['RelatedCaseId'],ids)
  for r in csvrows('CaseStatusWorkflow'):
   if not r['ToStatus']:continue
   self.assertEqual(statuses[r['CaseTypeStatusId']]['CaseTypeId'],r['CaseTypeId']);self.assertEqual(statuses[r['ToStatus']]['CaseTypeId'],r['CaseTypeId'])
 def test_combined_workflow_seed(self):
  from collections import Counter
  rows=csvrows('CaseStatusWorkflow');definitions=[r for r in rows if not r['ToStatus']];moves=[r for r in rows if r['ToStatus']]
  self.assertEqual((len(rows),len(definitions),len(moves)),(110,35,75));self.assertEqual(len({r['WorkflowRowId'] for r in rows}),110)
  self.assertTrue(any(n>1 for n in Counter((r['CaseTypeId'],r['CaseTypeStatusId']) for r in moves).values()))
  self.assertEqual(len({(r['CaseTypeId'],r['CaseTypeStatusId'],r['ToStatus']) for r in moves}),75)
  model=json.loads((DEMO/'model.json').read_text())['CaseStatusWorkflow'];schema={f['name']:f['id'] for f in model}
  xml=data('CaseStatusWorkflow');self.assertEqual(len({r.find('f379_ID').text for r in xml}),110);self.assertEqual(len({r.find('f1_Display_ID').text for r in xml}),110)
  def xmlval(row,name):
   fid=schema[name];return row.find(f'f{fid//1000}_{fid%1000:03d}_{name}').text or ''
  self.assertEqual([{n:xmlval(x,n) for n in schema} for x in xml],[{n:r[n] for n in schema} for r in rows])
  d=json.loads('\n'.join(re.findall(r'^   definition     : (.*)$',(REC/'CaseStatusWorkflow.def').read_text(),re.M)))
  self.assertEqual([x['indexFieldIds'] for x in d['indexDefinitions'] if x['unique']],[[536870921]])
  for old in ['CaseTypeStatus','CaseTypeStatusTransition']:
   self.assertFalse((REC/(old+'.def')).exists());self.assertFalse((AR/(old+'.csv')).exists())
  mapping=ET.fromstring(''.join(re.findall(r'^   data-mapping   : (.*)$',(REC/'CaseStatusWorkflow.data').read_text(),re.M)).replace('\x01','\n'))
  mapped={int(x.attrib['arFieldId']) for x in mapping.iter() if x.tag.endswith('fieldMapping')};self.assertTrue(set(schema.values())<=mapped)
 def test_dice_demo(self):
  users=[r for r in csvrows("CaseAssignmentUser") if r["LoginId"]=="dice"];self.assertEqual(len(users),1);self.assertEqual(users[0]["Enabled"],"Y")
  memberships={r["CaseAssignmentGroupId"] for r in csvrows("CaseAssignmentMembership") if r["LoginId"]=="dice" and r["Enabled"]=="Y"};self.assertEqual(len(memberships),10)
  cases=[r for r in csvrows("Case") if r["AssigneeLoginId"]=="dice"];self.assertEqual(len(cases),15);self.assertEqual(len({r["CaseTypeId"] for r in cases}),5);self.assertTrue(all(r["CaseAssignmentGroupId"] in memberships for r in cases))
 def test_saved_search_scope_and_boards(self):
  ids={r['SearchId'] for r in csvrows('CaseSavedSearch')};self.assertEqual(len(ids),13)
  self.assertTrue(all(r['TargetRecord']=='YK:CaseDemo:Case' for r in csvrows('CaseSavedSearch')))
  for entry in data('CaseBoard'):
   j=next(e.text for e in entry if 'Board_JSON' in e.tag);pref=json.loads(j);self.assertIn(pref['savedSearchId'],ids) if 'savedSearchId' in pref else self.assertEqual(pref['areaKey'],'CASE.SHARED')
 def test_parent_child_fixtures(self):
  cases={r['CaseId']:r for r in csvrows('Case')};flags={(r['CaseId'],r['CaseTypeFlagId']) for r in csvrows('CaseFlag')};rels=csvrows('CaseRelation')
  for t in range(1,6):
   parent=f'DICE{t:02d}01';children=[r['RelatedCaseId'] for r in rels if r['CaseId']==parent and r['RelationTypeName']=='Uppdrag'];self.assertEqual(len(children),2);self.assertIn((parent,str(t*100+1)),flags)
   self.assertEqual({cases[c]['CaseTypeStatusId'] for c in children},{str(t*100+3),str(t*100+6)});self.assertTrue(all((c,str(t*100+2)) in flags for c in children))
 def test_explicit_relation_rows_and_own_role(self):
  cases={r['CaseId']:r for r in csvrows('Case')};rels=csvrows('CaseRelation');self.assertEqual(len(rels),290)
  pairs={(r['CaseId'],r['RelatedCaseId'],r['RelationTypeName']) for r in rels if r['RelatedCaseId']}
  for current,other,kind in pairs:
   self.assertIn((other,current,{'Uppdrag':'Moder','Moder':'Uppdrag','Relaterat':'Relaterat'}[kind]),pairs)
  self.assertEqual(len({r['CaseRelationId'] for r in rels}),len(rels))
  for name in ['Case','CaseRelation']:
   xml=data(name);self.assertEqual(len({r.find('f379_ID').text for r in xml}),len(xml));self.assertEqual(len({r.find('f1_Display_ID').text for r in xml}),len(xml))
   model=json.loads((DEMO/'model.json').read_text());schema={x['name']:x['id'] for x in model[name]};field='CaseRole' if name=='Case' else 'RelationTypeName';key='CaseId' if name=='Case' else 'CaseRelationId';fid=schema[field];kid=schema[key]
   values={r.find(f'f{kid//1000}_{kid%1000:03d}_{key}').text:r.find(f'f{fid//1000}_{fid%1000:03d}_{field}').text or '' for r in xml}
   self.assertEqual(values,{r[key]:r[field] for r in csvrows(name)})
  for t in range(1,6):
   self.assertEqual(cases[f'DICE{t:02d}01']['CaseRole'],'Moderärende');self.assertEqual(cases[f'DICE{t:02d}02']['CaseRole'],'Uppdrag');self.assertEqual(cases[f'DICE{t:02d}03']['CaseRole'],'Uppdrag')
  for row in data('CaseBoard'):
   p=json.loads(next(e.text for e in row if e.tag.endswith('Board_JSON')));self.assertIn(536870924,p['cards'])
 def test_all_boards_in_one_catalogue(self):
  boards=[]
  for row in data('CaseBoard'):
   pref=json.loads(next(e.text for e in row if e.tag.endswith('Board_JSON')));boards.append(pref)
   self.assertEqual(pref['areaKey'],'CASE.SHARED');self.assertEqual(next(e.text for e in row if e.tag.endswith('Dataset_Record')),'area:CASE.SHARED');self.assertEqual(next(e.text for e in row if e.tag.endswith('Board_Key')),pref['boardKey'])
  self.assertEqual(len(boards),13);self.assertEqual(len({p['boardKey'] for p in boards}),13)
  self.assertEqual({p['boardKey'].split('CASE.SHARED-')[1] for p in boards},{'ALL','IT','HR','EK','FA','SA','IT-EK','BASE','DISPATCH','HYBRID','IT-HIGH','BASIC','PAGING'})
  self.assertFalse((DEMO/'upgrade-seeds').exists())
 def test_avatar_demo_and_descriptions(self):
  import base64
  p=ROOT/'library/definitions/db/record/YK User Avatar.def';d=json.loads('\n'.join(re.findall(r'^   definition     : (.*)$',p.read_text(),re.M)));fields={f['id']:f for f in d['fieldDefinitions']};self.assertTrue(d['indexDefinitions'][0]['unique']);self.assertEqual(d['indexDefinitions'][0]['indexFieldIds'],[2]);self.assertEqual(fields[2]['defaultValue'],'$USER$');self.assertFalse(fields[2]['anyUserAllowedToSubmit']);self.assertEqual({(v['ownerId']['value'],v['type']) for v in fields[536870917]['permissions']},{(0,'VIEW'),(3,'CHANGE')});self.assertFalse(d['allowNonAdminToDeleteRecordInstances']);self.assertFalse(d['shouldExportData']);
  raw=(ROOT/'app/demo/avatars/YK User Avatar.data').read_text();rows=ET.fromstring(''.join(re.findall(r'^   data           : (.*)$',raw,re.M)).replace('\x01','\n'));self.assertEqual(len(rows),12);logins={r['LoginId'] for r in csvrows('CaseAssignmentUser')};owners=set()
  for row in rows:
   owner=next(e.text for e in row if e.tag.endswith('Created_By'));image=next(e.text for e in row if e.tag.endswith('Avatar_Base64'));self.assertIn(owner,logins);self.assertNotIn(owner,owners);owners.add(owner);self.assertTrue(base64.b64decode(image.split(',',1)[1],validate=True).startswith(b'\x89PNG\r\n\x1a\n'))
  self.assertTrue(all(json.loads(next(e.text for e in row if e.tag.endswith('Board_JSON')))['description'] for row in data('CaseBoard')))
 def test_seed_staging_modes(self):
  for upgrade,seed in [('0','0'),('1','0'),('1','1')]:
   with tempfile.TemporaryDirectory() as t:
    dest=Path(t)/'db/record';dest.mkdir(parents=True)
    for p in REC.iterdir():shutil.copy2(p,dest/p.name)
    subprocess.run(['python3',str(ROOT/'tools/stage-demo-seeds.py'),t],env={**os.environ,'YK_UPGRADE':upgrade,'YK_SEED_CASE_DEMO':seed,'YK_SEED_CASE_DELTA':'0'},check=True)
    self.assertEqual(len(list(dest.glob('*.def'))),18);self.assertEqual({p.stem for p in dest.glob('*.data')},{p.stem for p in REC.glob('*.data')} if upgrade=='0' else set(NAMES) if seed=='1' else set());self.assertEqual({p.stem for p in dest.glob('*.data')},{p.stem for p in dest.glob('*.options')})
if __name__=='__main__':unittest.main(verbosity=2)
