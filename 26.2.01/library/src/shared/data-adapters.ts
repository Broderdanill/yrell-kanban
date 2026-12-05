import {KanbanConfiguration,Field,fieldsFor,fieldValue,keyOf,assertConfig,UNGROUPED_COLUMN,assertAdditionalMoveField,targetValue} from './kanban-core';
import {plannedUpdates} from './related-values';
/** Select error messages only; never log raw SDK responses, headers, or request bodies. */
export function nativeErrorMessage(error:unknown):string{
 const e=error as any;const details:string[]=[];const seen=new Set<any>();
 const collect=(x:any,depth=0)=>{if(x==null||depth>5||details.length>=12)return;if(typeof x==='string'){if(!/^\s*</.test(x)&&x.trim())details.push(x.trim());return;}if(typeof x!=='object'||seen.has(x))return;seen.add(x);if(Array.isArray(x)){for(const v of x.slice(0,12))collect(v,depth+1);return;}const code=x.messageNumber??x.messageCode??x.errorCode;const msg=x.messageText??x.message??x.text??x.errorMessage;const extra=x.messageAppendedText??x.appendedText;if(typeof msg==='string')collect((code!==undefined?'['+String(code)+'] ':'')+msg+(typeof extra==='string'?' — '+extra:''),depth+1);for(const k of ['messages','errors','error','data','details'])collect(x[k],depth+1);};
 collect(e?.error);if(!details.length)collect(e);
 const status=typeof e?.status==='number'?`HTTP ${e.status}: `:'';
 return (status+([...new Set(details)].join('; ')||'Unknown native error')).replace(/[\r\n]+/g,' ').replace(/(Bearer\s+|AR-JWT\s+)[^\s,;]+/gi,'$1[redacted]').slice(0,800);
}
export interface SectionGuard {field:Field;key:string}
export interface LaneChange {field:Field;from:string;value:any}
export interface DataAdapter {list(c:KanbanConfiguration,signal:AbortSignal,selection?:readonly Field[]):Promise<any[]>; readPage(c:KanbanConfiguration,s:AbortSignal,size:number,start:number,qualification:string,sort:string[],selection?:readonly Field[]):Promise<any[]>; move(c:KanbanConfiguration,id:string,from:string,value:any,signal:AbortSignal,lane?:LaneChange,section?:SectionGuard):Promise<void>}
export interface NativePort {page(name:string,fields:number[],size:number,start:number,qualification:string,sort?:string[]):Promise<any[]>;get(name:string,id:string):Promise<any>;save(record:any):Promise<any>}
function checkMove(c:KanbanConfiguration,id:string,from:string,value:any,lane?:LaneChange){
 assertAdditionalMoveField(c);
 if(!id||typeof id!=='string'||c.readOnly)throw Error('Card update not permitted');
 const scalar=(v:any)=>v===null||typeof v==='string'||typeof v==='boolean'||(typeof v==='number'&&Number.isFinite(v));
 if(!scalar(value)||typeof from!=='string')throw Error('Invalid move value');
 if(!c.grouping.column&&(from!==UNGROUPED_COLUMN||value!==UNGROUPED_COLUMN))throw Error('Ungrouped board has no column update');
 if(keyOf(value)!==from&&(!c.move.enabled||c.move.type!=='fieldUpdate'||c.move.fieldId!==c.grouping.column?.fieldId))throw Error('Column update not permitted');
 if(c.grouping.column){const values=c.grouping.column.values;if(!values.some(v=>v.key===from))throw Error('Source column not configured');if(keyOf(value)!==from&&!values.some(v=>v.key===keyOf(value)&&targetValue(v)===value))throw Error('Target column not configured or value type mismatch');}
 if(lane&&(!c.laneMoveEnabled||!c.grouping.swimlane||lane.field!==c.grouping.swimlane.fieldId||lane.field===c.grouping.column?.fieldId||!scalar(lane.value)||typeof lane.from!=='string'))throw Error('Swimlane update not permitted');
 if(lane&&c.grouping.swimlane?.strictValues&&!c.grouping.swimlane.values.some(v=>v.key===keyOf(lane.value)&&targetValue(v)===lane.value))throw Error('Swimlane target not configured');
 if(keyOf(value)===from&&(!lane||keyOf(lane.value)===lane.from))throw Error('No card change requested');
}
function check(signal:AbortSignal){if(signal.aborted)throw Error('Request cancelled');}
function validateRows(rows:any[],c:KanbanConfiguration){const f=c.dataset.recordIdField??379;const ids=rows.map(r=>keyOf(fieldValue(r,f)));if(ids.some(x=>!x)||new Set(ids).size!==ids.length)throw Error('Missing or duplicate record IDs');if(rows.length>c.dataset.maxRows)throw Error('Row limit exceeded; narrow the qualification');return rows;}
/** Validate advanced moves against the same native DataPage representation as the board. */
async function readMoveFields(port:NativePort,c:KanbanConfiguration,id:string,from:string,lane:LaneChange|undefined,s:AbortSignal,section?:SectionGuard):Promise<((f:Field)=>unknown)|undefined>{
 if(!c.transitionFields?.length&&!c.membershipRules?.length&&!section)return undefined;
 const identity=c.dataset.recordIdField??379;
 if(![1,379].includes(Number(identity))||/["\\\x00-\x1f\x7f]/.test(id))throw Error('Invalid native identity for move validation');
 const fields=new Set<Field>([identity,...(c.transitionFields||[])]);
 if(c.grouping.column)fields.add(c.grouping.column.fieldId);
 if(c.grouping.swimlane)fields.add(c.grouping.swimlane.fieldId);if(section)fields.add(section.field);
 for(const rule of c.transitionRules||[])if(rule.contextField!==undefined)fields.add(rule.contextField);
 for(const rule of c.membershipRules||[]){fields.add(rule.field);fields.add(rule.contextField);}
 if([...fields].some(f=>typeof f!=='number'||!Number.isSafeInteger(f)||f<=0))throw Error('Invalid native move validation field');
 check(s);let rows:any[];try{rows=await port.page(c.dataset.recordDefinition!,[...fields].map(Number),2,0,"'"+identity+"' = \""+id+"\"");}catch(e){throw Error('Read move validation fields: '+nativeErrorMessage(e));}check(s);
 if(!Array.isArray(rows)||rows.length!==1||keyOf(fieldValue(rows[0],identity))!==id)throw Error('Move validation record missing or ambiguous; refresh');
 const read=(f:Field)=>fieldValue(rows[0],f);
 for(const f of fields)if(read(f)===undefined)throw Error('Move validation field '+f+' is missing; refresh or check field access');
 if(c.grouping.column&&keyOf(read(c.grouping.column.fieldId))!==from)throw Error('Card changed on server; refresh');
 if(lane&&keyOf(read(lane.field))!==lane.from)throw Error('Swimlane changed on server; refresh');if(section&&keyOf(read(section.field))!==section.key)throw Error('Section changed on server; refresh');
 return read;
}
export class NativeAdapter implements DataAdapter {
 constructor(private port:NativePort){}
 /** Primary-board paging: exactly one bounded transport call, never list(). */
 async readPage(c:KanbanConfiguration,s:AbortSignal,size:number,start:number,qualification:string,sort:string[],selection?:readonly Field[]){check(s);if(!Number.isSafeInteger(size)||size<1||size>100||!Number.isSafeInteger(start)||start<0||!sort.length||sort.some(x=>!/^[-]?\d+$/.test(x)))throw Error('Invalid native page bounds');const fields=(selection?[...new Set([c.dataset.recordIdField??379,...selection])]:fieldsFor(c)).map(Number);const page=await this.port.page(c.dataset.recordDefinition!,fields,size,start,qualification,sort);check(s);if(!Array.isArray(page)||page.length>size)throw Error('Invalid native page');return validateRows(page,{...c,dataset:{...c.dataset,maxRows:size}});}

 async list(c:KanbanConfiguration,s:AbortSignal,selection?:readonly Field[]){if(c.dataset.adapter!=='HELIX_RECORD')assertConfig(c);const out:any[]=[];const d=c.dataset;const seen=new Set<string>(),fields=(selection?[...new Set([d.recordIdField??379,...selection])]:fieldsFor(c)).map(Number);let start=0;while(true){check(s);const size=Math.min(d.pageSize,d.maxRows-out.length+1);const page=await this.port.page(d.recordDefinition!,fields,size,start,d.qualification||'');check(s);if(!Array.isArray(page)||page.length>size)throw Error('Invalid native page');for(const row of page){const id=keyOf(fieldValue(row,d.recordIdField??379));if(!id||seen.has(id))throw Error('Missing or duplicate record IDs');seen.add(id);}out.push(...page);if(out.length>d.maxRows)throw Error(d.relatedRead?'Related lookup row limit exceeded: '+d.recordDefinition+' (limit '+d.maxRows+'); narrow qualification or raise lookup limit':'Board row limit exceeded (limit '+d.maxRows+'); narrow qualification or raise Maximum rows in View Designer');if(page.length<size)break;start+=page.length;}return validateRows(out,c);}
 async move(c:KanbanConfiguration,id:string,from:string,value:any,s:AbortSignal,lane?:LaneChange,section?:SectionGuard){if(c.dataset.adapter!=='HELIX_RECORD')assertConfig(c);const d=c.dataset;const f=c.grouping.column?Number(c.grouping.column.fieldId):null;check(s);checkMove(c,id,from,value,lane);if(c.grouping.section&&(!section||section.field!==c.grouping.section.fieldId))throw Error('Section identity required for move');let r:any;try{r=await this.port.get(d.recordDefinition!,id);}catch(e){throw Error("Read before save: "+nativeErrorMessage(e));}check(s);if(!r||typeof r.getFieldValue!=='function'||typeof r.setFieldValue!=='function')throw Error('Read before save: SDK did not return a writable RecordInstance');const identity=Number(d.recordIdField??379);if(keyOf(r.getFieldValue(identity))!==id)throw Error(identity===1?'Native AR Request ID mismatch; update blocked':'Native Record ID mismatch; update blocked');if(f!==null&&(r.getFieldValue(f)===undefined||keyOf(r.getFieldValue(f))!==from))throw Error('Card changed on server; refresh');if(lane&&(r.getFieldValue(Number(lane.field))===undefined||keyOf(r.getFieldValue(Number(lane.field)))!==lane.from))throw Error('Swimlane changed on server; refresh');const changes:{field:Field;value:unknown}[]=[];if(f!==null&&keyOf(value)!==from)changes.push({field:f,value});if(lane&&keyOf(lane.value)!==lane.from)changes.push({field:lane.field,value:lane.value});const fresh=await readMoveFields(this.port,c,id,from,lane,s,section);try{const plan=plannedUpdates(c,changes,fresh??(x=>r.getFieldValue(Number(x))));for(const [field,next] of plan){if(r.getFieldValue(Number(field))!==next)r.setFieldValue(Number(field),next);}}catch(e){throw Error("Field mapping before save: "+nativeErrorMessage(e));}check(s);try{await this.port.save(r);}catch(e){throw Error("Save (check server result before retry): "+nativeErrorMessage(e));}check(s);let confirmed:any;try{confirmed=await this.port.get(d.recordDefinition!,id);}catch(e){throw Error("Read after save (write may have succeeded): "+nativeErrorMessage(e));}check(s);if(!confirmed||typeof confirmed.getFieldValue!=='function')throw Error('Read after save: SDK did not return a RecordInstance; write may have succeeded');if(keyOf(confirmed.getFieldValue(identity))!==id)throw Error(identity===1?'Native AR Request ID not confirmed':'Native Record ID not confirmed');if((f!==null&&keyOf(confirmed.getFieldValue(f))!==keyOf(value))||(lane&&keyOf(confirmed.getFieldValue(Number(lane.field)))!==keyOf(lane.value)))throw Error('Server did not confirm the new value');}
}
