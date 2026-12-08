from pathlib import Path
import unittest, json, re, xml.etree.ElementTree as ET, subprocess, tempfile, zipfile, io, os
ROOT=Path(__file__).resolve().parents[1]
class Checks(unittest.TestCase):
 def test_move_theme_registration(self):
  base=ROOT/'library/src/view-components/yrell-kanban'
  reg=(base/'yrell-kanban-registration.module.ts').read_text()
  model=(base/'design/yrell-kanban-design.model.ts').read_text()
  design=(base/'design/yrell-kanban-design.component.html').read_text()
  runtime=(base/'runtime/yrell-kanban.component.html').read_text()
  for prop in ('themePrimary','themeBoard','themeColumn','themeCard','themeCardEdge'):
   self.assertIn(prop,reg)
  self.assertIn('themeFields.map',(base/'design/yrell-kanban-design.component.ts').read_text())
  self.assertIn('setThemeColor',design)
  self.assertIn('Additional field on move (optional)',design)
  self.assertNotIn('applyAdvancedExtra()',design);self.assertNotIn('Configured grouping targets',design)
  self.assertIn('[ngStyle]="areaThemeStyles"',runtime)
  self.assertIn('[class.yk-branded]="hasAreaTheme"',runtime)
 def test_native_mapping_visible_and_progressive(self):
  base=ROOT/'library/src/view-components/yrell-kanban/design'
  ts=(base/'yrell-kanban-design.component.ts').read_text();html=(base/'yrell-kanban-design.component.html').read_text();model=(base/'yrell-kanban-design.model.ts').read_text()
  self.assertIn('expanded=true',ts);self.assertIn('suggestNativeMapping(this.draft!',ts)
  self.assertIn('chooseNativePresentation(this.draft',ts);self.assertIn('setGroupingWrite',html)
  self.assertLess(html.index('Data source and field mapping'),html.index('Area theme / branding'))
  self.assertLess(html.index('Card appearance'),html.index('Advanced: allowed board fields'))
  self.assertIn('setEasyRole(r.role',html);self.assertLess(model.index("label:'Data source'"),model.index("label:'Board area'"))
 def test_records(self):
  records=list((ROOT/'app/definitions/db/record').glob('*.def'));self.assertEqual(len(records),18)
  for p in records:
   data=json.loads('\n'.join(re.findall(r'^   definition     : (.*)$',p.read_text(),re.M)));self.assertTrue(data['name'].startswith('com.yrell.kanban:'));self.assertEqual(p.with_suffix('.data').is_file(),p.stem!='YK User Preferences');self.assertEqual(p.with_suffix('.options').is_file(),p.stem!='YK User Preferences')
 def test_personal_preferences_record_contract(self):
  root=ROOT/'app/definitions/db';p=root/'record/YK User Preferences.def'
  def definition(p):return json.loads('\n'.join(re.findall(r'^   definition     : (.*)$',p.read_text(),re.M)))
  d=definition(p);self.assertFalse(d['shouldExportData']);self.assertFalse(d['allowNonAdminToDeleteRecordInstances']);self.assertEqual(len(d['guid']),30)
  fields={f['id']:f for f in d['fieldDefinitions']};self.assertEqual(fields[2]['defaultValue'],'$USER$');self.assertFalse(fields[2]['anyUserAllowedToSubmit'])
  for i in (1,2,8,379,536870913,536870917):
   f=fields[i];self.assertEqual(f['permissions'],f['explicitPermissions']);self.assertEqual({x['ownerId']['value'] for x in f['permissions']},{3});self.assertEqual(f['permissions'][0]['type'],'CHANGE' if i==536870917 else 'VIEW')
  self.assertTrue(fields[536870917]['anyUserAllowedToSubmit']);self.assertTrue(fields[536870913]['anyUserAllowedToSubmit']);self.assertEqual(fields[536870913]['maxLength'],500)
  for view in ['Case Kanban']:
   props=definition(root/'view'/(view+'.def'))['componentDefinitions'][0]['componentDefinitions'][0]['propertiesByName'];self.assertEqual(props['personalRecordDefinitionName'],d['name'])
  ct=(root/'container/com.yrell.kanban.def').read_text();self.assertIn('object         : '+d['name'],ct);self.assertIn('4\\'+str(len(d['name']))+'\\'+d['name'],ct)
 def test_library_storage_contract(self):
  root=ROOT/'library/definitions/db/record';files=[p for p in root.glob('*.def') if p.name!='YK User Avatar.def'];self.assertEqual(len(files),2);self.assertEqual(len(list(root.iterdir())),3)
  defs=[json.loads('\n'.join(re.findall(r'^   definition     : (.*)$',p.read_text(),re.M))) for p in files]
  appguids={json.loads('\n'.join(re.findall(r'^   definition     : (.*)$',p.read_text(),re.M)))['guid'] for p in (ROOT/'app/definitions/db/record').glob('*.def')}
  for d in defs:
   self.assertTrue(d['name'].startswith('com.yrell.kanban.lib:'));self.assertEqual(d['scope'],'PUBLIC');self.assertNotIn(d['guid'],appguids);self.assertFalse(d['shouldExportData']);self.assertFalse(d['allowNonAdminToDeleteRecordInstances']);self.assertEqual(len(d['guid']),30)
   fields={f['id']:f for f in d['fieldDefinitions']};self.assertEqual(fields[2]['defaultValue'],'$USER$');self.assertFalse(fields[2]['anyUserAllowedToSubmit']);self.assertEqual(fields[2]['permissions'][0]['type'],'VIEW')
   for f in fields.values():self.assertEqual({x['ownerId']['value'] for x in f['permissions']},{3});self.assertEqual(f['permissions'],f['explicitPermissions'])
   self.assertTrue(fields[536870917]['anyUserAllowedToSubmit']);self.assertEqual(fields[536870917]['permissions'][0]['type'],'CHANGE');self.assertTrue(d['indexDefinitions'][0]['unique'])
   self.assertEqual(d['indexDefinitions'][0]['indexFieldIds'],[2,536870913] if d['name'].endswith('Preferences') else [536870913])
 def test_library_package_requires_both_definitions(self):
  with tempfile.TemporaryDirectory() as t:
   p=Path(t)/'library.zip';j=io.BytesIO()
   with zipfile.ZipFile(j,'w') as z:
    z.writestr('META-INF/MANIFEST.MF','Bundle-SymbolicName: com.yrell.kanban.lib\nBundle-Version: 0.7.6\nRxBundle-IsApplication: false\n');z.writestr('main.js','// fixture')
   root=ROOT/'library/definitions'
   for complete in (False,True):
    with zipfile.ZipFile(p,'w') as z:
     z.writestr('com.yrell.kanban.lib-0.7.6.jar',j.getvalue())
     for f in root.rglob('*.def'):
      if complete or f.name!='YK Stored Preferences.def':z.write(f,str(f.relative_to(root)))
    r=subprocess.run(['python3',str(ROOT/'tools/verify-package.py'),str(p),'library','0.7.6'],capture_output=True,text=True);self.assertEqual(r.returncode==0,complete)
  self.assertIn('Library storage definition staging failed',(ROOT/'tools/build.sh').read_text())
 def test_views(self):
  p=ROOT/'app/definitions/db/view';self.assertEqual(len(list(p.glob('*.def'))),51);self.assertIn('com-yrell-kanban-board',(p/'Case Kanban.def').read_text());self.assertNotIn('Case Kanban Shared', (p/'Case Kanban.def').read_text())
 def test_scoped_views_and_shell_links(self):
  def definition(p):return json.loads('\n'.join(re.findall(r'^   definition     : (.*)$',p.read_text(),re.M)))
  def walk(d):
   for c in d.get('componentDefinitions',[]):
    yield c;yield from walk(c)
  root=ROOT/'app/definitions/db';view=root/'view';shell=definition(view/'BMC Modern Shell.def');menus=[c for c in walk(shell) if c.get('type')=='rx-shell-menu-item'];self.assertEqual([x['propertiesByName']['menuItemName'] for x in menus],['Case Kanban','Ärenden','Sparade sökningar','Konfiguration'])
  all_views=[definition(p) for p in view.glob('*.def')];ids={x['guid'] for x in all_views};self.assertTrue(all(x['propertiesByName']['viewDefinitionName'] in ids for x in menus));boards=[x for x in all_views if any(c.get('type')=='com-yrell-kanban-board' for c in walk(x))];self.assertEqual([x['name'] for x in boards],['com.yrell.kanban:Case Kanban']);self.assertEqual(menus[0]['propertiesByName']['viewDefinitionName'],boards[0]['guid'])
  # Verify all native view action references and container entries, not just shell links.
  for v in all_views:
   for c in walk(v):
    ref=c.get('propertiesByName',{}).get('viewDefinitionName');self.assertTrue(not ref or ref in ids,(v['name'],ref))
  ct=(root/'container/com.yrell.kanban.def').read_text();self.assertEqual(int(re.search(r'num-references\s*:\s*(\d+)',ct).group(1)),ct.count('reference {'))
  rec_names={definition(p)['name'] for p in (root/'record').glob('*.def')};view_names={x['name'] for x in all_views};self.assertEqual(set(re.findall(r'^   object         : (com\.yrell\.kanban:.*)$',ct,re.M)),rec_names);self.assertEqual(set(re.findall(r'type           : 16\n   datatype       : 1\n   value          : 4\\\d+\\(com\.yrell\.kanban:[^\\]+)\\',ct)),view_names)
  self.assertNotIn('YK Demo',ct);self.assertNotIn('Case Kanban Shared',ct)
  registration=(ROOT/'library/src/view-components/yrell-kanban/yrell-kanban-registration.module.ts').read_text();self.assertIn('enableExpressionEvaluation:false',registration)
 def test_area_configs_match_views_and_registration(self):
  for filename,view in [('case-shared','Case Kanban')]:
   a=json.loads((ROOT/'config'/('area-'+filename+'.json')).read_text());d=json.loads('\n'.join(re.findall(r'^   definition     : (.*)$',(ROOT/'app/definitions/db/view'/(view+'.def')).read_text(),re.M)))
   def walk(x):
    for c in x.get('componentDefinitions',[]):yield c;yield from walk(c)
   props=next(c['propertiesByName'] for c in walk(d) if c.get('type')=='com-yrell-kanban-board');self.assertEqual(json.loads(props['areaJson']),a)
  registration=(ROOT/'library/src/view-components/yrell-kanban/yrell-kanban-registration.module.ts').read_text()
  for prop in ['cardLinkTemplate','allowLaneMove']:self.assertIn("'"+prop+"'",registration)
 def test_catalogue_mode_demo_and_registration(self):
  for view in ['Case Kanban']:
   d=json.loads('\n'.join(re.findall(r'^   definition     : (.*)$',(ROOT/'app/definitions/db/view'/(view+'.def')).read_text(),re.M)))
   def walk(x):
    for c in x.get('componentDefinitions',[]):yield c;yield from walk(c)
   props=next(c['propertiesByName'] for c in walk(d) if c.get('type')=='com-yrell-kanban-board');self.assertEqual(props['displayMode'],'catalogue')
  base=ROOT/'library/src/view-components/yrell-kanban';registration=(base/'yrell-kanban-registration.module.ts').read_text();self.assertIn("'displayMode','selectedBoardKey'",registration)
  template=(base/'runtime/yrell-kanban.component.html').read_text();self.assertIn("*ngIf=\"mode==='selector'\" aria-label=\"Board\"",template);self.assertIn('returnToCatalogue()',template)
 def test_native_board_deep_links(self):
  base=ROOT/'library/src/view-components/yrell-kanban';reg=(base/'yrell-kanban-registration.module.ts').read_text();model=(base/'design/yrell-kanban-design.model.ts').read_text();self.assertIn("{name:'linkedBoardKey',type:ViewComponentPropertyType.String,enableExpressionEvaluation:true}",reg);self.assertRegex(reg,r"'boardKey'.*enableExpressionEvaluation:false");self.assertIn("component:ExpressionFormControlComponent",model)
  for view in ['Case Kanban']:
   d=json.loads('\n'.join(re.findall(r'^   definition     : (.*)$',(ROOT/'app/definitions/db/view'/(view+'.def')).read_text(),re.M)))
   self.assertEqual(d['inputParams'],[{'name':'boardKey'}]);props=d['componentDefinitions'][0]['componentDefinitions'][0]['propertiesByName'];self.assertEqual(props['linkedBoardKey'],'${view.inputParams.boardKey}');self.assertEqual(props['boardUrlTemplate'],'/helix/index.html#/com.yrell.kanban/view/com.yrell.kanban:'+view.replace(' ','%20')+'?boardKey={boardKey}')
 def test_quick_filter_toolbar_value_only(self):
  template=(ROOT/'library/src/view-components/yrell-kanban/runtime/yrell-kanban.component.html').read_text()
  toolbar=template.split('<div class="yk-toolbar"',1)[1].split('<p class="yk-error"',1)[0]
  self.assertIn('{{filterValueLabel(f)}}',toolbar);self.assertNotIn('{{filterLabel(f)}}',toolbar)
  self.assertIn('[title]="filterLabel(f)"',toolbar);self.assertIn('[attr.aria-label]="filterLabel(f)"',toolbar)
  self.assertIn('clearFilters()',toolbar);self.assertIn('clearSearch()',toolbar)
 def test_quick_filter_text_only_and_centered(self):
  base=ROOT/'library/src/view-components/yrell-kanban'
  template=(base/'runtime/yrell-kanban.component.html').read_text();css=(base/'runtime/yrell-kanban.component.scss').read_text();design=(base/'design/yrell-kanban-design.component.scss').read_text()
  toolbar=template.split('<div class="yk-toolbar"',1)[1].split('<p class="yk-error"',1)[0]
  self.assertNotIn('yk-filter-check',template+css);self.assertNotIn('✓',toolbar)
  buttons=re.findall(r'<button[^>]*class="yk-filter(?: yk-filter-item)?"[^>]*>(.*?)</button>',toolbar,re.S);self.assertEqual(len(buttons),2);self.assertCountEqual(buttons,['{{filterValueLabel(f)}}',"{{tr('Mina','Mine')}}"])
  self.assertIn('[attr.aria-pressed]="activeQuick.has(i)"',toolbar);self.assertIn('[attr.aria-pressed]="mine"',toolbar)
  style=re.search(r'\.yk-root \.yk-filter\{([^}]+)\}',css).group(1)
  for rule in ('justify-content:center','text-align:center','padding:5px 12px','font-weight:500'):self.assertIn(rule,style)
  self.assertIn('justify-content:center;text-align:center',design);self.assertIn('[aria-busy="true"] .yk-filter:disabled{opacity:1;cursor:wait}',css)
  final=css.split('/* 0.9.9: Jira-style text actions',1)[1]
  self.assertIn('border-radius:var(--yk-radius-control)',final);self.assertIn('background:var(--yk-filter-active-bg,var(--yk-accent))',final);self.assertIn('color:var(--yk-filter-active-fg,var(--yk-primary-fg,#fff))',final)
  self.assertNotIn('<option value="auto">',template)
 def test_toolbar_count_and_static_title(self):
  base=ROOT/'library/src/view-components/yrell-kanban/runtime';html=(base/'yrell-kanban.component.html').read_text();css=(base/'yrell-kanban.component.scss').read_text()
  meta=html.split('<div class="yk-toolbar-meta">',1)[1].split('</div>',1)[0];self.assertLess(meta.index('yk-filter-status'),meta.index('yk-count'))
  self.assertIn('.yk-toolbar-meta .yk-count{margin-left:0}',css);self.assertNotIn('button.yk-card-title:not(:disabled):hover',css);self.assertIn('<div class="yk-card-title" [title]="fullTitle(item)">',html);self.assertNotIn('class="yk-card-title" (click)',html);self.assertIn('[attr.draggable]="canStartCardDrag?',html);self.assertIn('cursor:move;',css);self.assertIn('.yk-root .yk-card a[href]',css)
 def test_runtime_template_balanced(self):
  from html.parser import HTMLParser
  class P(HTMLParser):
   def __init__(self):super().__init__();self.stack=[]
   def handle_starttag(self,tag,attrs):
    if tag not in ['input','img','br','hr']:self.stack.append(tag)
   def handle_endtag(self,tag):
    if not self.stack or self.stack.pop()!=tag:raise AssertionError('Unbalanced template: '+tag)
  p=P();p.feed((ROOT/'library/src/view-components/yrell-kanban/runtime/yrell-kanban.component.html').read_text());self.assertEqual(p.stack,[])
  p=P();p.feed((ROOT/'library/src/view-components/yrell-kanban/design/yrell-kanban-design.component.html').read_text());self.assertEqual(p.stack,[])
 def test_upgrade_package_rejects_seed_files(self):
  with tempfile.TemporaryDirectory() as t:
   p=Path(t)/'test.zip';j=io.BytesIO()
   with zipfile.ZipFile(j,'w') as z:z.writestr('META-INF/MANIFEST.MF','Bundle-SymbolicName: com.yrell.kanban\nBundle-Version: 0.7.6\nRxBundle-IsApplication: true\nRxBundle-Dependencies: com.yrell.kanban.lib;0.7.6\n')
   root=ROOT/'app/definitions';env={**os.environ,'YK_UPGRADE':'1','YK_SEED_CASE_DEMO':'0'}
   for seeds in [False,True]:
    with zipfile.ZipFile(p,'w') as z:
     z.writestr('com.yrell.kanban-0.7.6.jar',j.getvalue())
     for f in root.rglob('*'):
      if f.is_file() and (seeds or f.suffix not in {'.data','.options'}):z.write(f,str(f.relative_to(root)))
    r=subprocess.run(['python3',str(ROOT/'tools/verify-package.py'),str(p),'app','0.7.6'],env=env,capture_output=True,text=True);self.assertEqual(r.returncode==0,not seeds)
 def test_no_legacy_sdk(self):self.assertFalse((ROOT/'library/.sdk-project').exists())
 def test_deploy_password(self):
  s=(ROOT/'tools/common.sh').read_text();self.assertIn('read -r -s',s);self.assertIn('http://ars.sandbox:8008',s);self.assertIn(':-dice',s)
 def test_sync_registration(self):
  with tempfile.TemporaryDirectory() as t:
   p=Path(t);(p/'pom.xml').touch();d=p/'bundle/src/main/webapp/libs/example/src/lib';d.mkdir(parents=True);module=d/'example.module.ts';module.write_text('import { NgModule } from "@angular/core";\n@NgModule({ imports: [] })\nexport class ExampleModule {}\n')
   for _ in range(2):subprocess.run(['node',str(ROOT/'tools/sync-sdk.mjs'),t],check=True,capture_output=True)
   self.assertEqual(module.read_text().count('YrellKanbanRegistrationModule'),2);self.assertTrue((d/'shared/data-adapters.ts').is_file())
 def test_auth_wiring(self):
  with tempfile.TemporaryDirectory() as t:
   p=Path(t)/'pom.xml';p.write_text('<project><properties><developerUserName>developer</developerUserName><developerPassword>secret</developerPassword><webUrl>old</webUrl></properties></project>')
   subprocess.run(['python3',str(ROOT/'tools/ensure-sdk-helix-auth.py'),str(p)],check=True,capture_output=True);self.assertNotIn('secret',p.read_text());self.assertIn('${env.HELIX_PASSWORD}',p.read_text())
if __name__=='__main__':unittest.main(verbosity=2)
