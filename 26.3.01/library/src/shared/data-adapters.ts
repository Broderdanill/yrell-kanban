import {KanbanConfiguration,Field,fieldsFor,fieldValue,keyOf,pathValue,restUrl,UNGROUPED_COLUMN,assertAdditionalMoveField} from './kanban-core';
export interface LaneChange {field:Field;from:string;value:any}
export interface DataAdapter {list(c:KanbanConfiguration,signal:AbortSignal):Promise<any[]>; move(c:KanbanConfiguration,id:string,from:string,value:any,signal:AbortSignal,lane?:LaneChange):Promise<void>}
export interface NativePort {page(name:string,fields:number[],size:number,start:number,qualification:string):Promise<any[]>;get(name:string,id:string):Promise<any>;save(record:any):Promise<any>}
function checkMove(c:KanbanConfiguration,id:string,from:string,value:any,lane?:LaneChange){
 assertAdditionalMoveField(c);
 if(!id||typeof id!=='string'||c.readOnly)throw Error('Card update not permitted');
 const scalar=(v:any)=>v===null||typeof v==='string'||typeof v==='boolean'||(typeof v==='number'&&Number.isFinite(v));
 if(!scalar(value)||typeof from!=='string')throw Error('Invalid move value');
 if(!c.grouping.column&&(from!==UNGROUPED_COLUMN||value!==UNGROUPED_COLUMN))throw Error('Ungrouped board has no column update');
 if(keyOf(value)!==from&&(!c.move.enabled||c.move.type!=='fieldUpdate'||c.move.fieldId!==c.grouping.column?.fieldId))throw Error('Column update not permitted');
 if(lane&&(c.dataset.adapter==='REST'))throw Error('REST swimlane update not supported');
 if(lane&&(!c.laneMoveEnabled||!c.grouping.swimlane||lane.field!==c.grouping.swimlane.fieldId||lane.field===c.grouping.column?.fieldId||!scalar(lane.value)||typeof lane.from!=='string'))throw Error('Swimlane update not permitted');
 if(keyOf(value)===from&&(!lane||keyOf(lane.value)===lane.from))throw Error('No card change requested');
}
function pathSegment(value:string):string{if(value==='.'||value==='..'||!value)throw Error('Invalid record path segment');return encodeURIComponent(value);}
function check(signal:AbortSignal){if(signal.aborted)throw Error('Request cancelled');}
function validateRows(rows:any[],c:KanbanConfiguration){const f=c.dataset.recordIdField??(c.dataset.adapter==='HELIX_RECORD'?379:c.dataset.idFieldId);const ids=rows.map(r=>keyOf(fieldValue(r,f)));if(ids.some(x=>!x)||new Set(ids).size!==ids.length)throw Error('Missing or duplicate record IDs');if(rows.length>c.dataset.maxRows)throw Error('Row limit exceeded; narrow the qualification');return rows;}
export class NativeAdapter implements DataAdapter {
 constructor(private port:NativePort){}
 async list(c:KanbanConfiguration,s:AbortSignal){const out:any[]=[];const d=c.dataset;let start=0;while(true){check(s);const page=await this.port.page(d.recordDefinition!,fieldsFor(c).map(Number),d.pageSize,start,d.qualification||'');check(s);if(!Array.isArray(page)||page.length>d.pageSize)throw Error('Invalid native page');out.push(...page);if(out.length>d.maxRows)throw Error('Row limit exceeded');if(page.length<d.pageSize)break;start+=page.length;}return validateRows(out,c);}
 async move(c:KanbanConfiguration,id:string,from:string,value:any,s:AbortSignal,lane?:LaneChange){const d=c.dataset;const f=c.grouping.column?Number(c.grouping.column.fieldId):null;check(s);checkMove(c,id,from,value,lane);const r=await this.port.get(d.recordDefinition!,id);check(s);const identity=Number(d.recordIdField??379);if(keyOf(r.getFieldValue(identity))!==id)throw Error(identity===1?'Native AR Request ID mismatch; update blocked':'Native Record ID mismatch; update blocked');if(f!==null&&(r.getFieldValue(f)===undefined||keyOf(r.getFieldValue(f))!==from))throw Error('Card changed on server; refresh');if(lane&&(r.getFieldValue(Number(lane.field))===undefined||keyOf(r.getFieldValue(Number(lane.field)))!==lane.from))throw Error('Swimlane changed on server; refresh');if(f!==null&&keyOf(value)!==from)r.setFieldValue(f,value);if(lane)r.setFieldValue(Number(lane.field),lane.value);if(c.additionalMoveField)r.setFieldValue(Number(c.additionalMoveField.field),c.additionalMoveField.value);await this.port.save(r);check(s);const confirmed=await this.port.get(d.recordDefinition!,id);check(s);if(keyOf(confirmed.getFieldValue(identity))!==id)throw Error(identity===1?'Native AR Request ID not confirmed':'Native Record ID not confirmed');if((f!==null&&keyOf(confirmed.getFieldValue(f))!==keyOf(value))||(lane&&keyOf(confirmed.getFieldValue(Number(lane.field)))!==keyOf(lane.value)))throw Error('Server did not confirm the new value');}
}
export type Fetcher=(url:string,init:RequestInit)=>Promise<Response>;
export class HttpAdapter implements DataAdapter {
 constructor(private origin:string,private fetcher:Fetcher,private timeoutMs=30000){}
 private async req(url:URL,s:AbortSignal,method='GET',body?:any){
  check(s);let path=url.pathname;for(let i=0;i<4;i++){const decoded=decodeURIComponent(path);if(decoded===path)break;path=decoded;}if(/(?:^|\/)api\/(?:arsys|jwt)(?:\/|$)/i.test(path.replace(/\\/g,'/')))throw Error('Direct AR REST endpoints are disabled; use native Helix services');const same=url.origin===this.origin;const headers:Record<string,string>={Accept:'application/json'};if(same)headers['X-Requested-By']='YrellKanban';if(body!==undefined)headers['Content-Type']='application/json';
  const controller=new AbortController();const abort=()=>controller.abort();s.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,this.timeoutMs);
  try{const r=await this.fetcher(url.toString(),{method,headers,credentials:same?'same-origin':'omit',redirect:'error',cache:'no-store',signal:controller.signal,body:body===undefined?undefined:JSON.stringify(body)});check(controller.signal);if(!r.ok)throw Error('HTTP '+r.status+' '+r.statusText);if(r.status===204)return null;const text=await r.text();check(controller.signal);return text?JSON.parse(text):null;}
  catch(e){if(s.aborted)throw Error('Request cancelled');if(controller.signal.aborted)throw Error('HTTP request timed out; refresh before retrying a write');throw e;}
  finally{clearTimeout(timer);s.removeEventListener('abort',abort);}
 }
 async list(c:KanbanConfiguration,s:AbortSignal){const d=c.dataset;if(d.adapter!=='REST')throw Error('AR REST disabled; use native Helix services');const data=await this.req(restUrl(d.url!,this.origin),s);const rows=d.itemsPath?pathValue(data,d.itemsPath):data;if(!Array.isArray(rows))throw Error('REST response does not contain an array at itemsPath');return validateRows(rows,c);}
 async move(c:KanbanConfiguration,id:string,from:string,value:any,s:AbortSignal,lane?:LaneChange){if(c.dataset.adapter!=='REST')throw Error('AR REST disabled; use native Helix services');check(s);checkMove(c,id,from,value,lane);const d=c.dataset;if(!d.updateUrl?.includes('{id}')||/^https?:\/\/[^/?#]*\{id\}/i.test(d.updateUrl)||!['PATCH','PUT','POST'].includes(d.updateMethod||'')||!d.updateField||['__proto__','constructor','prototype'].includes(d.updateField)||d.updateField.includes('.'))throw Error('Invalid REST update mapping');const url=restUrl(d.updateUrl!.replace(/\{id\}/g,pathSegment(id)),this.origin);const payload:Record<string,any>={[d.updateField!]:value};if(c.additionalMoveField)payload[String(c.additionalMoveField.field)]=c.additionalMoveField.value;await this.req(url,s,d.updateMethod,payload);}
}
