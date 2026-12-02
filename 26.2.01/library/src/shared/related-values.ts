import {KanbanConfiguration,KanbanValue,fieldValue,keyOf,Field} from './kanban-core';
import type {BoardArea,BoardPreferences,BoardFilter} from './board-area';
import {compileQualification} from './qualification';
import {resolveContext} from './context-values';
import {linkFields} from './card-presentation';
export interface NativeLookup {record:string;recordId:1|379;key:number;label:number;qualification?:string;sort?:number;maxRows?:number}
export interface RelatedUpdate {field:number;source:number}
export interface ValueLookup extends NativeLookup {mode:'all'|'selected';includeEmpty?:boolean;updates?:RelatedUpdate[]}
export interface MembershipSource {record:string;recordId:1|379;valueField:number;contextField:number;primaryContextField:number;qualification?:string;allowEmpty?:boolean;maxRows?:number;contextDelimiter?:string}
export interface MembershipRule {field:Field;contextField:Field;allowEmpty:boolean;pairs:{value:unknown;context:unknown}[]}
export interface DestinationUpdate {field:Field;key:string;updates:{field:Field;value:string|number|boolean|null}[]}
export interface ResolvedValues {field:Field;values:KanbanValue[]}
export interface SavedSearchSource extends NativeLookup {expression:number}
export interface TransitionSource {record:string;recordId:1|379;from:number;to:number;qualification?:string;contextField?:number;primaryContextField?:number;maxRows?:number}
export interface TransitionRule {field:Field;from:unknown;to:unknown;contextField?:number;context?:unknown}
export const relationIcons = {layers:'M12 3 3 8l9 5 9-5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5',branch:'M6 3v12a4 4 0 0 0 4 4h6 M6 7h8a4 4 0 0 1 4 4v2 M3 3h6 M15 13h6 M16 16l3 3-3 3',link:'M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-2 2 M14 11a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l2-2',check:'M4 5h16v14H4z M8 12l3 3 5-6',flag:'M5 21V4 M5 5h13l-3 4 3 4H5',arrow:'M4 12h16 M14 6l6 6-6 6'} as const;
export type RelationIcon=keyof typeof relationIcons;
export function relationIconPath(icon:RelationIcon|undefined,direction:'incoming'|'outgoing'):string{return relationIcons[icon??(direction==='incoming'?'layers':'branch')]??relationIcons.link;}
export interface CardRelationType {key:string;outgoing:string;incoming:string;progress?:boolean;outgoingIcon?:RelationIcon;incomingIcon?:RelationIcon}
export interface CardRelationSource {record:string;recordId:1|379;primaryKey:number;from:number;to:number;type:number;qualification?:string;maxRows?:number;types:CardRelationType[]}
export interface CardRelationItem {key:string;title:string;done:boolean;recordId?:string;linkValues?:Record<string,unknown>}
export interface CardRelationGroup {typeKey:string;label:string;direction:'outgoing'|'incoming';iconPath:string;items:CardRelationItem[];progress:boolean;done:number}
export interface SavedSearch {id:string;name:string;qualification:string;error?:string}
const id=(x:unknown)=>typeof x==='number'&&Number.isSafeInteger(x)&&x>0;
function assertSource(s:any){if(!s||typeof s.record!=='string'||!s.record.trim()||s.record.length>255||![1,379].includes(s.recordId)||s.qualification!==undefined&&(typeof s.qualification!=='string'||s.qualification.length>10000)||s.maxRows!==undefined&&(!Number.isInteger(s.maxRows)||s.maxRows<1||s.maxRows>500))throw Error('Invalid native lookup source');}
export function assertLookup(s:any){assertSource(s);if(!id(s.key)||!id(s.label)||s.sort!==undefined&&!id(s.sort))throw Error('Invalid lookup field mapping');}
export function safeUpdateField(c:KanbanConfiguration,f:Field):boolean{return id(f)&&![1,2,3,5,6,16,379,c.dataset.recordIdField,c.dataset.idFieldId].includes(f as number);}
export function assertRelated(a:BoardArea){
 if(a.cardRelations){const x=a.cardRelations;assertSource(x);if(![x.primaryKey,x.from,x.to,x.type].every(id)||new Set([x.from,x.to,x.type]).size!==3||!Array.isArray(x.types)||!x.types.length||x.types.length>12||new Set(x.types.map(t=>t?.key)).size!==x.types.length||x.types.some(t=>!t||typeof t.key!=='string'||!t.key||t.key.length>100||typeof t.outgoing!=='string'||!t.outgoing.trim()||t.outgoing.length>80||typeof t.incoming!=='string'||!t.incoming.trim()||t.incoming.length>80||t.progress!==undefined&&typeof t.progress!=='boolean'||[t.incomingIcon,t.outgoingIcon].some(i=>i!==undefined&&(typeof i!=='string'||!Object.prototype.hasOwnProperty.call(relationIcons,i)))))throw Error('Invalid card relation mapping');}
 if(a.savedSearch){assertLookup(a.savedSearch);if(!id(a.savedSearch.expression))throw Error('Saved search qualification field required');}
 for(const f of a.fields){
  if(f.lookup){const l=f.lookup;assertLookup(l);if(!['all','selected'].includes(l.mode)||!(f.group||f.lane||f.card||f.filter||f.labelRole||f.assignee)||l.includeEmpty!==undefined&&typeof l.includeEmpty!=='boolean')throw Error('Invalid related value mapping');if(l.updates!==undefined&&(!Array.isArray(l.updates)||l.updates.length>8||!f.write||new Set(l.updates.map(u=>u.field)).size!==l.updates.length||l.updates.some(u=>!u||!id(u.source)||!safeUpdateField(a.defaultBoard,u.field)||u.field===f.id||!a.fields.some(x=>x.id===u.field))))throw Error('Invalid related update mapping');}
  if(f.transitions){const t=f.transitions;assertSource(t);if(!f.write||!id(t.from)||!id(t.to)||(t.contextField===undefined)!==(t.primaryContextField===undefined)||t.contextField!==undefined&&(!id(t.contextField)||!a.fields.some(x=>x.id===t.primaryContextField)))throw Error('Invalid transition field mapping');}
  if(f.membership){const m=f.membership;assertSource(m);if(!id(m.valueField)||!id(m.contextField)||!id(m.primaryContextField)||m.primaryContextField===f.id||!a.fields.some(x=>x.id===m.primaryContextField)||m.allowEmpty!==undefined&&typeof m.allowEmpty!=='boolean'||m.contextDelimiter!==undefined&&(typeof m.contextDelimiter!=='string'||!m.contextDelimiter.length||m.contextDelimiter.length>8))throw Error('Invalid membership mapping');}
 }
}
export type LookupReader=(config:KanbanConfiguration,signal:AbortSignal)=>Promise<any[]>;
function query(s:{record:string;recordId:1|379;qualification?:string;maxRows?:number},fields:number[],contexts:Map<string,unknown>):KanbanConfiguration{return {schemaVersion:1,boardKey:'lookup',name:'Lookup',dataset:{adapter:'HELIX_RECORD',recordDefinition:s.record,recordIdField:s.recordId,idFieldId:s.recordId,titleFieldId:s.recordId,pageSize:100,maxRows:s.maxRows??500,qualification:resolveContext(s.qualification,contexts)},grouping:{column:null,swimlane:null},card:{badges:[]},move:{enabled:false,type:'none',fieldId:null},filters:{searchFieldIds:[]},additionalFields:[...new Set(fields)],readOnly:true};}
/** Optional card relations, read-only and scoped to the native session. No per-card requests. */
export async function cardRelations(a:BoardArea,rows:any[],read:LookupReader,s:AbortSignal,contexts:Map<string,unknown>):Promise<Map<string,CardRelationGroup[]>>{
 const cfg=a.cardRelations,result=new Map<string,CardRelationGroup[]>();if(!cfg||!rows.length)return result;
 const keys=new Map<string,any>(),ambiguous=new Set<string>();const add=(r:any)=>{const k=keyOf(fieldValue(r,cfg.primaryKey));if(!k)return;if(keys.has(k)){ambiguous.add(k);return;}keys.set(k,r);};rows.forEach(add);
 const visible=new Set(keys.keys()),types=new Map(cfg.types.map(t=>[t.key,t]));
 const links=(await read(query(cfg,[cfg.from,cfg.to,cfg.type],contexts),s)).map(r=>({from:keyOf(fieldValue(r,cfg.from)),to:keyOf(fieldValue(r,cfg.to)),type:types.get(keyOf(fieldValue(r,cfg.type)))})).filter(l=>l.type&&l.from&&l.to&&l.from!==l.to&&(visible.has(l.from)||visible.has(l.to)));
 const missing=[...new Set(links.flatMap(l=>[l.from,l.to]))].filter(k=>!keys.has(k));const d=a.defaultBoard.dataset;const urlFields=linkFields(a.linkTemplate,true).map(Number);
 // Never concatenate unchecked string literals or reuse the user's transient board filters for related targets.
 const meta=a.fields.find(f=>f.id===cfg.primaryKey);const literal=(k:string)=>{if(meta?.numeric||meta?.integer){if(!/^-?\d+(?:\.\d+)?$/.test(k)||!Number.isFinite(Number(k)))throw Error('Invalid numeric related key');return String(Number(k));}if(/["\\\x00-\x1f\x7f]/.test(k))throw Error('Unsupported related key characters');return '"'+k+'"';};
 for(let offset=0;offset<missing.length;offset+=40){const part=missing.slice(offset,offset+40),filter=part.map(k=>"'"+cfg.primaryKey+"' = "+literal(k)).join(' OR ');const q={record:d.recordDefinition!,recordId:(d.recordIdField??379) as 1|379,qualification:[d.qualification,'('+filter+')'].filter(Boolean).map(x=>'('+x+')').join(' AND '),maxRows:100};const found=await read(query(q,[cfg.primaryKey,Number(d.idFieldId),Number(d.titleFieldId),...urlFields,...(a.retention?[Number(a.retention.terminalField)]:[])],contexts),s);const wanted=new Set(part);found.filter(r=>wanted.has(keyOf(fieldValue(r,cfg.primaryKey)))).forEach(add);}
 const seen=new Set<string>();const append=(key:string,other:string,type:CardRelationType,direction:'outgoing'|'incoming')=>{if(!visible.has(key)||ambiguous.has(key)||ambiguous.has(other))return;const row=keys.get(other);if(!row)return;const sig=JSON.stringify([key,other,type.key,direction]);if(seen.has(sig))return;seen.add(sig);const label=type[direction],groups=result.get(key)||[];let group=groups.find(g=>g.typeKey===type.key&&g.direction===direction);if(!group){group={typeKey:type.key,label,direction,iconPath:relationIconPath(direction==='incoming'?type.incomingIcon:type.outgoingIcon,direction),items:[],progress:direction==='outgoing'&&!!type.progress&&!!a.retention,done:0};groups.push(group);result.set(key,groups);}const done=!!a.retention?.terminalKeys.includes(keyOf(fieldValue(row,a.retention.terminalField)));group.items.push({key:keyOf(fieldValue(row,d.idFieldId))||other,title:String(fieldValue(row,d.titleFieldId)??'').slice(0,200),done,recordId:keyOf(fieldValue(row,d.recordIdField??379))||undefined,linkValues:Object.fromEntries(urlFields.map(f=>[String(f),fieldValue(row,f)]))});if(done)group.done++;};
 for(const l of links){append(l.from,l.to,l.type!,'outgoing');append(l.to,l.from,l.type!,'incoming');}return result;
}
type FieldType={numeric?:boolean;boolean?:boolean;integer?:boolean;values?:KanbanValue[]};
// Native transport may serialize numeric values as strings. Convert only fields with numeric metadata; never coerce character IDs.
export function normalizeNativeValue(f:FieldType|undefined,v:unknown):unknown{
 if(v===null||v===undefined||!f)return v;
 const numeric=!!(f.numeric||f.integer||f.values?.length&&f.values.every(x=>x.value===null||typeof x.value==='number'));
 if(numeric&&typeof v==='string'&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(v)){const n=Number(v);if(Number.isFinite(n)&&(!f.integer||Number.isSafeInteger(n)))return n;}
 return v;
}
function sameValue(c:KanbanConfiguration,field:Field,a:unknown,b:unknown):boolean{const meta=c.relatedFieldTypes?.[String(field)];const x=normalizeNativeValue(meta,a),y=normalizeNativeValue(meta,b);return x!==undefined&&y!==undefined&&x===y;}
const scalar=(v:unknown):v is string|number|boolean|null=>v===null||typeof v==='string'||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v);
function sorted(rows:any[],s:NativeLookup){return [...rows].sort((a,b)=>{const x=fieldValue(a,s.sort??s.label),y=fieldValue(b,s.sort??s.label);return typeof x==='number'&&typeof y==='number'?x-y:keyOf(x).localeCompare(keyOf(y),undefined,{numeric:true});});}
export function lookupValues(rows:any[],s:NativeLookup,meta?:FieldType):KanbanValue[]{const seen=new Set<string>();return sorted(rows,s).map(row=>{const value=normalizeNativeValue(meta,fieldValue(row,s.key)),label=fieldValue(row,s.label),key=keyOf(value);if(!scalar(value)||!key||typeof label!=='string'||!label.trim()||label.length>120||seen.has(key))throw Error('Missing or duplicate lookup key/label: '+s.record);seen.add(key);return {key,label,value};});}
/** Read only the optional catalogue scope source, without fetching cases or other lookups. */
export async function boardScopeValues(a:BoardArea,read:LookupReader,s:AbortSignal,contexts:Map<string,unknown>):Promise<KanbanValue[]>{
 const f=a.fields.find(f=>f.id===a.scopeField);if(!f)return [];const l=f.lookup;if(!l)return f.values||[];
 const rows=await read(query(l,[l.key,l.label,...(l.sort?[l.sort]:[])],contexts),s);const values=lookupValues(rows,l,f);if(values.some(v=>!typedValue(f,v.value)))throw Error('Scope value type does not match primary field');return values;
}
export async function columnSettingsValues(a:BoardArea,field:Field,read:LookupReader,s:AbortSignal,contexts:Map<string,unknown>):Promise<{values:KanbanValue[];scopePairs?:{key:string;scope:string}[]}>{
 const f=a.fields.find(f=>f.id===field);if(!f?.lookup)return {values:f?.values||[]};const l=f.lookup;
 const values=await boardScopeValues({...a,scopeField:field},read,s,contexts);if(l.includeEmpty)values.push({key:'',label:'—',value:null});
 const m=f.membership;if(!m||m.primaryContextField!==a.scopeField)return {values};
 const rows=await read(query(m,[m.valueField,m.contextField],contexts),s);const scopeMeta=a.fields.find(f=>f.id===a.scopeField);
 const scopePairs=rows.flatMap(row=>{const key=keyOf(normalizeNativeValue(f,fieldValue(row,m.valueField)));return membershipContexts(fieldValue(row,m.contextField),scopeMeta,m.contextDelimiter).map(scope=>({key,scope:keyOf(scope)}));});
 if(m.allowEmpty)for(const scope of new Set(scopePairs.map(x=>x.scope)))scopePairs.push({key:'',scope});
 return {values,scopePairs};
}
export async function savedSearches(a:BoardArea,read:LookupReader,s:AbortSignal,contexts:Map<string,unknown>):Promise<SavedSearch[]>{const source=a.savedSearch;if(!source)return [];const rows=await read(query(source,[source.key,source.label,source.expression,...(source.sort?[source.sort]:[])],contexts),s);const values=lookupValues(rows,source);const byKey=new Map(rows.map(row=>[keyOf(fieldValue(row,source.key)),row]));return values.map(v=>{try{return {id:v.key,name:v.label,qualification:compileQualification(a,fieldValue(byKey.get(v.key),source.expression))};}catch(e){return {id:v.key,name:v.label,qualification:'',error:e instanceof Error?e.message:String(e)};}});}
export function savedQuickFilters(filters:BoardFilter[],searches:SavedSearch[]):BoardFilter[]{return filters.map(f=>{if(f.savedSearchId===undefined)return f;const selected=searches.find(x=>x.id===f.savedSearchId);if(!selected||selected.error||!selected.qualification)throw Error('Saved quick search unavailable: '+(f.label||f.savedSearchId));return {...f,qualification:selected.qualification};});}
/** Expand a scalar, a delimited field or an array into complete typed membership keys. */
export function membershipContexts(raw:unknown,meta:FieldType|undefined,delimiter?:string):unknown[]{
 const items=Array.isArray(raw)?raw:typeof raw==='string'&&delimiter!==undefined?raw.split(delimiter):[raw];
 const values=items.map(v=>typeof v==='string'&&delimiter!==undefined?v.trim():v).filter(v=>v!==null&&v!==undefined&&v!=='').map(v=>normalizeNativeValue(meta,v));
 if(values.some(v=>!scalar(v)||meta&&!typedValue(meta,v)))throw Error('Invalid membership context value');
 return [...new Set(values)];
}
/** Read membership of the current native session user. The group lookup qualification is an independent restriction. */
export async function myGroupKeys(a:BoardArea,read:LookupReader,s:AbortSignal,contexts:Map<string,unknown>,resolved?:KanbanConfiguration):Promise<string[]>{
 const f=a.fields.find(f=>f.id===a.myAssigneeField),m=f?.membership;if(!m)return [];
 const group=a.fields.find(x=>x.id===m.primaryContextField);if(!group)throw Error('Missing group mapping');
 const q={...m,qualification:[m.qualification,"'"+m.valueField+"' = $USER$"].filter(Boolean).map(x=>'('+x+')').join(' AND ')};
 const rows=await read(query(q,[m.contextField],contexts),s);const keys=[...new Set(rows.flatMap(r=>membershipContexts(fieldValue(r,m.contextField),group,m.contextDelimiter).map(keyOf)))];
 const allowed=group.lookup?(resolved?.relatedLabels?.find(x=>x.field===group.id)?.values??lookupValues(await read(query(group.lookup,[group.lookup.key,group.lookup.label,...(group.lookup.sort?[group.lookup.sort]:[])],contexts),s),group.lookup,group)):group.values;
 return allowed?keys.filter(k=>allowed.some(v=>v.key===k)):keys;
}
export function searchBase(a:BoardArea,base:string|undefined,p:BoardPreferences|undefined,searches:SavedSearch[]):string{if(!p?.savedSearchId)return base||'';if(!a.savedSearch)throw Error('Saved searches not configured');const selected=searches.find(x=>x.id===p.savedSearchId);if(!selected)throw Error('Selected saved search unavailable; select a new search');if(selected.error||!selected.qualification)throw Error('Saved search not supported: '+(selected.error||'empty qualification'));return [base,selected.qualification].filter(Boolean).map(x=>'('+x+')').join(' AND ');}
/** Scope-dependent columns with a different swimlane require a single explicit board scope. */
export function applyColumnScope(a:BoardArea,b:KanbanConfiguration,p:BoardPreferences|undefined):KanbanConfiguration{
 if(a.scopeField===undefined||!p||!b.grouping.column||b.grouping.swimlane?.fieldId===a.scopeField)return b;
 const rule=b.membershipRules?.find(r=>r.field===b.grouping.column!.fieldId&&r.contextField===a.scopeField);if(!rule)return b;
 const keys=[...new Set(p.filters.filter(f=>f.field===a.scopeField&&f.qualification===undefined).map(f=>f.value))];if(keys.length!==1)throw Error('Select one scope or group swimlanes by scope');
 const allowed=new Set(rule.pairs.filter(x=>keyOf(x.context)===keys[0]).map(x=>keyOf(x.value)));if(rule.allowEmpty)allowed.add('');
 return {...b,grouping:{...b.grouping,column:{...b.grouping.column,values:b.grouping.column.values.filter(v=>allowed.has(v.key))}}};
}
export async function resolveBoardLookups(a:BoardArea,b:KanbanConfiguration,read:LookupReader,s:AbortSignal,contexts:Map<string,unknown>):Promise<KanbanConfiguration>{
 const c=structuredClone(b),rules:TransitionRule[]=[],ruleFields:Field[]=[],memberships:MembershipRule[]=[],updates:DestinationUpdate[]=[],labels:ResolvedValues[]=[];
 c.relatedFieldTypes=Object.fromEntries(a.fields.map(f=>[String(f.id),{numeric:f.numeric,integer:f.integer,boolean:f.boolean,values:f.values}]));
 const cache=new Map<string,Promise<any[]>>();const load=(source:{record:string;recordId:1|379;qualification?:string;maxRows?:number},fields:number[])=>{const q=query(source,[...new Set(fields)].sort((x,y)=>x-y),contexts),key=JSON.stringify(q.dataset)+JSON.stringify(q.additionalFields);let pending=cache.get(key);if(!pending){pending=read(q,s);cache.set(key,pending);}return pending;};
 const axes=[c.grouping.column,c.grouping.swimlane].filter(g=>g!==null);const active=new Set(axes.map(g=>g!.fieldId));
 for(const f of a.fields){const g=axes.find(x=>x!.fieldId===f.id);if(f.lookup){const l=f.lookup,rows=await load(l,[l.key,l.label,...(l.sort?[l.sort]:[]),...(l.updates||[]).map(u=>u.source)]);const values=lookupValues(rows,l,f);if(values.some(v=>!typedValue(f,v.value)))throw Error('Lookup value type does not match primary field: '+f.label);if(l.includeEmpty)values.push({key:'',label:'—',value:null});labels.push({field:f.id,values});
  if(g){if(values.length>100)throw Error('Too many grouping values; narrow lookup qualification');g.values=l.mode==='all'&&(g!==c.grouping.column||!g.values.length)?values:l.mode==='all'?values.filter(v=>g.values.some(x=>x.key===v.key)).map(v=>({...v,label:g.values.find(x=>x.key===v.key)!.label})):g.values.map(v=>{const match=values.find(x=>x.key===v.key);return match?{...match,label:v.label}:null;}).filter((v):v is KanbanValue=>v!==null);g.strictValues=true;
   if(l.updates?.length){const byKey=new Map(rows.map(row=>[keyOf(normalizeNativeValue(f,fieldValue(row,l.key))),row]));for(const v of g.values){const row=byKey.get(v.key);if(!row)throw Error('Related update requires a destination row');updates.push({field:f.id,key:v.key,updates:l.updates.map(u=>{const target=a.fields.find(x=>x.id===u.field)!,value=normalizeNativeValue(target,fieldValue(row,u.source));if(!scalar(value)||!typedValue(target,value))throw Error('Invalid related update value: '+target.label);return {field:u.field,value};})});}}
  }
 }
 if(active.has(f.id)&&f.transitions){const t=f.transitions,rows=await load(t,[t.from,t.to,...(t.contextField?[t.contextField]:[])]);ruleFields.push(f.id);for(const row of rows){const from=normalizeNativeValue(f,fieldValue(row,t.from)),to=normalizeNativeValue(f,fieldValue(row,t.to)),context=t.contextField?normalizeNativeValue(a.fields.find(x=>x.id===t.primaryContextField),fieldValue(row,t.contextField)):undefined;if(!scalar(from)||!scalar(to)||!typedValue(f,from)||!typedValue(f,to)||t.contextField&&!scalar(context))throw Error('Invalid transition row');rules.push({field:f.id,from,to,contextField:t.primaryContextField,context});}}
 if(f.membership&&(active.has(f.id)||active.has(f.membership.primaryContextField))){const m=f.membership,rows=await load(m,[m.valueField,m.contextField]);memberships.push({field:f.id,contextField:m.primaryContextField,allowEmpty:!!m.allowEmpty,pairs:rows.flatMap(row=>{const value=normalizeNativeValue(f,fieldValue(row,m.valueField));if(!scalar(value)||!typedValue(f,value))throw Error('Invalid membership row');return membershipContexts(fieldValue(row,m.contextField),a.fields.find(x=>x.id===m.primaryContextField),m.contextDelimiter).map(context=>({value,context}));})});}
 }
 c.transitionFields=ruleFields;c.transitionRules=rules;c.membershipRules=memberships;c.destinationUpdates=updates;c.relatedLabels=labels;return c;
}
function typedValue(f:{numeric?:boolean;boolean?:boolean;integer?:boolean;values?:KanbanValue[]},v:unknown){return v===null||scalar(v)&&(!f.numeric||typeof v==='number')&&(!f.boolean||typeof v==='boolean')&&(!f.integer||Number.isSafeInteger(v))&&(!f.values?.length||f.values.some(x=>x.key===keyOf(v)));}
export function allowedTransition(c:KanbanConfiguration,field:Field,from:unknown,to:unknown,read:(field:Field)=>unknown):boolean{if(sameValue(c,field,from,to)||!c.transitionFields?.includes(field))return true;return !!c.transitionRules?.some(r=>r.field===field&&sameValue(c,field,r.from,from)&&sameValue(c,field,r.to,to)&&(r.contextField===undefined||sameValue(c,r.contextField,r.context,read(r.contextField))));}

/** Derive every direct assignment before the native record is mutated. No domain-specific fields. */
export function plannedUpdates(c:KanbanConfiguration,changes:{field:Field;value:unknown}[],read:(field:Field)=>unknown):Map<Field,string|number|boolean|null>{
 const assignments=new Map<Field,string|number|boolean|null>();const put=(field:Field,input:unknown)=>{const meta=c.relatedFieldTypes?.[String(field)],value=normalizeNativeValue(meta,input);if(!safeUpdateField(c,field)||!scalar(value)||meta&&!typedValue(meta,value))throw Error('Invalid move update field or value');if(assignments.has(field)&&assignments.get(field)!==value)throw Error('Conflicting destination updates for field '+field);assignments.set(field,value);};
 for(const change of changes){if(!allowedTransition(c,change.field,read(change.field),change.value,read))throw Error('Transition not permitted');put(change.field,change.value);for(const u of c.destinationUpdates?.find(x=>x.field===change.field&&x.key===keyOf(change.value))?.updates||[])put(u.field,u.value);}
 if(changes.length&&c.additionalMoveField)put(c.additionalMoveField.field,c.additionalMoveField.value);
 // Indirect updates of another mapped transition field must obey that field's rules as well.
 for(const [field,value] of assignments)if(!allowedTransition(c,field,read(field),value,read))throw Error('Transition not permitted');
 const proposed=(field:Field)=>assignments.has(field)?assignments.get(field):read(field);
 for(const rule of c.membershipRules||[]){if(!assignments.has(rule.field)&&!assignments.has(rule.contextField))continue;const value=proposed(rule.field),context=proposed(rule.contextField);if(rule.allowEmpty&&(value===null||value===''))continue;if(!rule.pairs.some(p=>sameValue(c,rule.field,p.value,value)&&sameValue(c,rule.contextField,p.context,context)))throw Error('Destination membership not permitted');}
 return assignments;
}
