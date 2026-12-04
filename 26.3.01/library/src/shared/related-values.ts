import {KanbanConfiguration,KanbanValue,fieldValue,keyOf,Field,MAX_LOOKUP_ROWS,DEFAULT_LOOKUP_ROWS} from './kanban-core';
import type {BoardArea,BoardPreferences,BoardFilter,AreaField} from './board-area';
import {compileQualification} from './qualification';
import {resolveContext} from './context-values';
import {linkFields} from './card-presentation';
export interface NativeLookup {record:string;recordId:1|379;key:number;label:number;qualification?:string;sort?:number;maxRows?:number;allowRepeatedKeys?:boolean}
export interface RelatedUpdate {field:number;source:number}
export interface ValueLookup extends NativeLookup {mode:'all'|'selected';usedOnly?:boolean;keyType?:'text'|'number';includeEmpty?:boolean;updates?:RelatedUpdate[]}
export interface MembershipSource {record:string;recordId:1|379;valueField:number;additionalValueField?:number;contextField:number;primaryContextField:number;qualification?:string;allowEmpty?:boolean;maxRows?:number;contextDelimiter?:string}
/** Derive membership dynamically from the same qualified transition rows; do not create reverse transitions. */
export function membershipSource(f:AreaField):MembershipSource|undefined{
 if(!f.membershipFromTransitions)return f.membership;
 const t=f.transitions;if(!t||!t.contextField||!t.primaryContextField)throw Error('Derive statuses from transitions requires both case context fields: '+f.label);
 return {record:t.record,recordId:t.recordId,valueField:t.from,additionalValueField:t.to,contextField:t.contextField,primaryContextField:t.primaryContextField,qualification:t.qualification,maxRows:t.maxRows,allowEmpty:false};
}
export interface MembershipRule {field:Field;contextField:Field;allowEmpty:boolean;pairs:{value:unknown;context:unknown}[]}
export interface DestinationUpdate {field:Field;key:string;contextField?:Field;contextKey?:string;updates:{field:Field;value:string|number|boolean|null}[]}
export interface ResolvedValues {field:Field;values:KanbanValue[];contextField?:Field;byContext?:Record<string,KanbanValue[]>}
export interface SavedSearchSource extends NativeLookup {expression:number}
export interface TransitionSource {record:string;recordId:1|379;from:number;to:number;qualification?:string;contextField?:number;primaryContextField?:number;maxRows?:number}
export interface TransitionRule {field:Field;from:unknown;to:unknown;contextField?:number;context?:unknown}
export const relationIcons = {layers:'M12 3 3 8l9 5 9-5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5',branch:'M6 3v12a4 4 0 0 0 4 4h6 M6 7h8a4 4 0 0 1 4 4v2 M3 3h6 M15 13h6 M16 16l3 3-3 3',link:'M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-2 2 M14 11a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l2-2',check:'M4 5h16v14H4z M8 12l3 3 5-6',flag:'M5 21V4 M5 5h13l-3 4 3 4H5',arrow:'M4 12h16 M14 6l6 6-6 6'} as const;
export type RelationIcon=keyof typeof relationIcons;
export function relationIconPath(icon:RelationIcon|undefined,direction:'incoming'|'outgoing'):string{return relationIcons[icon??(direction==='incoming'?'layers':'branch')]??relationIcons.link;}
export interface CardRelationType {key:string;outgoing:string;incoming:string;progress?:boolean;display?:'inline'|'expand';outgoingIcon?:RelationIcon;incomingIcon?:RelationIcon}
export interface CardRelationSource {record:string;recordId:1|379;primaryKey:number;from:number;to:number;type:number;mode?:'perRecord'|'legacy';matchKeyType?:'text'|'number';qualification?:string;maxRows?:number;types:CardRelationType[]}
export interface CardRelationItem {key:string;title:string;done:boolean;recordId?:string;linkValues?:Record<string,unknown>}
export interface CardRelationGroup {typeKey:string;label:string;direction:'outgoing'|'incoming';iconPath:string;items:CardRelationItem[];progress:boolean;done:number;inline?:boolean}
export interface SavedSearch {id:string;name:string;qualification:string;error?:string}
const id=(x:unknown)=>typeof x==='number'&&Number.isSafeInteger(x)&&x>0;
function assertSource(s:any){if(!s||typeof s.record!=='string'||!s.record.trim()||s.record.length>255)throw Error('Invalid native lookup source: Record / AR Form is required (max 255 characters)');if(![1,379].includes(s.recordId))throw Error('Invalid native lookup source: '+s.record+' — Native identity must be 1 or 379');if(s.qualification!==undefined&&(typeof s.qualification!=='string'||s.qualification.length>10000))throw Error('Invalid native lookup source: '+s.record+' — Invalid qualification');if(s.maxRows!==undefined&&(!Number.isInteger(s.maxRows)||s.maxRows<1||s.maxRows>MAX_LOOKUP_ROWS))throw Error('Invalid native lookup source: '+s.record+' — Maximum rows must be 1–'+MAX_LOOKUP_ROWS);}
export function assertLookup(s:any){assertSource(s);if(!id(s.key)||!id(s.label)||s.sort!==undefined&&!id(s.sort)||s.allowRepeatedKeys!==undefined&&typeof s.allowRepeatedKeys!=='boolean')throw Error('Invalid lookup field mapping');}
export function safeUpdateField(c:KanbanConfiguration,f:Field):boolean{return id(f)&&![1,2,3,5,6,16,379,c.dataset.recordIdField,c.dataset.idFieldId].includes(f as number);}
export function assertRelated(a:BoardArea){
 if(a.cardRelations){const x=a.cardRelations;assertSource(x);const direct=x.mode==='perRecord';
  if(a.defaultBoard.dataset.adapter!=='HELIX_RECORD'||![x.primaryKey,x.from,x.to,x.type].every(id)||new Set([x.from,x.to,x.type]).size!==3||x.mode!==undefined&&!['perRecord','legacy'].includes(x.mode)||direct&&!['text','number'].includes(x.matchKeyType!)||!Array.isArray(x.types)||!x.types.length||x.types.length>12||new Set(x.types.map(t=>t?.key)).size!==x.types.length||x.types.some(t=>!t||typeof t.key!=='string'||!t.key.trim()||t.key.length>100||typeof t.outgoing!=='string'||!t.outgoing.trim()||t.outgoing.length>80||!direct&&(typeof t.incoming!=='string'||!t.incoming.trim()||t.incoming.length>80)||t.progress!==undefined&&typeof t.progress!=='boolean'||t.display!==undefined&&!['inline','expand'].includes(t.display)||[t.incomingIcon,t.outgoingIcon].some(i=>i!==undefined&&(typeof i!=='string'||!Object.prototype.hasOwnProperty.call(relationIcons,i)))))throw Error('Invalid card relation mapping: check current key, related key, relation type and display rules');}

 if(a.savedSearch){assertLookup(a.savedSearch);if(a.savedSearch.allowRepeatedKeys)throw Error('Saved search IDs must be unique');if(!id(a.savedSearch.expression))throw Error('Saved search qualification field required');}
 for(const f of a.fields){
  if(f.lookup){const l=f.lookup;assertLookup(l);if(l.usedOnly!==undefined&&typeof l.usedOnly!=='boolean'||l.keyType!==undefined&&!['text','number'].includes(l.keyType)||l.usedOnly&&!l.keyType)throw Error('Used-only lookup requires source key type: '+f.label);if(!['all','selected'].includes(l.mode)||!(f.group||f.lane||f.card||f.filter||f.labelRole||f.assignee)||l.includeEmpty!==undefined&&typeof l.includeEmpty!=='boolean')throw Error('Invalid related value mapping');if(l.updates!==undefined&&(!Array.isArray(l.updates)||l.updates.length>8||!f.write||new Set(l.updates.map(u=>u.field)).size!==l.updates.length||l.updates.some(u=>!u||!id(u.source)||!safeUpdateField(a.defaultBoard,u.field)||u.field===f.id||!a.fields.some(x=>x.id===u.field))))throw Error('Invalid related update mapping');}
  if(f.transitions){const t=f.transitions;assertSource(t);if(!f.write||!id(t.from)||!id(t.to)||(t.contextField===undefined)!==(t.primaryContextField===undefined)||t.contextField!==undefined&&(!id(t.contextField)||!a.fields.some(x=>x.id===t.primaryContextField)))throw Error('Invalid transition field mapping');}
  if(f.membershipFromTransitions&&f.lookup?.usedOnly)throw Error('Derived status columns require all status definitions; disable Load only values used on the board: '+f.label);
  if(f.membershipFromTransitions!==undefined&&typeof f.membershipFromTransitions!=='boolean'||f.membershipFromTransitions&&f.membership)throw Error('Invalid membership source mode: '+f.label);
  const m=membershipSource(f);if(m){assertSource(m);if(!id(m.valueField)||m.additionalValueField!==undefined&&(!id(m.additionalValueField)||m.additionalValueField===m.valueField)||!id(m.contextField)||!id(m.primaryContextField)||m.primaryContextField===f.id||!a.fields.some(x=>x.id===m.primaryContextField)||m.allowEmpty!==undefined&&typeof m.allowEmpty!=='boolean'||m.contextDelimiter!==undefined&&(typeof m.contextDelimiter!=='string'||!m.contextDelimiter.length||m.contextDelimiter.length>8))throw Error('Invalid membership mapping');}
 }
}
/** A bounded cache of completed display-only reads. Never shared between components or sessions. */
export class DisplayLookupCache {
 private entries=new Map<string,{until:number;rows:any[]}>();
 clear(){this.entries.clear();}
 async read(c:KanbanConfiguration,read:LookupReader,s:AbortSignal):Promise<any[]>{const key=JSON.stringify(c.dataset)+JSON.stringify(c.additionalFields),now=Date.now(),hit=this.entries.get(key);if(!s.aborted&&hit&&hit.until>now)return hit.rows;const rows=await read(c,s);if(!s.aborted&&rows.length<=10000){this.entries.delete(key);this.entries.set(key,{until:Date.now()+30000,rows});while(this.entries.size>4)this.entries.delete(this.entries.keys().next().value!);}return rows;}
}
function scopedLookupQueries<S extends {record:string;recordId:1|379;qualification?:string;maxRows?:number}>(source:S,field:number,kind:'text'|'number',keys:string[]):S[]{
 const unique=[...new Set(keys.filter(k=>k!==''))],out:S[]=[];for(let i=0;i<unique.length;i+=30){const clauses=unique.slice(i,i+30).map(k=>{if(kind==='number'){if(!/^-?\d+(?:\.\d+)?$/.test(k)||!Number.isFinite(Number(k)))throw Error('Invalid numeric lookup key for '+source.record);return "'"+field+"' = "+k;}if(/["\\\x00-\x1f\x7f]/.test(k))throw Error('Unsupported character in lookup key for '+source.record);return "'"+field+"' = \""+k+"\"";});out.push({...source,qualification:[source.qualification,'('+clauses.join(' OR ')+')'].filter(Boolean).map(q=>'('+q+')').join(' AND ')});}return out;
}
export type LookupReader=(config:KanbanConfiguration,signal:AbortSignal)=>Promise<any[]>;
function query(s:{record:string;recordId:1|379;qualification?:string;maxRows?:number},fields:number[],contexts:Map<string,unknown>):KanbanConfiguration{return {schemaVersion:1,boardKey:'lookup',name:'Lookup',dataset:{adapter:'HELIX_RECORD',recordDefinition:s.record,recordIdField:s.recordId,idFieldId:s.recordId,titleFieldId:s.recordId,pageSize:100,maxRows:s.maxRows??DEFAULT_LOOKUP_ROWS,relatedRead:true,qualification:resolveContext(s.qualification,contexts)},grouping:{column:null,swimlane:null},card:{badges:[]},move:{enabled:false,type:'none',fieldId:null},filters:{searchFieldIds:[]},additionalFields:[...new Set(fields)],readOnly:true};}
/** Optional card relations, read-only and scoped to the native session. No per-card requests. */
export async function cardRelations(a:BoardArea,rows:any[],read:LookupReader,s:AbortSignal,contexts:Map<string,unknown>):Promise<Map<string,CardRelationGroup[]>>{
 const cfg=a.cardRelations,result=new Map<string,CardRelationGroup[]>();if(!cfg||!rows.length)return result;
 const keys=new Map<string,any>(),ambiguous=new Set<string>();const add=(r:any)=>{const k=keyOf(fieldValue(r,cfg.primaryKey));if(!k)return;if(keys.has(k)){ambiguous.add(k);return;}keys.set(k,r);};rows.forEach(add);
 const visible=new Set(keys.keys()),types=new Map(cfg.types.map(t=>[t.key,t]));
 // In per-record mode the relation row explicitly identifies the current card (from mapping)
 // and its related card (to mapping). Never infer a reciprocal relation from another row.
 const direct=cfg.mode==='perRecord',limit=cfg.maxRows??(direct?DEFAULT_LOOKUP_ROWS:500);
 const sourceRows:any[]=[];
 const requests=direct?scopedLookupQueries({...cfg,maxRows:limit},cfg.from,cfg.matchKeyType??'text',[...visible]):[{...cfg,maxRows:limit}];
 for(const source of requests){const found=await read(query(source,[cfg.from,cfg.to,cfg.type],contexts),s);sourceRows.push(...found);if(sourceRows.length>limit)throw Error('Card relations exceed lookup limit for '+cfg.record+' ('+limit+')');}
 const links=sourceRows.map(r=>({from:keyOf(fieldValue(r,cfg.from)),to:keyOf(fieldValue(r,cfg.to)),type:types.get(keyOf(fieldValue(r,cfg.type)))})).filter(l=>l.type&&l.from&&l.to&&l.from!==l.to&&(visible.has(l.from)||!direct&&visible.has(l.to)));

 const missing=[...new Set(links.flatMap(l=>[l.from,l.to]))].filter(k=>!keys.has(k));const d=a.defaultBoard.dataset;const urlFields=linkFields(a.linkTemplate,true).map(Number);
 // Never concatenate unchecked string literals or reuse the user's transient board filters for related targets.
 const meta=a.fields.find(f=>f.id===cfg.primaryKey);const literal=(k:string)=>{if(meta?.numeric||meta?.integer){if(!/^-?\d+(?:\.\d+)?$/.test(k)||!Number.isFinite(Number(k)))throw Error('Invalid numeric related key');return String(Number(k));}if(/["\\\x00-\x1f\x7f]/.test(k))throw Error('Unsupported related key characters');return '"'+k+'"';};
 for(let offset=0;offset<missing.length;offset+=40){const part=missing.slice(offset,offset+40),filter=part.map(k=>"'"+cfg.primaryKey+"' = "+literal(k)).join(' OR ');const q={record:d.recordDefinition!,recordId:(d.recordIdField??379) as 1|379,qualification:[d.qualification,'('+filter+')'].filter(Boolean).map(x=>'('+x+')').join(' AND '),maxRows:100};const found=await read(query(q,[cfg.primaryKey,Number(d.idFieldId),Number(d.titleFieldId),...urlFields,...(a.retention?[Number(a.retention.terminalField)]:[])],contexts),s);const wanted=new Set(part);found.filter(r=>wanted.has(keyOf(fieldValue(r,cfg.primaryKey)))).forEach(add);}
 const seen=new Set<string>();const append=(key:string,other:string,type:CardRelationType,direction:'outgoing'|'incoming')=>{if(!visible.has(key)||ambiguous.has(key)||ambiguous.has(other))return;const row=keys.get(other);if(!row)return;const sig=JSON.stringify([key,other,type.key,direction]);if(seen.has(sig))return;seen.add(sig);const label=type[direction],groups=result.get(key)||[];let group=groups.find(g=>g.typeKey===type.key&&g.direction===direction);if(!group){group={typeKey:type.key,label,direction,iconPath:relationIconPath(direction==='incoming'?type.incomingIcon:type.outgoingIcon,direction),items:[],progress:direction==='outgoing'&&!!type.progress&&!!a.retention,done:0,...(direct?{inline:type.display==='inline'&&!type.progress}:{})};groups.push(group);result.set(key,groups);}const terminal=a.retention, status=terminal?keyOf(fieldValue(row,terminal.terminalField)):'';const done=!!terminal&&(terminal.terminalKeys.includes(status)||terminal.minimumStatus!==undefined&&/^-?\d+$/.test(status)&&Number.isSafeInteger(Number(status))&&Number(status)>=terminal.minimumStatus);group.items.push({key:keyOf(fieldValue(row,d.idFieldId))||other,title:String(fieldValue(row,d.titleFieldId)??'').slice(0,200),done,recordId:keyOf(fieldValue(row,d.recordIdField??379))||undefined,linkValues:Object.fromEntries(urlFields.map(f=>[String(f),fieldValue(row,f)]))});if(done)group.done++;};
 for(const l of links){append(l.from,l.to,l.type!,'outgoing');if(!direct)append(l.to,l.from,l.type!,'incoming');}return result;
}
type FieldType={numeric?:boolean;boolean?:boolean;integer?:boolean;character?:boolean;values?:KanbanValue[]};
// Normalize the write value to the primary field type. Exact character keys (including leading zeroes) are preserved.
export function normalizeNativeValue(f:FieldType|undefined,v:unknown):unknown{
 if(v===null||v===undefined||!f)return v;
 const numeric=!!(f.numeric||f.integer||f.values?.length&&f.values.every(x=>x.value===null||typeof x.value==='number'));
 if(f.character&&typeof v==='number'&&Number.isFinite(v))return String(v);
 if(numeric&&typeof v==='string'&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(v.trim())){const n=Number(v.trim());if(Number.isFinite(n)&&(!f.integer||Number.isSafeInteger(n)))return n;}
 return v;
}
// Share one scalar comparison between transition and membership checks.
function comparisonKey(meta:FieldType|undefined,value:unknown):string|null|undefined{
 const v=normalizeNativeValue(meta,value);if(!scalar(v)||meta&&!typedValue(meta,v))return undefined;
 if(v===null)return null;return typeof v==='boolean'?'boolean:'+String(v):'key:'+keyOf(v);
}
function sameValue(c:KanbanConfiguration,field:Field,a:unknown,b:unknown):boolean{const meta=c.relatedFieldTypes?.[String(field)];const x=comparisonKey(meta,a),y=comparisonKey(meta,b);return x!==undefined&&y!==undefined&&x===y;}
function lookupMeta(f:FieldType):FieldType{return f.character!==undefined||f.numeric||f.integer||f.boolean||f.values?.some(v=>v.value!==null&&v.value!==undefined&&typeof v.value!=='string')?f:{...f,character:true};}
const equivalentScalar=(a:unknown,b:unknown)=>a===b||(typeof a==='number'&&typeof b==='string'||typeof a==='string'&&typeof b==='number')&&keyOf(a)===keyOf(b);
const scalar=(v:unknown):v is string|number|boolean|null=>v===null||typeof v==='string'||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v);
function sorted(rows:any[],s:NativeLookup){return [...rows].sort((a,b)=>{const x=fieldValue(a,s.sort??s.label),y=fieldValue(b,s.sort??s.label);return typeof x==='number'&&typeof y==='number'?x-y:keyOf(x).localeCompare(keyOf(y),undefined,{numeric:true});});}
export function lookupValues(rows:any[],s:NativeLookup,meta?:FieldType):KanbanValue[]{
 const seen=new Map<string,{value:KanbanValue;row:any}>();for(const row of sorted(rows,s)){const value=normalizeNativeValue(meta?lookupMeta(meta):meta,fieldValue(row,s.key)),label=fieldValue(row,s.label),key=keyOf(value);if(!scalar(value)||!key||typeof label!=='string'||!label.trim()||label.length>120)throw Error('Missing lookup key/label: '+s.record+' [record '+JSON.stringify(keyOf(fieldValue(row,s.recordId)))+'] — key field '+s.key+', label field '+s.label+'; expected non-empty scalar ID and CHAR display name (max 120 characters)');const previous=seen.get(key);if(previous){const updates=(s as ValueLookup).updates||[];if(!s.allowRepeatedKeys||previous.value.label!==label||s.sort!==undefined&&!equivalentScalar(fieldValue(previous.row,s.sort),fieldValue(row,s.sort))||updates.some(u=>!equivalentScalar(fieldValue(previous.row,u.source),fieldValue(row,u.source))))throw Error('Missing or duplicate lookup key/label (conflicting or non-unique key '+key+'): '+s.record);continue;}seen.set(key,{value:{key,label,value},row});}return [...seen.values()].map(x=>x.value);
}
/** Same-source status membership: status IDs are unique only within their case type. */
export function contextualStatusSource(f:AreaField):MembershipSource|undefined{
 const l=f.lookup,m=f.membership;return l&&m&&!f.membershipFromTransitions&&!m.contextDelimiter&&!m.additionalValueField&&!m.allowEmpty&&!l.includeEmpty&&l.record===m.record&&l.recordId===m.recordId&&l.key===m.valueField&&(l.qualification||'')===(m.qualification||'')&&(l.maxRows??DEFAULT_LOOKUP_ROWS)===(m.maxRows??DEFAULT_LOOKUP_ROWS)?m:undefined;
}
function contextualValues(a:BoardArea,f:AreaField,m:MembershipSource,rows:any[]):{values:KanbanValue[];byContext:Record<string,KanbanValue[]>;rowsByContext:Map<string,any[]>}{
 const l=f.lookup!,meta=a.fields.find(x=>x.id===m.primaryContextField),buckets=new Map<string,any[]>();
 for(const row of rows){const raw=fieldValue(row,m.contextField),keys=membershipContexts(raw,meta);if(keys.length!==1)throw Error('Missing or invalid case type ID in '+l.record+' [record '+keyOf(fieldValue(row,l.recordId))+']');const key=keyOf(keys[0]);const bucket=buckets.get(key)||[];bucket.push(row);buckets.set(key,bucket);}
 const byContext:Record<string,KanbanValue[]>=Object.create(null),global=new Map<string,{value:KanbanValue;names:Set<string>}>();
 for(const [context,items] of buckets){const values=lookupValues(items,l,f);byContext[context]=values;for(const v of values){const item=global.get(v.key)||{value:v,names:new Set<string>()};item.names.add(v.label);global.set(v.key,item);}}
 // Global selectors are deliberately neutral for ambiguous IDs; headers/card labels use case context.
 return {values:[...global.values()].map(({value,names})=>({...value,label:names.size===1?value.label:value.key+' (multiple case types)'})),byContext,rowsByContext:buckets};
}
const contextualIndexes=new WeakMap<ResolvedValues,Map<string,Map<string,KanbanValue>>>();
export function contextualValue(c:KanbanConfiguration,field:Field,context:string,key:string):KanbanValue|undefined{
 const source=c.relatedLabels?.find(x=>x.field===field&&x.byContext);if(!source)return undefined;let index=contextualIndexes.get(source);if(!index){index=new Map(Object.entries(source.byContext!).map(([k,vs])=>[k,new Map(vs.map(v=>[v.key,v]))]));contextualIndexes.set(source,index);}return index.get(context)?.get(key);
}
export function contextualColumns(c:KanbanConfiguration,field:Field,context:string,values:KanbanValue[]):KanbanValue[]{
 const source=c.relatedLabels?.find(x=>x.field===field&&x.byContext);if(!source)return values;const allowed=new Map(values.map(v=>[v.key,v]));const scoped=Object.prototype.hasOwnProperty.call(source.byContext,context)?source.byContext![context]:[];return scoped.filter(v=>allowed.has(v.key)).map(v=>({...allowed.get(v.key)!,label:v.label}));
}
export function contextualRowLabel(c:KanbanConfiguration|undefined|null,field:Field,row:any):string|undefined{const source=c?.relatedLabels?.find(x=>x.field===field&&x.byContext);return source&&c?contextualValue(c,field,keyOf(fieldValue(row,source.contextField!)),keyOf(fieldValue(row,field)))?.label:undefined;}
/** Read only the optional catalogue scope source, without fetching cases or other lookups. */
export async function boardScopeValues(a:BoardArea,read:LookupReader,s:AbortSignal,contexts:Map<string,unknown>):Promise<KanbanValue[]>{
 const f=a.fields.find(f=>f.id===a.scopeField);if(!f)return [];const l=f.lookup;if(!l)return f.values||[];
 const m=contextualStatusSource(f);const rows=await read(query(l,[l.key,l.label,...(l.sort?[l.sort]:[]),...(m?[m.contextField]:[])],contexts),s);const values=m?contextualValues(a,f,m,rows).values:lookupValues(rows,l,f);if(values.some(v=>!typedValue(f,v.value)))throw Error('Scope value type does not match primary field');return values;
}
function membershipFields(m:MembershipSource):number[]{return [m.valueField,...(m.additionalValueField?[m.additionalValueField]:[]),m.contextField];}
function membershipPairs(a:BoardArea,f:AreaField,m:MembershipSource,rows:any[]):MembershipRule['pairs']{
 const meta=a.fields.find(x=>x.id===m.primaryContextField),pairs=new Map<string,{value:unknown;context:unknown}>();
 for(const row of rows){const diagnostic=(role:string,field:number,raw:unknown)=>'Invalid membership '+role+': '+m.record+' [record '+JSON.stringify(keyOf(fieldValue(row,m.recordId)))+'] field '+field+' = '+(raw===undefined?'undefined':JSON.stringify(raw)?.slice(0,160))+'; primary field '+(role==='context'?meta?.label:f.label);
  const rawContext=fieldValue(row,m.contextField);let contexts:unknown[];try{contexts=membershipContexts(rawContext,meta,m.contextDelimiter);}catch{throw Error(diagnostic('context',m.contextField,rawContext));}
  // Delimited User Group List may legitimately be empty. A missing scalar context cannot authorize a destination.
  if(!contexts.length){if(rawContext===undefined)throw Error(diagnostic('context',m.contextField,rawContext));continue;}
  for(const field of [m.valueField,...(m.additionalValueField?[m.additionalValueField]:[])]){const raw=fieldValue(row,field),value=normalizeNativeValue(lookupMeta(f),raw);if(!scalar(value)||!typedValue(f,value))throw Error(diagnostic('row',field,raw));if(value===null||value==='')continue;
   for(const context of contexts){const k=JSON.stringify([keyOf(value),keyOf(context)]);pairs.set(k,{value,context});}}
 }return [...pairs.values()];
}
export async function columnSettingsValues(a:BoardArea,field:Field,read:LookupReader,s:AbortSignal,contexts:Map<string,unknown>,section?:Field|null):Promise<{values:KanbanValue[];scopePairs?:{key:string;scope:string;label?:string}[];scopeField?:Field;scopeValues?:KanbanValue[]}>{
 const f=a.fields.find(f=>f.id===field);if(!f?.lookup)return {values:f?.values||[]};const l=f.lookup;
 const cm=contextualStatusSource(f);const shared=cm?await read(query(l,[l.key,l.label,cm.contextField,...(l.sort?[l.sort]:[])],contexts),s):undefined;const cv=cm&&shared?contextualValues(a,f,cm,shared):undefined;const values=cv?.values??await boardScopeValues({...a,scopeField:field},read,s,contexts);if(l.includeEmpty)values.push({key:'',label:'—',value:null});
 const m=membershipSource(f);if(!m||(m.primaryContextField!==a.scopeField&&m.primaryContextField!==section))return {values};
 const rows=shared??await read(query(m,membershipFields(m),contexts),s);
 const scopePairs=membershipPairs(a,f,m,rows).map(p=>({key:keyOf(p.value),scope:keyOf(p.context),label:cv?.byContext[keyOf(p.context)]?.find(v=>v.key===keyOf(p.value))?.label}));
 if(m.allowEmpty)for(const scope of new Set(scopePairs.map(x=>x.scope)))scopePairs.push({key:'',scope,label:undefined});
 return {values,scopePairs,scopeField:m.primaryContextField,...(m.primaryContextField!==a.scopeField?{scopeValues:await (async()=>{const v=await boardScopeValues({...a,scopeField:m.primaryContextField},read,s,contexts);const contextField=a.fields.find(f=>f.id===m.primaryContextField);return v.length||contextField?.lookup||contextField?.values?.length?v:[...new Set(scopePairs.map(x=>x.scope))].map(key=>({key,label:key,value:key}));})()}:{})};
}
export async function savedSearches(a:BoardArea,read:LookupReader,s:AbortSignal,contexts:Map<string,unknown>):Promise<SavedSearch[]>{const source=a.savedSearch;if(!source)return [];const rows=await read(query({...source,maxRows:source.maxRows??500},[source.key,source.label,source.expression,...(source.sort?[source.sort]:[])],contexts),s);const values=lookupValues(rows,source);const byKey=new Map(rows.map(row=>[keyOf(fieldValue(row,source.key)),row]));return values.map(v=>{try{return {id:v.key,name:v.label,qualification:compileQualification(a,fieldValue(byKey.get(v.key),source.expression))};}catch(e){return {id:v.key,name:v.label,qualification:'',error:e instanceof Error?e.message:String(e)};}});}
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
 const l=group.lookup,shared=!!l&&!m.contextDelimiter&&l.allowRepeatedKeys&&l.record===m.record&&l.recordId===m.recordId&&l.key===m.contextField&&resolveContext(l.qualification,contexts)===resolveContext(m.qualification,contexts)&&(l.maxRows??DEFAULT_LOOKUP_ROWS)===(m.maxRows??DEFAULT_LOOKUP_ROWS);
 const q={...m,qualification:[m.qualification,"'"+m.valueField+"' = $USER$"].filter(Boolean).map(x=>'('+x+')').join(' AND ')};
 const rows=await read(query(q,[m.contextField,...(shared&&l?[l.label,...(l.sort?[l.sort]:[])]:[])],contexts),s);const keys=[...new Set(rows.flatMap(r=>membershipContexts(fieldValue(r,m.contextField),group,m.contextDelimiter).map(keyOf)))];
 let allowed:KanbanValue[]|undefined=group.values;if(l){const existing=resolved?.relatedLabels?.find(x=>x.field===group.id);if(l.usedOnly||shared&&!existing){const found:any[]=shared?rows:[];if(!shared)for(const source of scopedLookupQueries(l,l.key,l.keyType!,keys))found.push(...await read(query(source,[l.key,l.label,...(l.sort?[l.sort]:[])],contexts),s));allowed=lookupValues(found,l,group);if(existing){const merged=new Map(existing.values.map(v=>[v.key,v]));for(const v of allowed){const old=merged.get(v.key);if(old&&old.label!==v.label)throw Error('Conflicting group label in '+l.record);merged.set(v.key,v);}existing.values=[...merged.values()];}else if(resolved)(resolved.relatedLabels??=[]).push({field:group.id,values:allowed});}else allowed=existing?.values??lookupValues(await read(query(l,[l.key,l.label,...(l.sort?[l.sort]:[])],contexts),s),l,group);}
 const available=allowed?new Set(allowed.map(v=>v.key)):undefined;return available?keys.filter(k=>available.has(k)):keys;
}
export function searchBase(a:BoardArea,base:string|undefined,p:BoardPreferences|undefined,searches:SavedSearch[]):string{if(!p?.savedSearchId)return base||'';if(!a.savedSearch)throw Error('Saved searches not configured');const selected=searches.find(x=>x.id===p.savedSearchId);if(!selected)throw Error('Selected saved search unavailable; select a new search');if(selected.error||!selected.qualification)throw Error('Saved search not supported: '+(selected.error||'empty qualification'));return [base,selected.qualification].filter(Boolean).map(x=>'('+x+')').join(' AND ');}
/** Scope-dependent columns with a different swimlane require a single explicit board scope. */
export function applyColumnScope(a:BoardArea,b:KanbanConfiguration,p:BoardPreferences|undefined):KanbanConfiguration{
 if(a.scopeField===undefined||!p||!b.grouping.column||((b.grouping.section??b.grouping.swimlane)?.fieldId===a.scopeField))return b;
 const rule=b.membershipRules?.find(r=>r.field===b.grouping.column!.fieldId&&r.contextField===a.scopeField);if(!rule)return b;
 const keys=[...new Set(p.filters.filter(f=>f.field===a.scopeField&&f.qualification===undefined).map(f=>f.value))];if(keys.length!==1)throw Error('Select one scope or group sections by scope');
 const allowed=new Set(rule.pairs.filter(x=>keyOf(x.context)===keys[0]).map(x=>keyOf(x.value)));if(rule.allowEmpty)allowed.add('');
 return {...b,grouping:{...b.grouping,column:{...b.grouping.column,values:contextualColumns(b,b.grouping.column.fieldId,keys[0],b.grouping.column.values.filter(v=>allowed.has(v.key)))}}};
}
export async function resolveBoardLookups(a:BoardArea,b:KanbanConfiguration,read:LookupReader,s:AbortSignal,contexts:Map<string,unknown>,boardRows?:any[],displayCache?:DisplayLookupCache,preferences?:BoardPreferences):Promise<KanbanConfiguration>{
 const c=structuredClone(b),rules:TransitionRule[]=[],ruleFields:Field[]=[],memberships:MembershipRule[]=[],updates:DestinationUpdate[]=[],labels:ResolvedValues[]=[];
 c.relatedFieldTypes=Object.fromEntries(a.fields.map(f=>[String(f.id),{numeric:f.numeric,integer:f.integer,boolean:f.boolean,character:(f.lookup||f.transitions||f.membership||f.membershipFromTransitions?lookupMeta(f).character:f.character),values:f.values}]));
 const axes=[c.grouping.column,c.grouping.swimlane,c.grouping.section].filter(Boolean);const active=new Set(axes.map(g=>g!.fieldId));
 // A destination can update other fields. Their restrictions must not be bypassed just because they are not axes.
 if(c.additionalMoveField)active.add(c.additionalMoveField.field);for(let changed=true;changed;){changed=false;for(const f of a.fields)if(active.has(f.id))for(const u of f.lookup?.updates||[])if(!active.has(u.field)){active.add(u.field);changed=true;}}

 type Source={record:string;recordId:1|379;qualification?:string;maxRows?:number};
 const requests=new Map<string,{source:Source;fields:Set<number>;fresh:boolean;pending?:Promise<any[]>}>();
 const sourceKey=(source:Source)=>JSON.stringify(query(source,[],contexts).dataset);
 const register=(source:Source,fields:number[],fresh:boolean)=>{const key=sourceKey(source);let entry=requests.get(key);if(!entry){entry={source,fields:new Set(),fresh};requests.set(key,entry);}entry.fresh ||= fresh;fields.forEach(f=>entry!.fields.add(f));};
 const load=(source:Source,fields:number[])=>{const key=sourceKey(source),entry=requests.get(key);if(!entry)throw Error('Unplanned lookup request');if(!entry.pending){const cfg=query(entry.source,[...entry.fields].sort((x,y)=>x-y),contexts);entry.pending=!entry.fresh&&displayCache?displayCache.read(cfg,read,s):read(cfg,s);}return entry.pending;};
 const groupField=a.fields.find(f=>f.id===a.myAssigneeField)?.membership?.primaryContextField;
 const keysFor=(f:Field)=>[...new Set([...(boardRows||[]).map(r=>keyOf(fieldValue(r,f))),...axes.filter(g=>g!.fieldId===f).flatMap(g=>g!.values.map(v=>v.key)),...(preferences?.filters||[]).filter(x=>x.field===f).map(x=>x.value),...(preferences?.quickFilters||[]).filter(x=>x.field===f).map(x=>x.value)])];
 const scoped=new Map<Field,Source[]>(),scopedMembership=new Map<Field,Source[]>();
 for(const f of a.fields){const l=f.lookup,t=f.transitions,m=membershipSource(f);
  if(l){const sources=l.usedOnly&&boardRows?scopedLookupQueries(l,l.key,l.keyType!,keysFor(f.id)):[l];scoped.set(f.id,sources);for(const source of sources)register(source,[l.key,l.label,...(l.sort?[l.sort]:[]),...(l.updates||[]).map(u=>u.source),...(contextualStatusSource(f)?[contextualStatusSource(f)!.contextField]:[])],active.has(f.id)||f.id===groupField||!!l.updates?.length);}
  if(active.has(f.id)&&t)register(t,[t.from,t.to,...(t.contextField?[t.contextField]:[])],true);
  if(m&&(active.has(f.id)||active.has(m.primaryContextField))){const indirect=a.fields.some(x=>x.lookup?.updates?.some(u=>u.field===f.id))||c.additionalMoveField?.field===f.id;const sources=!m.additionalValueField&&l?.usedOnly&&boardRows&&l.record===m.record&&l.recordId===m.recordId&&l.key===m.valueField&&!indirect?scopedLookupQueries(m,m.valueField,l.keyType!,keysFor(f.id)):[m];scopedMembership.set(f.id,sources);for(const source of sources)register(source,membershipFields(m),true);}
 }
 // Avoid serial network round trips across unrelated sources; at most four concurrent native reads.
 const planned=[...requests.values()];for(let i=0;i<planned.length;i+=4){if(s.aborted)throw Error('Aborted');const settled=await Promise.allSettled(planned.slice(i,i+4).map(entry=>load(entry.source,[])));const failed=settled.find((x):x is PromiseRejectedResult=>x.status==='rejected');if(failed)throw failed.reason;}
 const loadMany=async(sources:Source[],fields:number[])=>{const rows:any[]=[];for(const source of sources){rows.push(...await load(source,fields));if(rows.length>MAX_LOOKUP_ROWS)throw Error('Related lookup row limit exceeded: '+source.record);}return rows;};
 for(const f of a.fields){const g=axes.find(x=>x!.fieldId===f.id);if(f.lookup){const l=f.lookup,rows=await loadMany(scoped.get(f.id)!,[l.key,l.label,...(l.sort?[l.sort]:[]),...(l.updates||[]).map(u=>u.source)]);const cm=contextualStatusSource(f),cv=cm?contextualValues(a,f,cm,rows):undefined;const found=cv?.values??lookupValues(rows,l,f),wanted=l.usedOnly&&boardRows?new Set(keysFor(f.id)):undefined;const values=wanted?found.filter(v=>wanted.has(v.key)):found;if(values.some(v=>!typedValue(f,v.value)))throw Error('Lookup value type does not match primary field: '+f.label);if(l.includeEmpty)values.push({key:'',label:'—',value:null});labels.push({field:f.id,values,...(cv&&cm?{contextField:cm.primaryContextField,byContext:cv.byContext}:{})});
  if(g){const selected=new Map(g.values.map(v=>[v.key,v])),available=new Map(values.map(v=>[v.key,v]));g.values=l.mode==='all'&&(g!==c.grouping.column||!g.values.length||f.membershipFromTransitions)?values:l.mode==='all'?values.filter(v=>selected.has(v.key)).map(v=>({...v,label:selected.get(v.key)!.label})):g.values.map(v=>{const match=available.get(v.key);return match?{...match,label:v.label}:null;}).filter((v):v is KanbanValue=>v!==null);g.strictValues=true;
   if(l.usedOnly&&boardRows)g.observedOnly=true;
   if(g.values.length>100&&!(g===c.grouping.column&&membershipSource(f))){if(!boardRows)throw Error('Large grouping catalogue: load board rows or select a smaller set of columns');const observed=new Set(boardRows.map(r=>keyOf(fieldValue(r,g.fieldId))));const explicit=new Set((g===c.grouping.column?b.grouping.column:g===c.grouping.section?b.grouping.section:b.grouping.swimlane)?.values.map(v=>v.key)||[]);g.values=g.values.filter(v=>observed.has(v.key)||explicit.has(v.key)||v.key==='');g.observedOnly=true;}
   if(l.updates?.length){const allowed=new Set(g.values.map(v=>v.key));for(const [context,bucket] of cv?.rowsByContext??new Map<string,any[]>([['',rows]])){const byKey=new Map(bucket.map(row=>[keyOf(normalizeNativeValue(lookupMeta(f),fieldValue(row,l.key))),row]));for(const [key,row] of byKey){if(!allowed.has(key))continue;updates.push({field:f.id,key,...(cm?{contextField:cm.primaryContextField,contextKey:context}:{}),updates:l.updates.map(u=>{const target=a.fields.find(x=>x.id===u.field)!,value=normalizeNativeValue(target,fieldValue(row,u.source));if(!scalar(value)||!typedValue(target,value))throw Error('Invalid related update value: '+target.label);return {field:u.field,value};})});}}}
  }
 }
 if(active.has(f.id)&&f.transitions){const t=f.transitions,rows=await load(t,[t.from,t.to,...(t.contextField?[t.contextField]:[])]);ruleFields.push(f.id);for(const row of rows){
  const from=transitionValue(row,t,t.from,'From',lookupMeta(f),f.label),to=transitionValue(row,t,t.to,'To',lookupMeta(f),f.label);
  const primaryContext=a.fields.find(x=>x.id===t.primaryContextField),context=t.contextField?transitionValue(row,t,t.contextField,'Context',primaryContext,primaryContext?.label??String(t.primaryContextField)):undefined;
  rules.push({field:f.id,from,to,contextField:t.primaryContextField,context});}}
 const m=membershipSource(f);if(m&&(active.has(f.id)||active.has(m.primaryContextField))){const rows=await loadMany(scopedMembership.get(f.id)!,membershipFields(m));memberships.push({field:f.id,contextField:m.primaryContextField,allowEmpty:!!m.allowEmpty,pairs:membershipPairs(a,f,m,rows)});}
 }
 c.transitionFields=ruleFields;c.transitionRules=rules;c.membershipRules=memberships.map(r=>({...r,pairs:[...new Map(r.pairs.map(p=>[JSON.stringify([keyOf(p.value),keyOf(p.context)]),p])).values()]}));c.destinationUpdates=updates;c.relatedLabels=labels;
 const column=c.grouping.column,rule=column&&memberships.find(r=>r.field===column.fieldId);if(column&&rule&&column.values.length>100){const available=new Set(column.values.map(v=>v.key)),counts=new Map<string,Set<string>>();for(const pair of rule.pairs){if(!available.has(keyOf(pair.value)))continue;const k=keyOf(pair.context),set=counts.get(k)||new Set<string>();set.add(keyOf(pair.value));counts.set(k,set);}for(const [context,keys] of counts){if(keys.size+(rule.allowEmpty&&available.has('')?1:0)>100)throw Error('More than 100 available columns for context '+context+'; narrow the status source qualification');}}
 return c;
}
/** Include source record and field in invalid transition diagnostics. */
function transitionValue(row:any,source:TransitionSource,field:number,role:string,meta:FieldType|undefined,label:string):unknown{
 const raw=fieldValue(row,field),value=normalizeNativeValue(meta,raw);
 if(!scalar(value)||meta&&!typedValue(meta,value)||role==='Context'&&(value===null||value==='')){
  const describe=(x:unknown)=>x===undefined?'undefined':x===null?'null':typeof x==='string'?JSON.stringify(x.slice(0,120)):typeof x==='number'||typeof x==='boolean'?String(x):'['+typeof x+']';
  const expected=meta?.integer?'INT':meta?.numeric?'numeric':meta?.character?'CHAR':meta?.boolean?'boolean':'scalar';
  throw Error('Invalid transition row: '+source.record+' [record '+describe(fieldValue(row,source.recordId))+'] '+role+' field '+field+' = '+describe(raw)+' ('+typeof raw+'); expected '+expected+' compatible with '+label);
 }
 return value;
}
function typedValue(f:FieldType,v:unknown){return v===null||scalar(v)&&(!f.character||typeof v==='string')&&(!f.numeric||typeof v==='number')&&(!f.boolean||typeof v==='boolean')&&(!f.integer||Number.isSafeInteger(v))&&(!f.values?.length||f.values.some(x=>x.key===keyOf(v)));}
const membershipIndex=new WeakMap<MembershipRule,Set<string>>();
function containsMembership(c:KanbanConfiguration,r:MembershipRule,value:unknown,context:unknown):boolean{
 const key=(f:Field,v:unknown)=>comparisonKey(c.relatedFieldTypes?.[String(f)],v);
 const valueKey=key(r.field,value),contextKey=key(r.contextField,context);if(valueKey===undefined||contextKey===undefined)return false;
 let set=membershipIndex.get(r);if(!set){set=new Set(r.pairs.map(p=>JSON.stringify([key(r.field,p.value),key(r.contextField,p.context)])));membershipIndex.set(r,set);}return set.has(JSON.stringify([valueKey,contextKey]));
}
const transitionIndex=new WeakMap<KanbanConfiguration,Map<Field,Map<string,TransitionRule[]>>>();
export function allowedTransition(c:KanbanConfiguration,field:Field,from:unknown,to:unknown,read:(field:Field)=>unknown):boolean{if(sameValue(c,field,from,to)||!c.transitionFields?.includes(field))return true;let index=transitionIndex.get(c);if(!index){index=new Map();for(const r of c.transitionRules||[]){const byKey=index.get(r.field)||new Map<string,TransitionRule[]>(),k=JSON.stringify([keyOf(normalizeNativeValue(c.relatedFieldTypes?.[String(r.field)],r.from)),keyOf(normalizeNativeValue(c.relatedFieldTypes?.[String(r.field)],r.to))]);const bucket=byKey.get(k)||[];bucket.push(r);byKey.set(k,bucket);index.set(r.field,byKey);}transitionIndex.set(c,index);}const meta=c.relatedFieldTypes?.[String(field)],k=JSON.stringify([keyOf(normalizeNativeValue(meta,from)),keyOf(normalizeNativeValue(meta,to))]);return !!index.get(field)?.get(k)?.some(r=>sameValue(c,field,r.from,from)&&sameValue(c,field,r.to,to)&&(r.contextField===undefined||sameValue(c,r.contextField,r.context,read(r.contextField))));}

/** Derive every direct assignment before the native record is mutated. No domain-specific fields. */
export function plannedUpdates(c:KanbanConfiguration,changes:{field:Field;value:unknown}[],read:(field:Field)=>unknown):Map<Field,string|number|boolean|null>{
 const assignments=new Map<Field,string|number|boolean|null>();const put=(field:Field,input:unknown)=>{const meta=c.relatedFieldTypes?.[String(field)],value=normalizeNativeValue(meta,input);if(!safeUpdateField(c,field)||!scalar(value)||meta&&!typedValue(meta,value))throw Error('Invalid move update field or value');if(assignments.has(field)&&assignments.get(field)!==value)throw Error('Conflicting destination updates for field '+field);assignments.set(field,value);};
 for(const change of changes){if(!allowedTransition(c,change.field,read(change.field),change.value,read))throw Error('Transition not permitted');put(change.field,change.value);for(const u of c.destinationUpdates?.find(x=>x.field===change.field&&x.key===keyOf(change.value)&&(x.contextField===undefined||x.contextKey===keyOf(read(x.contextField))))?.updates||[])put(u.field,u.value);}
 if(changes.length&&c.additionalMoveField)put(c.additionalMoveField.field,c.additionalMoveField.value);
 if(c.grouping.section&&assignments.has(c.grouping.section.fieldId)&&keyOf(assignments.get(c.grouping.section.fieldId))!==keyOf(read(c.grouping.section.fieldId)))throw Error('Moving between sections is not permitted');
 // Indirect updates of another mapped transition field must obey that field's rules as well.
 for(const [field,value] of assignments)if(!allowedTransition(c,field,read(field),value,read))throw Error('Transition not permitted');
 const proposed=(field:Field)=>assignments.has(field)?assignments.get(field):read(field);
 for(const rule of c.membershipRules||[]){if(!assignments.has(rule.field)&&!assignments.has(rule.contextField))continue;const value=proposed(rule.field),context=proposed(rule.contextField);if(rule.allowEmpty&&(value===null||value===''))continue;if(!(rule.pairs.length>100?containsMembership(c,rule,value,context):rule.pairs.some(p=>sameValue(c,rule.field,p.value,value)&&sameValue(c,rule.contextField,p.context,context))))throw Error('Destination membership not permitted');}
 return assignments;
}
