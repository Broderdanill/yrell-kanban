const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const root=process.argv[3],get=n=>require(path.join(process.argv[2],n+'.js'));
const {fromLegacy,reconcilePreferences,effectiveBoard,assertPreferences}=get('board-area');
const {resolveBoardLookups,applyColumnScope,plannedUpdates}=get('related-values');
const {projectBoard}=get('board-projection');const {orderCell,sectionLaneKey,splitSectionLane}=get('manual-order');
const {fieldsFor,fieldValue,keyOf}=get('kanban-core');const {NativeAdapter}=get('data-adapters');const {decodeSettings}=get('personal-storage');const {appearanceTheme,contrast}=get('area-theme');
const signal=new AbortController().signal;
(async()=>{
 const a=JSON.parse(fs.readFileSync(path.join(root,'config/area-case-shared.json'))),scope=a.scopeField,old=fromLegacy(a,a.defaultBoard),group=a.fields.find(f=>f.label==='CaseAssignmentGroupId').id,status=old.column;
 const {pref,adjusted}=reconcilePreferences(a,old);assert(adjusted);assert.equal(pref.section,scope);assert.equal(pref.lane,null);assert.deepEqual(pref.filters,old.filters);assert.deepEqual(pref.columns,old.columns);
 const oldKey=orderCell(effectiveBoard(a,old),'1','101');assert.equal(orderCell(effectiveBoard(a,pref),sectionLaneKey('1','__ALL__'),'101'),oldKey);
 const p={...pref,lane:group,moveLane:false,filters:[{field:scope,value:'1'},{field:scope,value:'3'}],filterMode:'anyPerField'};
 assertPreferences(a,p);const {singleScopeValid,assertArea}=get('board-area');assert.equal(singleScopeValid(a,p),true);const locked={...a,singleScope:true};assertArea(locked);assert.equal(singleScopeValid(locked,p),false);assert.equal(singleScopeValid(locked,{...p,filters:[]}),false);assert.equal(singleScopeValid(locked,{...p,filters:[p.filters[0]]}),true);assertPreferences(locked,p);assert.throws(()=>assertPreferences(a,{...p,lane:scope}),/overlaps/);
 const {query,fixtures}=require('./case-move-fixture.cjs')(root);const b=applyColumnScope(a,await resolveBoardLookups(a,effectiveBoard(a,p),async q=>query(q),signal,{},fixtures.Case,undefined,p),p);
 assert(fieldsFor(b).includes(scope));const result=projectBoard(fixtures.Case,b,p,'',new Set(),'sv-SE',undefined,undefined,undefined,undefined,{scopeField:scope});
 assert.deepEqual(result.sections.map(s=>s.key),['1','3']);assert.equal(result.sections[0].columns.length,7);assert.equal(result.sections[1].columns.length,7);assert(result.sections[0].columns.every(c=>+c.key>=100&&+c.key<200));assert(result.sections[1].columns.every(c=>+c.key>=300&&+c.key<400));
 assert(result.sections.every(s=>s.lanes.length>0));assert.equal(result.sections.reduce((n,s)=>n+s.count,0),result.filtered.length);const seen=[];for(const s of result.sections)for(const l of s.lanes){const [section,lane]=splitSectionLane(l.key);assert.equal(section,s.key);for(const col of s.columns)for(const row of result.cells.get(l.key)?.get(col.key)||[]){assert.equal(keyOf(fieldValue(row,scope)),s.key);assert.equal(keyOf(fieldValue(row,group)),lane);seen.push(row[379]);}}assert.equal(new Set(seen).size,seen.length);assert.equal(seen.length,result.filtered.length);
 assert.notEqual(orderCell(b,sectionLaneKey('1','same'),'101'),orderCell(b,sectionLaneKey('3','same'),'101'));assert.deepEqual(splitSectionLane(sectionLaneKey('a|b','["x"]')),['a|b','["x"]']);
 const empty=projectBoard([],b,p,'',new Set(),'sv-SE',undefined,undefined,undefined,undefined,{scopeField:scope});assert.equal(empty.sections.length,2);assert.equal(empty.sections[0].columns.length,7);
 const row=fixtures.Case.find(r=>String(r[scope])==='1'&&String(r[status])==='103');assert(row);const change=plannedUpdates(b,[{field:status,value:105}],f=>fieldValue(row,f));assert.equal(change.get(status),105);
 const unsafe={...b,additionalMoveField:{field:scope,value:3}};assert.throws(()=>plannedUpdates(unsafe,[{field:status,value:105}],f=>fieldValue(row,f)),/Moving between sections/);
 let saved=0;const actual={...row};const rec={getFieldValue:f=>actual[f],setFieldValue:(f,v)=>{actual[f]=v}};const port={get:async()=>rec,page:async()=>[{...actual,[scope]:3}],save:async()=>{saved++}};const adapter=new NativeAdapter(port);
 await assert.rejects(adapter.move(b,keyOf(row[379]),'103',105,signal,undefined,{field:scope,key:'1'}),/Section changed/);assert.equal(saved,0);
 port.page=async()=>[{...actual}];await adapter.move(b,keyOf(row[379]),'103',105,signal,undefined,{field:scope,key:'1'});assert.equal(saved,1);assert.equal(actual[status],105);assert.equal(String(actual[scope]),'1');
 const view=decodeSettings(JSON.stringify({version:1,views:[['B',{quick:[],lanes:[sectionLaneKey('1','A')],laneField:group,sectionField:scope,sections:['3'],mine:false}]]})).views[0][1];assert.equal(view.sectionField,scope);assert.deepEqual(view.sections,['3']);assert.equal(view.lanes.length,1);
 for(const mode of ['light','dark']){const vars=appearanceTheme({themeBoard:'#1e384f',themeColumn:'#eab308',themePrimary:'#7733bb'},mode);assert(contrast(vars['--yk-canvas'],vars['--yk-canvas-fg'])>=4.5);assert(contrast(vars['--yk-track'],vars['--yk-track-fg'])>=4.5);}
 console.log('PASS section migration, independent swimlanes/status columns, selected empty sections, order, stale-section native guard, theme, personal storage');
})().catch(e=>{console.error(e);process.exit(1)});
