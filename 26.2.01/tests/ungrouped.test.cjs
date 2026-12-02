const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const [out,root]=process.argv.slice(2);const get=n=>require(path.join(out,n+'.js'));
const {assertConfig,fieldsFor,UNGROUPED_COLUMN:U,validMove}=get('kanban-core');
const {fromLegacy,effectiveBoard,assertPreferences,assertArea,reconcilePreferences,simpleArea}=get('board-area');
const {projectBoard}=get('board-projection');const {NativeAdapter}=get('data-adapters');
const {draftFrom,buildNativeArea,metadataFields}=get('native-mapping');
const area=JSON.parse(fs.readFileSync(path.join(root,'tests/fixtures/config/area-tasks.json'))),old=fromLegacy(area,area.defaultBoard),col=old.column,lane=old.lane;
const a=structuredClone(area);a.allowLaneMove=true;a.fields.find(f=>f.id===lane).write=true;
const p={...structuredClone(old),column:null,columns:[],move:false,aliases:[],wip:[],moveLane:true};
const b=effectiveBoard(a,p),d=b.dataset,rows=[{379:'1',[d.idFieldId]:'A',[d.titleFieldId]:'Alpha',[col]:'TODO',[lane]:'Platform'},{379:'2',[d.idFieldId]:'B',[d.titleFieldId]:'Beta',[col]:'DONE',[lane]:'Integration'},{379:'3',[d.idFieldId]:'C',[d.titleFieldId]:'Gamma',[col]:'REVIEW',[lane]:'Platform'}];
const projection=(pref=p,q='',quick=new Set())=>projectBoard(rows,effectiveBoard(a,pref),pref,q,quick,'en');
const signal=new AbortController().signal;let n=0;async function test(name,fn){await fn();n++;console.log('PASS',name)}
(async()=>{
 await test('ungrouped board retains real data source and qualification',()=>{assert.equal(b.grouping.column,null);assert.deepEqual(b.dataset,a.defaultBoard.dataset);assert.equal(b.move.enabled,false);assert(!validMove(b,U,'DONE'));assert.equal(b.grouping.swimlane.fieldId,lane);assert(b.laneMoveEnabled);});
 await test('all rows appear exactly once with swimlanes',()=>{const v=projection();assert.deepEqual(v.columns,[{key:U,label:''}]);assert.equal(v.filtered.length,3);assert.equal(v.cells.get('Platform').get(U).length,2);assert.equal(v.cells.get('Integration').get(U).length,1);});
 await test('no lanes and no columns yields one ungrouped collection',()=>{const v=projection({...p,lane:null,moveLane:false});assert.equal(v.cells.get('__ALL__').get(U).length,3);});
 await test('base filter, search, quick filter and sort remain independent',()=>{const v=projection({...p,filters:[{field:lane,value:'Platform'}],quickFilters:[{field:col,value:'REVIEW'}]},'Gamma',new Set([0]));assert.equal(v.base.length,2);assert.equal(v.filtered.length,1);assert.equal(v.filtered[0][379],'3');});
 await test('empty result retains a valid implicit bucket',()=>{const v=projection(p,'not found');assert.equal(v.columns.length,1);assert.equal(v.filtered.length,0);});
 await test('ungrouped rejects column configuration and column moves',()=>{for(const extra of [{move:true},{columns:old.columns},{aliases:[{source:'A',target:'B'}]},{wip:[{column:U,max:2}]}])assert.throws(()=>assertPreferences(a,{...p,...extra}),/Ungrouped/);});
 await test('previous grouped preferences and ungrouped preferences round trip',()=>{assert.equal(effectiveBoard(a,old).grouping.column.fieldId,col);assert.deepEqual(reconcilePreferences(a,JSON.parse(JSON.stringify(p))).pref,p);});
 await test('native designer supports default ungrouped with independent lane',()=>{const file=fs.readFileSync(path.join(root,'tests/fixtures/record/YK Demo Task.def'),'utf8');const def=JSON.parse(file.split('\n').filter(l=>l.startsWith('   definition     : ')).map(l=>l.slice('   definition     : '.length)).join('\n'));const meta=metadataFields(def);const draft=draftFrom(d.recordDefinition,{},a);draft.column=null;const result=buildNativeArea(draft,meta,a);assert.equal(result.defaultBoard.grouping.column,null);assert.equal(draftFrom(d.recordDefinition,{},result).column,null);assert.equal(fromLegacy(result,result.defaultBoard).lane,lane);});
 await test('minimal default ungrouped native area needs only key and title',()=>{const v=simpleArea('NEW',d.recordDefinition,String(d.idFieldId),String(d.titleFieldId),'','','');assertArea(v);assert.equal(v.defaultBoard.grouping.column,null);assert(!fieldsFor(v.defaultBoard).includes(null));});
 await test('native lane move writes ONLY lane, never column or dummy field',async()=>{const state={379:'1',[col]:'TODO',[lane]:'Platform'};const writes=[];const rec={getFieldValue:f=>{assert.notEqual(f,null);return state[f]},setFieldValue:(f,v)=>{writes.push([f,v]);state[f]=v}};const adapter=new NativeAdapter({page:async()=>[],get:async()=>rec,save:async()=>{}});await adapter.move(b,'1',U,U,signal,{field:lane,from:'Platform',value:'Integration'});assert.deepEqual(writes,[[lane,'Integration']]);assert.equal(state[col],'TODO');await assert.rejects(()=>adapter.move(b,'1',U,'DONE',signal),/no column update/);});
 await test('invalid absent grouping and non-null non-object rejected',()=>{for(const column of [undefined,false,0])assert.throws(()=>assertConfig({...b,grouping:{...b.grouping,column}}),/Incomplete/);});
 console.log(n+' UNGROUPED BOARD TESTS PASSED');
})().catch(e=>{console.error(e);process.exitCode=1});
