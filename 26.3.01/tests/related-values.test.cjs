const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {assertArea,effectiveBoard,fromLegacy,assertPreferences}=require(path.join(process.argv[2],'board-area.js'));
const {resolveBoardLookups,savedSearches,searchBase,plannedUpdates}=require(path.join(process.argv[2],'related-values.js'));
const {NativeAdapter}=require(path.join(process.argv[2],'data-adapters.js'));
const {projectBoard}=require(path.join(process.argv[2],'board-projection.js'));
const {boardQualification}=require(path.join(process.argv[2],'qualification.js'));
const root=process.argv[3], config=n=>JSON.parse(fs.readFileSync(path.join(root,n==='shared'?'config/area-case-shared.json':'tests/fixtures/config/area-case-'+n+'.json'))),signal=new AbortController().signal,ctx=new Map();let count=0;
async function test(name,fn){await fn();console.log('PASS',name);count++;}
(async()=>{
const a=config('it'),f=a.fields[0],ty=a.fields[1].id,b=fromLegacy(a,a.defaultBoard),base=f.lookup.updates[0].source;
const records=(c)=>{const source=a.fields.find(f=>f.lookup?.record===c.dataset.recordDefinition)?.lookup;if(source){if(source.record===f.lookup.record)return [{379:'s1',[source.key]:101,[source.label]:'Ny',[base]:0},{379:'s2',[source.key]:102,[source.label]:'Pågår',[base]:1}];return [{379:'other',[source.key]:source.record.endsWith('User')?'demo.1.01':1,[source.label]:'Exempel'}];}if(c.dataset.recordDefinition===f.transitions.record)return [{379:'t1',[f.transitions.from]:101,[f.transitions.to]:102,[f.transitions.contextField]:1}];throw Error('Unexpected lookup');};
const resolve=()=>resolveBoardLookups(a,effectiveBoard(a,b),async c=>records(c),signal,ctx);
await test('all native and AR demo areas validate',()=>{for(const n of fs.readdirSync(path.join(root,'config')).filter(x=>x.startsWith('area-case-'))){const a=JSON.parse(fs.readFileSync(path.join(root,'config',n)));assertArea(a);const p=fromLegacy(a,a.defaultBoard);assertPreferences(a,p);effectiveBoard(a,p);}for(const n of fs.readdirSync(path.join(root,'app/demo/case/developer-studio')).filter(x=>x.startsWith('area-'))){const a=JSON.parse(fs.readFileSync(path.join(root,'app/demo/case/developer-studio',n)));assertArea(a);assert.equal(a.defaultBoard.dataset.recordIdField,1);}});
await test('lookup creates typed empty destinations and excludes unknown cards',async()=>{const c=await resolve();assert.deepEqual(c.grouping.column.values.map(x=>x.value),[101,102]);const g=c.grouping.swimlane.fieldId;const p=projectBoard([{379:'r1',[f.id]:101,[g]:1},{379:'r2',[f.id]:999,[g]:1}],c,b,'',new Set(),'sv');assert.equal(p.base.length,1);assert.equal(p.columns.length,2);assert.equal(p.counts.get('102')||0,0);});
await test('status transition and mapped real base status update use one native save',async()=>{const c=await resolve(), row={379:'r1',[f.id]:101,[ty]:1,7:0,[c.grouping.swimlane.fieldId]:1},writes=[];let saves=0;const record={getFieldValue:id=>row[id],setFieldValue:(id,v)=>{writes.push([id,v]);row[id]=v}};const adapter=new NativeAdapter({page:async()=>[{...row}],get:async()=>record,save:async()=>{saves++}});await adapter.move(c,'r1','101',102,signal);assert.equal(saves,1);assert.deepEqual(writes,[[f.id,102],[7,1]]);assert.throws(()=>plannedUpdates(c,[{field:f.id,value:101}],id=>row[id]),/Transition/);assert.throws(()=>plannedUpdates(c,[{field:f.id,value:102}],id=>id===f.id?101:2),/Transition/);});
await test('fresh DataPage validates transition when SDK getter lacks context; stale or denied reads never save',async()=>{
 const c=await resolve(), row={379:'r1',[f.id]:101,[ty]:1,7:0,[c.grouping.swimlane.fieldId]:1}, writes=[];let saves=0,reads=0,mode='ok';
 const record={getFieldValue:id=>id===ty?undefined:String(row[id]),setFieldValue:(id,v)=>{writes.push([id,v]);row[id]=v}};
 const adapter=new NativeAdapter({page:async(name,fields,size,start,q)=>{reads++;assert.equal(name,c.dataset.recordDefinition);assert(fields.includes(ty));assert.equal(size,2);assert.equal(start,0);assert.equal(q,"'379' = \"r1\"");if(mode==='denied')throw {status:403,error:{message:'Access denied'}};if(mode==='missing')return [];if(mode==='stale')return [{...row,[f.id]:102}];if(mode==='context')return [{...row,[ty]:2}];return [{...row}];},get:async()=>record,save:async()=>{saves++}});
 for(const [m,pattern] of [['denied',/403/],['missing',/missing/],['stale',/changed/],['context',/Transition/]]){mode=m;await assert.rejects(adapter.move(c,'r1','101',102,signal),pattern);}
 assert.equal(saves,0);assert.deepEqual(writes,[]);mode='ok';await adapter.move(c,'r1','101',102,signal);assert.equal(reads,5);assert.equal(saves,1);assert.deepEqual(writes,[[f.id,102],[7,1]]);
});
await test('IT-DICE-3 status 103 to 105 with DataPage numeric fields and inconsistent SDK context getter',async()=>{
 const a=config('shared'),{query,fixtures}=require('./case-move-fixture.cjs')(root),c=await resolveBoardLookups(a,effectiveBoard(a,fromLegacy(a,a.defaultBoard)),async q=>query(q),signal,ctx);
 const row={...fixtures.Case.find(r=>r[a.defaultBoard.dataset.idFieldId]==='IT-DICE-3')},id=row[379],status=c.grouping.column.fieldId,scope=a.scopeField;
 assert.equal(String(row[status]),'103');assert.equal(String(row[scope]),'1');const writes=[];let saves=0;
 const rec={getFieldValue:f=>f===scope?undefined:row[f],setFieldValue:(f,v)=>{writes.push([f,v]);row[f]=v;}};
 const port={page:async(name,fields,size,start,qual)=>{assert.equal(qual,"'379' = \""+id+"\"");return [Object.fromEntries(fields.map(f=>[f,[status,scope,7,536870918,536870919].includes(f)?Number(row[f]):row[f]]))];},get:async()=>rec,save:async()=>{saves++}};
 const adapter=new NativeAdapter(port);await assert.rejects(adapter.move(c,id,'103',102,signal),/Transition/);assert.equal(saves,0);await adapter.move(c,id,'103',105,signal);assert.equal(saves,1);assert.deepEqual(writes,[[status,105],[7,2]]);
});
await test('membership checks the new group and the new user together',()=>{const c=effectiveBoard(a,b),g=a.fields[3].id,u=a.fields[4].id;c.membershipRules=[{field:u,contextField:g,allowEmpty:true,pairs:[{value:'erik',context:20}]}];const read=id=>id===g?10:'anna';assert.equal(plannedUpdates(c,[{field:g,value:20},{field:u,value:'erik'}],read).get(u),'erik');assert.throws(()=>plannedUpdates(c,[{field:g,value:20}],read),/membership/);});
await test('stored search is selected by ID, refreshed and AND-combined with fixed scope',async()=>{const s=a.savedSearch,p={...b,savedSearchId:'mine'};let query=`'${ty}' = 1`;const read=async c=>{assert.equal(c.dataset.recordDefinition,s.record);assert.equal(c.dataset.recordIdField,379);return [{379:'sr',[s.key]:'mine',[s.label]:'Min sökning',[s.expression]:query}];};let searches=await savedSearches(a,read,signal,ctx);assert.equal(searchBase(a,"'7' != 4",p,searches),`('7' != 4) AND ('${ty}' = 1)`);query=`'${ty}' = 2`;searches=await savedSearches(a,read,signal,ctx);assert(searchBase(a,"'7' != 4",p,searches).includes('= 2'));assert(boardQualification(a,searchBase(a,"'7' != 4",p,searches),[{field:ty,value:'1'}]).includes('AND'));query="'1' = 0";searches=await savedSearches(a,read,signal,ctx);assert(searches[0].error);assert.throws(()=>searchBase(a,'',p,searches));assert.throws(()=>searchBase(a,'',p,[]));assert.equal(searchBase(a,'fixed',b,[]),'fixed');});
await test('related source failures and duplicate keys fail closed',async()=>{await assert.rejects(resolveBoardLookups(a,effectiveBoard(a,b),async()=>{throw Error('access denied')},signal,ctx),/access denied/);await assert.rejects(resolveBoardLookups(a,effectiveBoard(a,b),async c=>{const r=records(c);return [...r,...r]},signal,ctx),/duplicate/);});
await test('real Case demo string-encoded lookup keys, status, context and base status save as numbers',async()=>{
 const {fixtures,query}=require('./case-move-fixture.cjs')(root);const c=await resolveBoardLookups(a,effectiveBoard(a,b),async x=>query(x),signal,ctx);
 const row={...fixtures.Case.find(r=>r[a.defaultBoard.dataset.idFieldId]==='IT-1001')};const id=row[379],writes=[];let saves=0;
 assert.equal(row[f.id],'101');assert.equal(row[ty],'1');const target=c.grouping.column.values.find(v=>v.key==='102');assert.equal(target.value,102);
 const record={getFieldValue:id=>row[id],setFieldValue:(id,v)=>{writes.push([id,v]);row[id]=v}};const adapter=new NativeAdapter({page:async()=>[{...row}],get:async()=>record,save:async()=>{saves++}});
 await assert.rejects(adapter.move(c,id,'101',103,signal),/Transition/);assert.equal(saves,0);assert.deepEqual(writes,[]);
 await adapter.move(c,id,'101',target.value,signal);assert.equal(saves,1);assert.deepEqual(writes,[[f.id,102],[7,1]]);
});
await test('real dispatcher membership allows numeric context strings but not different character identities',async()=>{
 const {fixtures,query}=require('./case-move-fixture.cjs')(root);const d=config('dispatch'),c=await resolveBoardLookups(d,d.defaultBoard,async x=>query(x),signal,ctx);const rule=c.membershipRules[0];const pair=rule.pairs.find(p=>p.value==='demo.1.01');assert(pair);assert.equal(typeof pair.context,'number');
 const plan=plannedUpdates(c,[{field:rule.field,value:pair.value}],id=>id===rule.contextField?String(pair.context):'');assert.equal(plan.get(rule.field),pair.value);
 assert.throws(()=>plannedUpdates(c,[{field:rule.field,value:pair.value}],id=>id===rule.contextField?'999999':''),/membership/);
 const {normalizeNativeValue}=require(path.join(process.argv[2],'related-values.js'));assert.equal(normalizeNativeValue({},'001'),'001');assert.equal(normalizeNativeValue({numeric:true,integer:true},'101'),101);assert.equal(normalizeNativeValue({numeric:true,integer:true},'1.5'),'1.5');
});
await test('AR User Group List is split into whole numeric IDs and intersected with qualified Group source',async()=>{
 const {myGroupKeys,membershipContexts}=require(path.join(process.argv[2],'related-values.js'));
 assert.deepEqual(membershipContexts('1;299982;10000;111021; 10000;', {numeric:true,integer:true},';'),[1,299982,10000,111021]);
 assert.deepEqual(membershipContexts(['001','1'],{},';'),['001','1']);assert.deepEqual(membershipContexts(null,{numeric:true},';'),[]);
 assert.throws(()=>membershipContexts('10000;invalid;',{numeric:true,integer:true},';'),/Invalid membership/);
 const a=config('shared'),assignee=a.fields.find(f=>f.id===a.myAssigneeField),group=a.fields.find(f=>f.id===assignee.membership.primaryContextField);
 assignee.membership={record:'User',recordId:1,valueField:101,contextField:104,primaryContextField:group.id,contextDelimiter:';',qualification:"'101' != $NULL$"};
 group.lookup={record:'Group',recordId:1,key:105,label:106,mode:'all',qualification:"'105' >= 10000"};assertArea(a);
 const read=async q=>{assert.equal(q.dataset.recordIdField,1);if(q.dataset.recordDefinition==='User'){assert(q.dataset.qualification.includes("'101' = $USER$"));return [{104:'1;299982;10000;111021;'}];}assert.equal(q.dataset.recordDefinition,'Group');assert.equal(q.dataset.qualification,"'105' >= 10000");return [{105:10000,106:'Support'},{105:100000,106:'Not a member'},{105:111021,106:'Operations'}];};
 assert.deepEqual(await myGroupKeys(a,read,signal,ctx),['10000','111021']);
 const c=effectiveBoard(a,fromLegacy(a,a.defaultBoard));c.membershipRules=[{field:assignee.id,contextField:group.id,allowEmpty:false,pairs:membershipContexts('10000;111021;',{numeric:true,integer:true},';').map(context=>({value:'dice',context}))}];c.relatedFieldTypes={[group.id]:{numeric:true,integer:true}};
 assert.equal(plannedUpdates(c,[{field:group.id,value:111021}],id=>id===assignee.id?'dice':10000).get(group.id),111021);assert.throws(()=>plannedUpdates(c,[{field:group.id,value:100000}],id=>id===assignee.id?'dice':10000),/membership/);
});
await test('parent/child relations use native read-only data, deduplicate links and show readable endpoints outside the board',async()=>{
 const {cardRelations}=require(path.join(process.argv[2],'related-values.js'));const a=config('shared'),cfg=a.cardRelations;assertArea(a);
 const key=cfg.primaryKey,id=a.defaultBoard.dataset.idFieldId,title=a.defaultBoard.dataset.titleFieldId,status=a.retention.terminalField;
 const parent={[key]:'P',[id]:'IT-P',[title]:'Parent',[status]:101},child={[key]:'C',[id]:'IT-C',[title]:'Task',[status]:106},other={[key]:'O',[id]:'IT-O',[title]:'Open task',[status]:103};
 const edge=(from,to,type=2)=>({[cfg.from]:from,[cfg.to]:to,[cfg.type]:type});let calls=0;
 const read=async q=>{calls++;assert(q.readOnly);if(q.dataset.recordDefinition===cfg.record)return [edge('P','C'),edge('P','O'),edge('P','C'),edge('P','HIDDEN'),edge('C','C'),edge('P','O',1)];assert(q.dataset.qualification.includes('"O"'));return [other];};
 const result=await cardRelations(a,[parent,child],read,signal,ctx);assert.equal(calls,2);const group=result.get('P')[0];assert.equal(group.items.length,2);assert.equal(group.done,1);assert(group.progress);assert.equal(result.get('C')[0].items[0].key,'IT-P');assert(!result.has('HIDDEN'));assert(!result.has('O'));
 const incoming=await cardRelations(a,[child],async q=>q.dataset.recordDefinition===cfg.record?[edge('P','C')]:[parent],signal,ctx);assert.equal(incoming.get('C')[0].items[0].title,'Parent');
});
await test('shared catalogue supports lane-specific status sets and single-scope alternatives',async()=>{
 const {applyColumnScope}=require(path.join(process.argv[2],'related-values.js'));const a=config('shared'),{query,fixtures}=require('./case-move-fixture.cjs')(root),pref=fromLegacy(a,a.defaultBoard),scope=a.scopeField,status=pref.column,group=a.fields.find(f=>f.label==='CaseAssignmentGroupId').id;
 const c=await resolveBoardLookups(a,effectiveBoard(a,pref),async q=>query(q),signal,ctx),r=projectBoard(fixtures.Case,c,pref,'',new Set(),'sv-SE');
 assert.equal(r.lanes.length,5);assert.equal(r.laneColumns.get('1').length,7);assert.equal(r.laneColumns.get('3').length,7);assert(r.laneColumns.get('1').every(x=>Number(x.key)>=100&&Number(x.key)<200));assert(r.laneColumns.get('3').every(x=>Number(x.key)>=300&&Number(x.key)<400));
 assert.throws(()=>assertPreferences(a,{...pref,lane:group}),/scope/);const single={...pref,lane:group,filters:[{field:scope,value:'3'}],filterMode:'anyPerField'};assertPreferences(a,single);const raw=await resolveBoardLookups(a,effectiveBoard(a,single),async q=>query(q),signal,ctx);assert.equal(applyColumnScope(a,raw,single).grouping.column.values.length,7);
 const multi={...pref,filters:[{field:scope,value:'1'},{field:scope,value:'3'}],filterMode:'anyPerField'};const pm=projectBoard(fixtures.Case,c,multi,'',new Set(),'sv-SE');assert.deepEqual(pm.lanes.map(x=>x.key),['1','3']);
});
await test('terminal retention supports seconds, milliseconds, ISO and unlimited; saved quick filters narrow without dropping base',()=>{
 const {recentTerminal}=require(path.join(process.argv[2],'board-projection.js'));const {savedQuickFilters}=require(path.join(process.argv[2],'related-values.js'));const now=Date.UTC(2026,11,2),a=config('shared'),ret=a.retention;
 const row={[ret.terminalField]:106,[ret.modifiedField]:(now-8*86400000)/1000};assert(!recentTerminal(row,ret,7,now));assert(recentTerminal(row,ret,0,now));assert(recentTerminal({...row,[ret.modifiedField]:now-2*86400000},ret,7,now));assert(recentTerminal({...row,[ret.modifiedField]:new Date(now-86400000).toISOString()},ret,7,now));assert(recentTerminal({...row,[ret.terminalField]:103},ret,7,now));
 const searches=[{id:'Q',name:'Mine',qualification:"'"+a.myAssigneeField+"' = $USER$"}];const filter={field:0,value:'',savedSearchId:'Q',label:'Mine'};assert.equal(savedQuickFilters([filter],searches)[0].qualification,searches[0].qualification);assert.throws(()=>savedQuickFilters([filter],[]),/unavailable/);
});
await test('all twelve shipped shared boards validate and resolve against the actual Case fixtures',async()=>{
 const {execFileSync}=require('node:child_process');const {applyColumnScope}=require(path.join(process.argv[2],'related-values.js'));
 const prefs=JSON.parse(execFileSync('python3',['-c',"import sys,json,re,xml.etree.ElementTree as E; from pathlib import Path; s=Path(sys.argv[1]).read_text(); x=E.fromstring(''.join(re.findall(r'^   data           : (.*)$',s,re.M)).replace(chr(1),chr(10))); print(json.dumps([json.loads(next(e.text for e in row if e.tag.endswith('Board_JSON'))) for row in x]))",path.join(root,'app/definitions/db/record/CaseBoard.data')],{encoding:'utf8'}));
 const a=config('shared'),{query,fixtures}=require('./case-move-fixture.cjs')(root);assert.equal(prefs.length,12);
 for(const pref of prefs){assertPreferences(a,pref);const raw=await resolveBoardLookups(a,effectiveBoard(a,pref),async q=>query(q),signal,ctx),c=applyColumnScope(a,raw,pref),p=projectBoard(fixtures.Case,c,pref,'',new Set(),'sv-SE');assert(p.base.length>0,pref.name);if(pref.boardKey.endsWith('-HYBRID'))assert.deepEqual(c.grouping.column.values.map(v=>v.key),['101','102','103','104']);if(pref.boardKey.endsWith('-DISPATCH')){assert.equal(c.grouping.column.values.length,6);assert(c.move.enabled);assert(c.laneMoveEnabled);}if(pref.boardKey.endsWith('-BASE'))assert(!c.move.enabled);}
});
console.log(count+' RELATED VALUES TESTS PASSED');})().catch(e=>{console.error(e);process.exitCode=1;});
