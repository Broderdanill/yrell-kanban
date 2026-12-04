const assert=require('node:assert/strict'),path=require('node:path');
const get=n=>require(path.join(process.argv[2],n+'.js'));
const {resolveBoardLookups,columnSettingsValues,plannedUpdates,allowedTransition,applyColumnScope,membershipSource,assertRelated}=get('related-values');
const {projectBoard}=get('board-projection');
const {fieldsFor,assertConfig}=get('kanban-core');
const {assertPreferences}=get('board-area');
const s=new AbortController().signal,ctx=new Map(),status=10,type=11;
const base={schemaVersion:1,boardKey:'B',name:'B',dataset:{adapter:'HELIX_RECORD',recordDefinition:'Case',recordIdField:1,idFieldId:1,titleFieldId:8,pageSize:100,maxRows:500},grouping:{column:{fieldId:status,values:[]},section:{fieldId:type,values:[]},swimlane:null},card:{badges:[]},move:{enabled:true,type:'fieldUpdate',fieldId:status},filters:{searchFieldIds:[]},readOnly:false};
const a={areaKey:'B',name:'B',scopeField:type,sectionField:type,defaultBoard:base,fields:[{id:status,label:'IDStatus',group:true,write:true,numeric:true,integer:true,lookup:{record:'DynStatus',recordId:1,key:101,label:102,sort:101,mode:'all'},transitions:{record:'DynStatusTransition',recordId:1,from:201,to:202,contextField:203,primaryContextField:type},membershipFromTransitions:true},{id:type,label:'IDCaseType',character:true,filter:true,lookup:{record:'Types',recordId:1,key:301,label:302,mode:'all'}}]};
const p={schemaVersion:2,boardKey:'B',areaKey:'B',name:'B',section:type,column:status,lane:null,columns:[],cards:[],filters:[],quickFilters:[],density:'comfortable',hideEmptyLanes:false,move:true};
const rows={DynStatus:[{1:'s1',101:100,102:'New'},{1:'s2',101:'200',102:'Work'},{1:'s3',101:300,102:'Done'},{1:'s4',101:400,102:'Other'},{1:'s5',101:500,102:'Other done'}],Types:[{1:'c1',301:4,302:'IT'},{1:'c2',301:'04',302:'HR'}],DynStatusTransition:[{1:'t1',201:'100',202:200,203:4},{1:'t2',201:100,202:'300',203:'4'},{1:'t3',201:200,202:'300',203:'4'},{1:'t4',201:400,202:500,203:'04'},{1:'t5',201:100,202:200,203:'4'}]};
const cards=[{1:'r1',8:'Case',10:100,11:'4'},{1:'r2',8:'Other',10:400,11:'04'}];
let calls=[];const read=async q=>{calls.push(q);return rows[q.dataset.recordDefinition]};
(async()=>{
 assertRelated(a);assertPreferences(a,p);const c=await resolveBoardLookups(a,base,read,s,ctx,cards,undefined,p);
 assert.equal(calls.filter(q=>q.dataset.recordDefinition==='DynStatusTransition').length,1);const q=calls.find(q=>q.dataset.recordDefinition==='DynStatusTransition');for(const f of [201,202,203])assert(fieldsFor(q).includes(f));
 assert.equal(c.membershipRules[0].pairs.length,5);const v=projectBoard(cards,c,p,'',new Set(),'sv');assert.deepEqual(v.sections.map(x=>[x.key,x.columns.map(c=>c.key)]),[['04',['400','500']],['4',['100','200','300']]].sort((a,b)=>v.sections.findIndex(s=>s.key===a[0])-v.sections.findIndex(s=>s.key===b[0])));assert.equal(v.filtered.length,2);assert.equal(projectBoard([...cards,{1:'r3',8:'Bad',10:500,11:'4'}],c,p,'',new Set(),'sv').unmatchedStatusCards,1);
 const empty=projectBoard([],c,p,'',new Set(),'sv');assert.equal(empty.sections.length,2);assert.equal(empty.sections.reduce((n,x)=>n+x.columns.length,0),5);
 const settings=await columnSettingsValues(a,status,read,s,ctx);assert.deepEqual(settings.scopePairs.filter(x=>x.scope==='4').map(x=>x.key).sort(),['100','200','300']);assert.deepEqual(settings.scopePairs.filter(x=>x.scope==='04').map(x=>x.key).sort(),['400','500']);
 assert.equal(plannedUpdates(c,[{field:status,value:'200'}],f=>cards[0][f]).get(status),200);assert(!allowedTransition(c,status,300,100,()=>4));assert.throws(()=>plannedUpdates(c,[{field:status,value:500}],f=>cards[0][f]),/Transition/);assert(!allowedTransition(c,status,100,200,()=> '04'));
 const sectionSettings=await columnSettingsValues({...a,scopeField:undefined},status,read,s,ctx,type);assert.equal(sectionSettings.scopeField,type);assert.deepEqual(sectionSettings.scopeValues.map(x=>x.key).sort(),['04','4']);
 const old=structuredClone(base);old.grouping.column.values=[{key:'100',value:100,label:'New'}];const newer=await resolveBoardLookups(a,old,read,s,ctx,cards);assert.equal(newer.grouping.column.values.length,5);
 const single=structuredClone(base);delete single.grouping.section;const only={...p,section:null,filters:[{field:type,value:'4'}]};const narrowed=applyColumnScope(a,await resolveBoardLookups(a,single,read,s,ctx,cards),only);assert.deepEqual(narrowed.grouping.column.values.map(v=>v.key),['100','200','300']);
 const bad=structuredClone(a);bad.fields[0].transitions.primaryContextField=undefined;assert.throws(()=>assertRelated(bad),/transition/i);
 const invalid=structuredClone(rows);invalid.DynStatusTransition[0][203]=null;await assert.rejects(resolveBoardLookups(a,base,async q=>invalid[q.dataset.recordDefinition],s,ctx),/Invalid transition row.*Context/);
 // Status catalogue > 100 globally must retain empty destinations in each case type.
 const large=structuredClone(rows);large.Types=[];large.DynStatus=[];large.DynStatusTransition=[];for(let i=0;i<5;i++){large.Types.push({1:'c'+i,301:String(i),302:'Type '+i});for(let j=0;j<25;j++){let id=1000+i*100+j;large.DynStatus.push({1:'s'+id,101:id,102:'Status '+id});if(j)large.DynStatusTransition.push({1:'t'+id,201:id-1,202:id,203:i});}}
 const lc=await resolveBoardLookups(a,base,async q=>large[q.dataset.recordDefinition],s,ctx,[]);assertConfig(lc);const lv=projectBoard([],lc,p,'',new Set(),'sv');assert.equal(lv.sections.length,5);assert(lv.sections.every(x=>x.columns.length===25));
 const separate=structuredClone(a);separate.fields[0].membershipFromTransitions=undefined;separate.fields[0].membership={record:'DynStatusTransition',recordId:1,valueField:201,contextField:203,primaryContextField:type};const sc=await resolveBoardLookups(separate,base,read,s,ctx,cards);assert.deepEqual(sc.membershipRules[0].pairs.map(p=>String(p.value)).sort(),['100','200','400']);
 console.log('PASS derived status union, duplicate transitions, CHAR context with leading zeros, read deduplication, settings, old saved columns, scoped board, invalid rules, large catalogues and separate mapping');
})().catch(e=>{console.error(e);process.exit(1)});
