const assert=require('node:assert/strict'),path=require('node:path');
const {resolveBoardLookups,plannedUpdates,allowedTransition}=require(path.join(process.argv[2],'related-values.js'));
const {NativeAdapter}=require(path.join(process.argv[2],'data-adapters.js'));
const signal=new AbortController().signal,ctx=new Map(),status=10,type=11;
const base={schemaVersion:1,boardKey:'B',name:'B',dataset:{adapter:'HELIX_RECORD',recordDefinition:'Case',recordIdField:1,idFieldId:1,titleFieldId:8,pageSize:100,maxRows:500},grouping:{column:{fieldId:status,values:[]},swimlane:{fieldId:type,values:[]}},card:{badges:[]},move:{enabled:true,type:'fieldUpdate',fieldId:status},filters:{searchFieldIds:[]},readOnly:false};
const src=(record)=>({record,recordId:1});
const meta=(isText)=>isText?{character:true}:{numeric:true,integer:true};
const val=(n,text)=>text?String(n):n;
function makeArea(statusText,typeText){return {defaultBoard:base,fields:[{id:status,label:'IDStatus',group:true,write:true,...meta(statusText),lookup:{...src('DynStatus'),key:101,label:102,mode:'all'},transitions:{...src('DynStatusTransition'),from:201,to:202,contextField:203,primaryContextField:type},membership:{...src('DynStatus'),valueField:101,contextField:103,primaryContextField:type}},{id:type,label:'IDCaseType',lane:true,...meta(typeText),lookup:{...src('Types'),key:301,label:302,mode:'all'}}]};}
function records(statusSourceText,contextSourceText,fromText,toText,ruleContextText){return {DynStatus:[{1:'s1',101:val(100,statusSourceText),102:'New',103:val(4,contextSourceText)},{1:'s2',101:val(200,statusSourceText),102:'Work',103:val(4,contextSourceText)}],Types:[{1:'c1',301:val(4,contextSourceText),302:'IT'}],DynStatusTransition:[{1:'t1',201:val(100,fromText),202:val(200,toText),203:val(4,ruleContextText)}]};}
const resolve=(a,r)=>resolveBoardLookups(a,base,async q=>r[q.dataset.recordDefinition],signal,ctx);
(async()=>{
 let count=0;
 // Every independent combination of primary status/context and the five related key types.
 for(let mask=0;mask<128;mask++){
  const b=Array.from({length:7},(_,i)=>!!(mask&(1<<i))),[st,ct,ss,cs,fr,to,rc]=b;
  const a=makeArea(st,ct),r=records(ss,cs,fr,to,rc),c=await resolve(a,r);const derived=structuredClone(a);delete derived.fields[0].membership;derived.fields[0].membershipFromTransitions=true;const dc=await resolve(derived,r);assert.equal(dc.membershipRules[0].pairs.length,2);assert.equal(plannedUpdates(dc,[{field:status,value:val(200,!st)}],f=>f===status?val(100,st):val(4,ct)).get(status),val(200,st));assert(!allowedTransition(dc,status,200,100,()=>val(4,ct)));
  const row={1:'card',8:'Case',10:val(100,st),11:val(4,ct)};
  const target=c.grouping.column.values.find(v=>v.key==='200').value;
  assert.equal(target,val(200,st));
  assert(allowedTransition(c,status,val(100,!st),val(200,!st),()=>val(4,!ct)));
  assert(!allowedTransition(c,status,val(100,st),val(200,st),()=>val(5,ct)));
  assert.equal(plannedUpdates(c,[{field:status,value:val(200,!st)}],f=>row[f]).get(status),val(200,st));
  // Exercise the indexed membership path as well, without granting a wrong context.
  const rule=c.membershipRules[0];rule.pairs.push(...Array.from({length:101},(_,i)=>({value:val(900+i,st),context:val(8,ct)})));
  assert.equal(plannedUpdates(c,[{field:status,value:target}],f=>row[f]).get(status),target);
  assert.throws(()=>plannedUpdates({...c,transitionFields:[]},[{field:status,value:target}],f=>f===type?val(5,ct):row[f]),/membership/);
  const writes=[];let saves=0;const record={getFieldValue:f=>row[f],setFieldValue:(f,v)=>{writes.push([f,v]);row[f]=v}};
  await new NativeAdapter({page:async()=>[{...row}],get:async()=>record,save:async()=>{saves++}}).move(c,'card','100',target,signal);
  assert.deepEqual(writes,[[status,val(200,st)]]);assert.equal(saves,1);count++;
 }
 console.log('PASS '+count+' independent mixed INT/CHAR combinations: lookup, transitions, linear/indexed membership and native write type');
 const a=makeArea(false,false),r=records(true,true,true,true,true);r.DynStatusTransition[0]={1:'trim',201:' 100 ',202:' 200\t',203:' 4 '};r.DynStatus[1][101]=' 200 ';r.DynStatus[1][103]=' 4 ';
 const c=await resolve(a,r);assert.equal(plannedUpdates(c,[{field:status,value:' 200 '}],f=>f===status?100:4).get(status),200);
 console.log('PASS whitespace in numeric primary keys and context');
 for(const [field,value,role] of [[201,'New','From'],[202,'200.5','To'],[203,'IT','Context'],[202,undefined,'To']]){const bad=structuredClone(r);bad.DynStatusTransition[0][field]=value;await assert.rejects(resolve(a,bad),new RegExp('Invalid transition row: DynStatusTransition.*trim.*'+role+' field '+field+'.*expected INT'));}
 console.log('PASS detailed source-record and field diagnostics for incompatible transition values');
 const exact=makeArea(true,true),rr=records(true,true,true,true,true);rr.DynStatusTransition[0][203]='04';const ce=await resolve(exact,rr);assert(!allowedTransition(ce,status,'100','200',()=>4));assert(allowedTransition(ce,status,'100','200',()=> '04'));console.log('PASS exact CHAR context preserves leading zeros');
})().catch(e=>{console.error(e);process.exitCode=1;});
