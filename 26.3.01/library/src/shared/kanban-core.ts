/** Pure board configuration, mapping and validation; independent of Helix. */
export type Field = number|string;
export interface KanbanValue {key:string;label:string;value?:string|number|boolean|null}
export interface KanbanGrouping {fieldId:Field;values:KanbanValue[]}
export interface AdditionalMoveField {field:Field;value:string|number|boolean|null}
export interface KanbanConfiguration {
 additionalMoveField?:AdditionalMoveField;
 additionalFields?:Field[]; schemaVersion:1; boardKey:string;name:string;templateKey?:string;
 dataset:{adapter:'HELIX_RECORD'|'AR_FORM'|'REST';recordDefinition?:string;idFieldId:Field;titleFieldId:Field;recordIdField?:Field;pageSize:number;maxRows:number;qualification?:string;form?:string;url?:string;itemsPath?:string;updateUrl?:string;updateMethod?:'PATCH'|'PUT'|'POST';updateField?:string;arFieldNames?:string[]};
 grouping:{column:KanbanGrouping|null;swimlane:KanbanGrouping|null};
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
 const existing=group.values.slice(); const seen=new Set(existing.map(x=>x.key));
 for(const row of rows){const val=fieldValue(row,group.fieldId);const key=keyOf(val);if(!seen.has(key)){existing.push({key,label:key||'—',value:val==null?null:val});seen.add(key);}}
 return existing;
}
export function fieldsFor(c:KanbanConfiguration):Field[]{return [...new Set([c.dataset.recordIdField??(c.dataset.adapter==='HELIX_RECORD'?379:c.dataset.idFieldId),c.dataset.idFieldId,c.dataset.titleFieldId,...(c.grouping.column?[c.grouping.column.fieldId]:[]),...(c.grouping.swimlane?[c.grouping.swimlane.fieldId]:[]),...c.card.badges.map(b=>b.fieldId),...c.filters.searchFieldIds,...(c.additionalFields||[])])];}
/** Developer-owned marker; never derived from the user's saved board preferences. */
export function assertAdditionalMoveField(c:KanbanConfiguration, extraGrouping:Field[]=[]):void{
 const e=c.additionalMoveField;if(e===undefined)return;
 if(!e||typeof e!=='object'||!Object.prototype.hasOwnProperty.call(e,'value')||!(e.value===null||typeof e.value==='string'||typeof e.value==='boolean'||(typeof e.value==='number'&&Number.isFinite(e.value))))throw Error('Invalid additional move value');
 const d=c.dataset;const f=e.field;const native=d.adapter==='HELIX_RECORD';
 if(native?(!Number.isSafeInteger(f)||Number(f)<=0):typeof f!=='string'||!f.trim()||f!==f.trim()||f.split('.').some(k=>['__proto__','prototype','constructor'].includes(k))||(d.adapter==='REST'&&f.includes('.')))throw Error('Invalid additional move field');
 const conflicts=[d.recordIdField,d.idFieldId,c.grouping.column?.fieldId,c.grouping.swimlane?.fieldId,d.updateField,...extraGrouping];
 if(conflicts.some(x=>x!==undefined&&(d.adapter==='AR_FORM'?String(x).toLowerCase()===String(f).toLowerCase():String(x)===String(f))))throw Error('Additional move field must be separate from identity and grouping fields');
 if((native||d.adapter==='AR_FORM')&&['1','2','3','5','6','379','Request ID','Entry ID','Submitter','Created By','Create Date','Modified By','Modified Date','Last Modified By','Last Modified Date','Display ID','ID'].some(x=>x.toLowerCase()===String(f).toLowerCase()))throw Error('Additional move field must not be a system identity or audit field');
}
export function assertConfig(v:any):asserts v is KanbanConfiguration{
 if(!v||v.schemaVersion!==1||typeof v.boardKey!=='string'||!v.boardKey||typeof v.name!=='string'||!v.dataset||!['HELIX_RECORD','AR_FORM','REST'].includes(v.dataset.adapter))throw Error('Unsupported board configuration');
 const d=v.dataset;const native=d.adapter==='HELIX_RECORD';
 if(native&&(typeof d.recordDefinition!=='string'||!d.recordDefinition.trim()))throw Error('Record definition required');
 if(d.adapter==='AR_FORM'&&(typeof d.form!=='string'||!d.form.trim()))throw Error('AR form required');
 if(d.adapter==='REST'&&(typeof d.url!=='string'||!d.url.trim()))throw Error('REST URL required');
 if(!Number.isInteger(d.pageSize)||d.pageSize<1||d.pageSize>100||!Number.isInteger(d.maxRows)||d.maxRows<1||d.maxRows>500)throw Error('Invalid page limits');
 if(!v.grouping||(v.grouping.column!==null&&(!v.grouping.column||typeof v.grouping.column!=='object'))||!v.card||!Array.isArray(v.card.badges)||!v.filters||!Array.isArray(v.filters.searchFieldIds)||!v.move||typeof v.move.enabled!=='boolean'||typeof v.readOnly!=='boolean')throw Error('Incomplete board configuration');
 const validField=(x:any)=>native?Number.isSafeInteger(x)&&x>0:typeof x==='string'&&!!x.trim()&&!x.split('.').some(k=>['__proto__','prototype','constructor'].includes(k));
 for(const f of fieldsFor(v))if(!validField(f))throw Error('Invalid field mapping: '+String(f));
 for(const g of [v.grouping.column,v.grouping.swimlane].filter(Boolean)){if(!Array.isArray(g.values)||g.values.length>100||g.values.some((x:any)=>typeof x.key!=='string'||typeof x.label!=='string'||(x.value!==undefined&&x.value!==null&&!['string','number','boolean'].includes(typeof x.value)))||new Set(g.values.map((x:any)=>x.key)).size!==g.values.length)throw Error('Invalid grouping values');}
 if(v.laneMoveEnabled!==undefined&&(typeof v.laneMoveEnabled!=='boolean'||(v.laneMoveEnabled&&(v.readOnly||!v.grouping.swimlane||v.grouping.swimlane.fieldId===v.grouping.column?.fieldId||d.adapter==='REST'))))throw Error('Invalid swimlane move configuration');
 if(v.move.enabled&&(!v.grouping.column||v.readOnly||v.move.type!=='fieldUpdate'||v.move.fieldId!==v.grouping.column?.fieldId))throw Error('Invalid move configuration');
 assertAdditionalMoveField(v);
 if(d.adapter==='REST'&&v.move.enabled&&(typeof d.updateUrl!=='string'||!d.updateUrl.includes('{id}')||/^https?:\/\/[^/?#]*\{id\}/i.test(d.updateUrl)||!['PATCH','PUT','POST'].includes(d.updateMethod)||!d.updateField||!validField(d.updateField)||d.updateField.includes('.')))throw Error('REST updates require URL, method and flat update field');
}
export function rowsFor(rows:any[],field:Field,key:string):any[]{return rows.filter(r=>keyOf(fieldValue(r,field))===key);}
export function validMove(c:KanbanConfiguration,from:string,to:string,columns:KanbanValue[]=c.grouping.column?.values??[]):boolean{return !c.readOnly&&c.move.enabled&&!!c.grouping.column&&c.move.fieldId===c.grouping.column.fieldId&&from!==to&&columns.some(x=>x.key===to);}
export const UNGROUPED_COLUMN = "__YK_UNGROUPED__";
export function columnKey(row:any,c:KanbanConfiguration):string{return c.grouping.column?keyOf(fieldValue(row,c.grouping.column.fieldId)):UNGROUPED_COLUMN;}
export function targetValue(column:KanbanValue):any{return column.value!==undefined?column.value:column.key;}
export function restUrl(raw:string,origin:string):URL{if(typeof raw!=='string'||!raw.trim()||/[\x00-\x20\x7f\\]/.test(raw)||raw.startsWith('//'))throw Error('Invalid REST URL');const u=new URL(raw,origin);if(u.username||u.password||u.hash)throw Error('URL credentials and fragments not permitted');if(u.protocol!=='https:'&&!(u.protocol==='http:'&&u.origin===origin))throw Error('External REST must use HTTPS');return u;}
