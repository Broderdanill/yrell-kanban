/** Pure board configuration, mapping and validation; independent of Helix. */
export type Field = number|string;
export const MAX_BOARD_ROWS=5000;
export const MAX_LOOKUP_ROWS=50000;
export const DEFAULT_LOOKUP_ROWS=20000;
export interface KanbanValue {key:string;label:string;value?:string|number|boolean|null}
export interface KanbanGrouping {fieldId:Field;values:KanbanValue[];labelFieldId?:Field;labelFieldValues?:KanbanValue[];strictValues?:boolean;observedOnly?:boolean}
export interface AdditionalMoveField {field:Field;value:string|number|boolean|null}
export interface KanbanConfiguration {
 /** Runtime-only field metadata for safe comparison of native values. */
 relatedFieldTypes?:Record<string, {numeric?:boolean;integer?:boolean;boolean?:boolean;character?:boolean;values?:KanbanValue[]}>;
 transitionFields?:Field[];transitionRules?:import("./related-values").TransitionRule[];membershipRules?:import("./related-values").MembershipRule[];destinationUpdates?:import("./related-values").DestinationUpdate[];relatedLabels?:import("./related-values").ResolvedValues[];
 additionalMoveField?:AdditionalMoveField;
 additionalFields?:Field[]; schemaVersion:1; boardKey:string;name:string;templateKey?:string;
 dataset:{adapter:'HELIX_RECORD';recordDefinition?:string;idFieldId:Field;titleFieldId:Field;recordIdField?:Field;pageSize:number;maxRows:number;qualification?:string;relatedRead?:true};
 grouping:{column:KanbanGrouping|null;swimlane:KanbanGrouping|null;section?:KanbanGrouping|null};
 card:{badges:{fieldId:Field;label:string}[]};layout?:{density:'comfortable'|'compact';cardClickable?:boolean};
 laneMoveEnabled?:boolean;move:{enabled:boolean;type:'none'|'fieldUpdate';fieldId:Field|null};filters:{searchFieldIds:Field[]};readOnly:boolean;
}
export function pathValue(obj:any,path:Field):any {
 if(obj==null)return undefined; const key=String(path); if(['__proto__','constructor','prototype'].includes(key))return undefined;
 if(Object.prototype.hasOwnProperty.call(obj,key))return obj[key];
 return key.split('.').reduce((x,k)=>x!=null&&!['__proto__','constructor','prototype'].includes(k)&&Object.prototype.hasOwnProperty.call(x,k)?x[k]:undefined,obj);
}
export function fieldValue(row:any,id:Field):any {
 if(row==null)return undefined; const direct=pathValue(row,id);if(direct!==undefined)return typeof id==='number'&&direct&&typeof direct==='object'&&Object.prototype.hasOwnProperty.call(direct,'value')?direct.value:direct;
 const val=pathValue(row.fieldInstances||row.fieldValues||row.values||row,id);
 return val&&typeof val==='object'&&Object.prototype.hasOwnProperty.call(val,'value')?val.value:val;
}
export function keyOf(v:unknown):string{return v==null?'':String(v);}
export function groupValues(rows:any[],group:KanbanGrouping):KanbanValue[]{
 if(group.strictValues)return group.values.slice();
 const existing=group.values.slice(); const seen=new Set(existing.map(x=>x.key));
 const labels=new Map<string,Set<string>>();if(group.labelFieldId!==undefined){const names=new Map((group.labelFieldValues||[]).map(v=>[v.key,v.label]));for(const row of rows){const key=keyOf(fieldValue(row,group.fieldId)),raw=fieldValue(row,group.labelFieldId),display=raw==null?undefined:names.get(keyOf(raw))??(typeof raw==='string'?raw:undefined);if(!key||!display?.trim())continue;const set=labels.get(key)||new Set<string>();set.add(display.trim().slice(0,120));labels.set(key,set);}}
 const label=(key:string)=>{const set=labels.get(key);return set?.size===1?[...set][0]:key||'—';};
 for(const row of rows){const val=fieldValue(row,group.fieldId);if(group.labelFieldId!==undefined&&val===undefined)continue;const key=keyOf(val);if(!seen.has(key)){existing.push({key,label:label(key),value:val==null?null:val});seen.add(key);}}
 const resolved=existing.map(v=>group.labelFieldId!==undefined&&labels.has(v.key)?{...v,label:label(v.key)}:v);if(group.labelFieldId===undefined)return resolved;const counts=new Map<string,number>();for(const v of resolved)counts.set(v.label,(counts.get(v.label)||0)+1);return resolved.map(v=>(counts.get(v.label)||0)>1?{...v,label:v.label+' ('+(v.key||'—')+')'}:v);
}
export function fieldsFor(c:KanbanConfiguration):Field[]{return [...new Set([c.dataset.recordIdField??379,c.dataset.idFieldId,c.dataset.titleFieldId,...(c.grouping.column?[c.grouping.column.fieldId,...(c.grouping.column.labelFieldId===undefined?[]:[c.grouping.column.labelFieldId])]:[]),...(c.grouping.swimlane?[c.grouping.swimlane.fieldId,...(c.grouping.swimlane.labelFieldId===undefined?[]:[c.grouping.swimlane.labelFieldId])]:[]),...(c.grouping.section?[c.grouping.section.fieldId,...(c.grouping.section.labelFieldId===undefined?[]:[c.grouping.section.labelFieldId])]:[]),...c.card.badges.map(b=>b.fieldId),...c.filters.searchFieldIds,...(c.additionalFields||[])])];}
/** Developer-owned marker; never derived from the user's saved board preferences. */
export function assertAdditionalMoveField(c:KanbanConfiguration, extraGrouping:Field[]=[]):void{
 const e=c.additionalMoveField;if(e===undefined)return;
 if(!e||typeof e!=='object'||!Object.prototype.hasOwnProperty.call(e,'value')||!(e.value===null||typeof e.value==='string'||typeof e.value==='boolean'||(typeof e.value==='number'&&Number.isFinite(e.value))))throw Error('Invalid additional move value');
 const d=c.dataset;const f=e.field;
 if(!Number.isSafeInteger(f)||Number(f)<=0)throw Error('Invalid additional move field');
 const conflicts=[d.recordIdField,d.idFieldId,c.grouping.column?.fieldId,c.grouping.swimlane?.fieldId,c.grouping.column?.labelFieldId,c.grouping.swimlane?.labelFieldId,c.grouping.section?.fieldId,c.grouping.section?.labelFieldId,...extraGrouping];
 if(conflicts.some(x=>x!==undefined&&String(x)===String(f)))throw Error('Additional move field must be separate from identity and grouping fields');
 if(['1','2','3','5','6','379','Request ID','Entry ID','Submitter','Created By','Create Date','Modified By','Modified Date','Last Modified By','Last Modified Date','Display ID','ID'].some(x=>x.toLowerCase()===String(f).toLowerCase()))throw Error('Additional move field must not be a system identity or audit field');
}
export function assertConfig(v:any):asserts v is KanbanConfiguration{
 if(!v||v.schemaVersion!==1||typeof v.boardKey!=='string'||!v.boardKey||typeof v.name!=='string'||!v.dataset||v.dataset.adapter!=='HELIX_RECORD')throw Error('Unsupported board configuration: only native Helix records and AR System Forms are supported');
 const d=v.dataset;const native=d.adapter==='HELIX_RECORD';
 if(native&&(typeof d.recordDefinition!=='string'||!d.recordDefinition.trim()))throw Error('Record definition required');
 if(!Number.isInteger(d.pageSize)||d.pageSize<1||d.pageSize>100||!Number.isInteger(d.maxRows)||d.maxRows<1||d.maxRows>(d.relatedRead===true&&v.boardKey==='lookup'&&v.readOnly===true&&v.grouping?.column===null&&v.grouping?.swimlane===null&&!v.move?.enabled?MAX_LOOKUP_ROWS:MAX_BOARD_ROWS))throw Error('Invalid page limits');
 if(!v.grouping||(v.grouping.column!==null&&(!v.grouping.column||typeof v.grouping.column!=='object'))||!v.card||!Array.isArray(v.card.badges)||!v.filters||!Array.isArray(v.filters.searchFieldIds)||!v.move||typeof v.move.enabled!=='boolean'||typeof v.readOnly!=='boolean')throw Error('Incomplete board configuration');
 const validField=(x:any)=>native?Number.isSafeInteger(x)&&x>0:typeof x==='string'&&!!x.trim()&&!x.split('.').some(k=>['__proto__','prototype','constructor'].includes(k));
 for(const f of fieldsFor(v))if(!validField(f))throw Error('Invalid field mapping: '+String(f));
 if(v.grouping.section&&(v.grouping.section.fieldId===v.grouping.column?.fieldId||v.grouping.section.fieldId===v.grouping.swimlane?.fieldId))throw Error('Section, column and swimlane must be distinct');
 for(const g of [v.grouping.column,v.grouping.swimlane,v.grouping.section].filter(Boolean)){if(g.labelFieldId!==undefined&&(!native||g.labelFieldId===g.fieldId))throw Error('Invalid grouping label mapping');if(!Array.isArray(g.values)||g.values.length>(g===v.grouping.column&&g.strictValues===true&&v.relatedFieldTypes&&Array.isArray(v.membershipRules)&&v.membershipRules.some((r:any)=>r.field===g.fieldId)?MAX_LOOKUP_ROWS:g.observedOnly===true&&g.strictValues===true?MAX_BOARD_ROWS+101:100)||g.values.some((x:any)=>typeof x.key!=='string'||typeof x.label!=='string'||(x.value!==undefined&&x.value!==null&&!['string','number','boolean'].includes(typeof x.value)))||new Set(g.values.map((x:any)=>x.key)).size!==g.values.length)throw Error('Invalid grouping values');}
 if(v.laneMoveEnabled!==undefined&&(typeof v.laneMoveEnabled!=='boolean'||(v.laneMoveEnabled&&(v.readOnly||!v.grouping.swimlane||v.grouping.swimlane.fieldId===v.grouping.column?.fieldId))))throw Error('Invalid swimlane move configuration');
 if(v.move.enabled&&(!v.grouping.column||v.readOnly||v.move.type!=='fieldUpdate'||v.move.fieldId!==v.grouping.column?.fieldId))throw Error('Invalid move configuration');
 assertAdditionalMoveField(v);
}
export function rowsFor(rows:any[],field:Field,key:string):any[]{return rows.filter(r=>keyOf(fieldValue(r,field))===key);}
export function validMove(c:KanbanConfiguration,from:string,to:string,columns:KanbanValue[]=c.grouping.column?.values??[]):boolean{return !c.readOnly&&c.move.enabled&&!!c.grouping.column&&c.move.fieldId===c.grouping.column.fieldId&&from!==to&&columns.some(x=>x.key===to);}
export const UNGROUPED_COLUMN = "__YK_UNGROUPED__";
export function columnKey(row:any,c:KanbanConfiguration):string{return c.grouping.column?keyOf(fieldValue(row,c.grouping.column.fieldId)):UNGROUPED_COLUMN;}
export function targetValue(column:KanbanValue):any{return column.value!==undefined?column.value:column.key;}
