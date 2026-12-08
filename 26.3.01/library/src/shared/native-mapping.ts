import {configureAssignmentDirectory} from './related-values';
import {linkFields,titleLength,validTitleLength} from './card-presentation';
import {AreaField,BoardArea,assertArea,simpleArea,explicitColumn} from './board-area';
import {KanbanValue,keyOf,AdditionalMoveField,MAX_BOARD_ROWS} from './kanban-core';
export const roles=['group','lane','card','filter','write','labelRole','colorRole','assignee','avatar'] as const;
export type MappingRole=typeof roles[number];
export interface NativeField {id:number;label:string;type:string;values:KanbanValue[];writable:boolean;scalar:boolean}
export interface NativeDraft {restrictBoardEditors?:boolean;lockColumnGrouping?:boolean;lockSectionGrouping?:boolean;lockSwimlaneGrouping?:boolean;assignmentDirectory?:BoardArea['assignmentDirectory'];myAssigneeField?:number;retention?:BoardArea['retention'];scopeField?:number;singleScope?:boolean;sectionField?:number|null;record:string;nativeArForm?:boolean;areaKey:string;key:number|null;title:number|null;column:number|null;lane:number|null;fields:AreaField[];link:string;allowLaneMove:boolean;areaName:string;qualification:string;pageSize:number;maxRows:number;readOnly:boolean;allowCreate:boolean;allowEdit:boolean;allowArchive:boolean;requireBoardFilter?:boolean;refreshValues?:boolean;defaultColumnsText?:string;extraField?:number|null;extraValue?:string;extraNull?:boolean;titleMaxLength?:number;presentation?:Partial<Record<'label'|'color'|'assignee'|'avatar',number|null>>}
const clone=<T>(v:T):T=>JSON.parse(JSON.stringify(v));
export function metadataFields(def:any):NativeField[]{
 const fs=def?.fieldDefinitions;if(!Array.isArray(fs))throw Error('Record definition did not return fieldDefinitions');
 const seen=new Set<number>();
 return fs.filter((f:any)=>f&&Number.isSafeInteger(Number(f.id))&&Number(f.id)>0&&typeof f.name==='string'&&f.name.trim()).map((f:any):NativeField=>{
  const type=String(f.resourceType||'').split('.').pop()||'Unknown';
  const scalar=/^(Character|Selection|Integer|Real|Decimal|Date|Time|DateTime|Boolean|Currency)FieldDefinition$/.test(type);
  const writable=/^(Character|Selection|Integer|Real|Decimal|Boolean)FieldDefinition$/.test(type)&&String(f.fieldOption).toUpperCase()!=='SYSTEM'&&!f.fieldMapping&&!f.readOnly&&Number(f.id)!==1&&Number(f.id)!==379;
  const values:KanbanValue[]=type==='SelectionFieldDefinition'&&f.optionNamesById&&typeof f.optionNamesById==='object'?Object.entries(f.optionNamesById).filter(([k,v])=>/^\d+$/.test(k)&&Number.isSafeInteger(Number(k))&&typeof v==='string'&&v.trim()).map(([k,v])=>({key:keyOf(Number(k)),label:String(v),value:Number(k)})):[];
  return {id:Number(f.id),label:f.name,type,scalar,writable,values};
 }).filter((f:NativeField)=>{if(seen.has(f.id))return false;seen.add(f.id);return true;}).sort((a:NativeField,b:NativeField)=>a.label.localeCompare(b.label)||a.id-b.id);
}
export function readNativeArea(raw:unknown):BoardArea|null{if(typeof raw!=='string'||!raw.trim())return null;const a=JSON.parse(raw);assertArea(a);return a;}
export function draftFrom(record:string,props:any,existing:BoardArea|null):NativeDraft{
 if(existing){const b=existing.defaultBoard;if(b.dataset.adapter!=='HELIX_RECORD'||b.dataset.recordDefinition!==record)throw Error('Existing area data source is locked. Add a new component and unique area key to use a different record.');return {record,restrictBoardEditors:existing.restrictBoardEditors,lockColumnGrouping:existing.lockColumnGrouping,lockSectionGrouping:existing.lockSectionGrouping,lockSwimlaneGrouping:existing.lockSwimlaneGrouping,assignmentDirectory:existing.assignmentDirectory?clone(existing.assignmentDirectory):undefined,myAssigneeField:typeof existing.myAssigneeField==='number'?existing.myAssigneeField:undefined,retention:existing.retention?clone(existing.retention):undefined,sectionField:existing.sectionField===null?null:typeof existing.sectionField==='number'?existing.sectionField:typeof b.grouping.section?.fieldId==='number'?b.grouping.section.fieldId:typeof existing.scopeField==='number'&&b.grouping.swimlane?.fieldId===existing.scopeField?existing.scopeField:undefined,singleScope:existing.singleScope===true,scopeField:typeof existing.scopeField==='number'?existing.scopeField:undefined,nativeArForm:b.dataset.recordIdField===1,areaKey:existing.areaKey,key:Number(b.dataset.idFieldId),title:Number(b.dataset.titleFieldId),column:b.grouping.column?Number(b.grouping.column.fieldId):null,lane:b.grouping.swimlane&&b.grouping.swimlane.fieldId!==(existing.sectionField!==undefined?existing.sectionField:b.grouping.section?.fieldId??existing.scopeField)?Number(b.grouping.swimlane.fieldId):null,fields:clone(existing.fields),presentation:existing.defaultAppearance?Object.fromEntries((['label','color','assignee','avatar'] as const).filter(k=>Object.prototype.hasOwnProperty.call(existing.defaultAppearance,k)).map(k=>[k,existing.defaultAppearance![k]])):undefined,titleMaxLength:existing.defaultAppearance?.titleMaxLength,link:existing.linkTemplate||'',allowLaneMove:!!existing.allowLaneMove,areaName:existing.name,qualification:b.dataset.qualification||'',pageSize:b.dataset.pageSize,maxRows:b.dataset.maxRows,readOnly:b.readOnly,allowCreate:existing.allowCreate!==false,allowEdit:existing.allowEdit!==false,allowArchive:existing.allowArchive===true,requireBoardFilter:existing.requireBoardFilter===true,...(b.additionalMoveField?{extraField:Number(b.additionalMoveField.field),extraValue:String(b.additionalMoveField.value??''),extraNull:b.additionalMoveField.value===null}:{})};}
 const num=(x:any)=>Number.isSafeInteger(Number(x))&&Number(x)>0?Number(x):null;
 const key=num(props.keyField),title=num(props.titleField),column=num(props.columnField);
 if(record&&props.areaKey&&key&&title&&(column||props.fieldMap)){const a=simpleArea(props.areaKey,record,String(key),String(title),String(column??''),props.fieldMap||'',props.columnValues||'');return {...draftFrom(record,{},a),link:props.cardLinkTemplate||'',allowLaneMove:String(props.allowLaneMove)==='true'};}
 return {record,nativeArForm:!!props.arFormName,areaKey:String(props.areaKey||''),key,title,column,lane:null,fields:[],titleMaxLength:titleLength(),link:String(props.cardLinkTemplate||''),allowLaneMove:String(props.allowLaneMove)==='true',areaName:String(props.areaKey||''),qualification:'',pageSize:100,maxRows:5000,readOnly:false,allowCreate:true,allowEdit:true,allowArchive:false};
}
export function roleAllowed(field:NativeField,role:MappingRole):boolean{if(role==='write')return field.writable;if(role==='avatar')return field.type==='CharacterFieldDefinition';return field.scalar;}
export function toggleRole(d:NativeDraft,field:NativeField,role:MappingRole,enabled:boolean):void{
 if(enabled&&!roleAllowed(field,role))throw Error('Role is not supported for this field');
 let f=d.fields.find(x=>x.id===field.id);if(!f){if(!enabled)return;f={id:field.id,label:field.label};if(field.values.length)f.values=clone(field.values);d.fields.push(f);}
 f[role]=enabled;
 if(!enabled&&!roles.some(r=>f![r])&&f.id!==d.column&&f.id!==d.lane){if(!d.fields.some(x=>x.groupLabelField===f!.id)&&!(f.nativeName&&f.label!==f.nativeName&&(f.id===d.key||f.id===d.title)))d.fields=d.fields.filter(x=>x!==f);}if(!f.group&&!f.lane)delete f.groupLabelField;
}
/** User-facing label only; keep historical names for existing qualifications. */
export function setNativeFieldLabel(d:NativeDraft,field:NativeField,raw:string):void{
 const label=raw.trim()||field.label;
 if(!field.scalar||(raw.trim()&&/^\d+$/.test(label)&&label!==String(field.id))||label.length>120||/[\x00-\x1f\x7f]/.test(label))throw Error('Display name must be at most 120 characters without control characters');
 let f=d.fields.find(x=>x.id===field.id);const fresh=!f;
 if(!f){if(label===field.label)return;if(d.fields.length>=40)throw Error('Maximum 40 mapped fields');f={id:field.id,label:field.label};}
 if(f.label===label)return;
 const previous=[...new Set([...(f.labelAliases||[]),f.label,...(f.nativeName?[f.nativeName]:[])])].filter(x=>x!==label&&x!==field.label);
 if(previous.length>50||previous.some(x=>x.length>200))throw Error('Too many previous display names; use field IDs in qualifications');
 const names=(x:AreaField)=>[x.label,x.nativeName,...(x.labelAliases||[])].filter(Boolean).map(v=>v!.toLowerCase());
 if(d.fields.some(x=>x!==f&&names(x).includes(label.toLowerCase())))throw Error('Display name conflicts with another mapped field: '+label);
 f.label=label;f.nativeName=field.label;if(previous.length)f.labelAliases=previous;else delete f.labelAliases;if(fresh)d.fields.push(f);
}
/** Suggestions only for an unmapped new record; no implicit write permission. */
export function suggestNativeMapping(d:NativeDraft,metadata:NativeField[]):boolean{
 if(d.key!==null||d.title!==null||d.column!==null||d.lane!==null||d.fields.length)return false;
 const field=(id:number,type?:string)=>metadata.find(f=>f.id===id&&f.scalar&&(!type||f.type===type));
 const key=field(1,'CharacterFieldDefinition')??field(379,'CharacterFieldDefinition');
 const title=field(8,'CharacterFieldDefinition');const status=field(7,'SelectionFieldDefinition');
 if(key)d.key=key.id;if(title)d.title=title.id;
 if(status){d.column=status.id;toggleRole(d,status,'group',true);toggleRole(d,status,'filter',true);toggleRole(d,status,'colorRole',true);d.presentation={...d.presentation,color:status.id};}
 const assignee=field(4,'CharacterFieldDefinition');if(assignee){toggleRole(d,assignee,'assignee',true);toggleRole(d,assignee,'filter',true);d.presentation={...d.presentation,assignee:assignee.id};}
 return !!(key||title||status||assignee);
}
/** Choosing a presentation field explicitly enables its corresponding role only. */
export function chooseNativePresentation(d:NativeDraft,metadata:NativeField[],key:'label'|'color'|'assignee'|'avatar',id:number|null):void{
 const role:MappingRole=({label:'labelRole',color:'colorRole',assignee:'assignee',avatar:'avatar'} as const)[key];
 if(id!==null){const f=metadata.find(x=>x.id===id);if(!f||!roleAllowed(f,role))throw Error('Unsupported presentation field');toggleRole(d,f,role,true);}
 d.presentation={...d.presentation,[key]:id};
}
/** Selecting a default grouping grants the matching read role, never a write role. */
export function chooseNativeGrouping(d:NativeDraft,metadata:NativeField[],which:'column'|'lane',id:number|null):void{
 if(which==='column'&&d.column!==id)delete d.defaultColumnsText;
 if(id!==null){const f=metadata.find(x=>x.id===id);if(!f||!f.scalar)throw Error('Unsupported grouping field');if(d[which==='column'?'lane':'column']===id||d.sectionField===id)throw Error('Section, column and swimlane must be different');toggleRole(d,f,which==='column'?'group':'lane',true);}
 d[which]=id;
}
export function extraFieldAllowed(d:NativeDraft,f:NativeField):boolean{
 return f.writable&&![1,2,3,5,6,379,d.key,d.column,d.lane,d.sectionField].includes(f.id)&&!d.fields.some(x=>(x.id===f.id&&(x.group||x.lane))||x.groupLabelField===f.id);
}
export function nativeExtraUpdate(d:NativeDraft,metadata:NativeField[]):AdditionalMoveField|undefined{
 if(d.extraField==null)return undefined;
 const f=metadata.find(x=>x.id===d.extraField);if(!f||!extraFieldAllowed(d,f))throw Error('Additional move field is missing, not writable or used for grouping');
 if(d.extraNull)return {field:f.id,value:null};
 const raw=d.extraValue??'';let value:string|number|boolean=raw;
 switch(f.type){
 case 'SelectionFieldDefinition':{const choice=f.values.find(v=>v.key===raw);if(!choice||typeof choice.value!=='number')throw Error('Select a valid additional field value');value=choice.value;break;}
 case 'IntegerFieldDefinition':case 'RealFieldDefinition':case 'DecimalFieldDefinition':{
 if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw.trim()))throw Error('Enter a numeric additional field value');value=Number(raw);if(!Number.isFinite(value)||(f.type==='IntegerFieldDefinition'&&!Number.isSafeInteger(value)))throw Error('Invalid numeric additional field value');break;}
 case 'BooleanFieldDefinition':if(raw!=='true'&&raw!=='false')throw Error('Select true or false');value=raw==='true';break;
 case 'CharacterFieldDefinition':break;
 default:throw Error('Unsupported additional field type');
 }
 return {field:f.id,value};
}
export function buildNativeArea(d:NativeDraft,metadata:NativeField[],existing:BoardArea|null):BoardArea{
 if(d.nativeArForm&&!metadata.some(f=>f.id===1&&f.scalar&&f.type==='CharacterFieldDefinition'))throw Error('AR form requires Character Request ID (field 1) in native metadata');
 if(!d.record||!d.key||!d.title)throw Error('Select record, card ID and title field');
 const find=(id:number|null)=>metadata.find(f=>f.id===id);
 for(const id of [d.key,d.title,...(d.column?[d.column]:[]),...(d.lane?[d.lane]:[])])if(!find(id)?.scalar)throw Error('Mapped field is unavailable: '+id);
 if(existing&&(existing.areaKey!==d.areaKey||existing.defaultBoard.dataset.recordDefinition!==d.record||existing.defaultBoard.dataset.adapter!=='HELIX_RECORD'))throw Error('Existing area identity and source cannot be changed here');
 const fields=clone(d.fields);for(const f of fields){const m=find(Number(f.id));if((f.group||f.lane)&&m&&m.type!=='SelectionFieldDefinition')delete f.values;}for(const f of [...fields]){if(f.groupLabelField===undefined)continue;const m=find(Number(f.groupLabelField));if(!m||!['CharacterFieldDefinition','SelectionFieldDefinition'].includes(m.type)||m.id===f.id||(!f.group&&!f.lane))throw Error('Grouping label must be a separate Character or Selection field');if(!fields.some(x=>x.id===m.id))fields.push({id:m.id,label:m.label,...(m.values.length?{values:clone(m.values)}:{})});}for(const id of linkFields(d.link,true)){const m=find(Number(id));if(!m?.scalar)throw Error('URL field unavailable or not scalar: '+id);if(!fields.some(f=>f.id===id))fields.push({id:m.id,label:m.label});}if(d.refreshValues){for(const f of fields){const m=find(Number(f.id));if(m?.type==='SelectionFieldDefinition'&&m.values.length)f.values=clone(m.values);}}const missing=fields.filter(f=>typeof f.id!=='number'||!find(f.id)?.scalar);if(missing.length)throw Error('Primary fields missing from metadata: '+missing.map(f=>f.label+' ('+f.id+')').join(', ')+'. Remap or remove obsolete mappings.');
 const ensure=(id:number,role:'group'|'lane')=>{let f=fields.find(x=>x.id===id);const m=find(id)!;if(!f){f={id,label:m.label,values:clone(m.values)};fields.push(f);}f[role]=true;return f;};
 const col=d.column?ensure(d.column,'group'):null;if(col?.lookup&&col.id!==d.assignmentDirectory?.groupField&&col.id!==d.assignmentDirectory?.userField){const l=col.lookup;l.allowRepeatedKeys=true;l.statusCatalogue=true;l.mode='all';delete l.usedOnly;delete l.keyType;}if(col&&find(d.column)?.type==='SelectionFieldDefinition'&&(!existing||d.refreshValues||!col.values?.length)&&find(d.column)!.values.length)col.values=clone(find(d.column)!.values);if(d.lane!==null&&d.lane===d.column)throw Error('Column and swimlane must be different');const lane=d.lane?ensure(d.lane,'lane'):null;if(lane&&find(Number(lane.id))?.type==='SelectionFieldDefinition'&&!lane.values?.length)lane.values=clone(find(Number(lane.id))!.values);
 for(const f of fields){const m=find(Number(f.id))!;if(f.nativeName&&f.nativeName!==m.label&&f.nativeName!==f.label){const aliases=[...new Set([...(f.labelAliases||[]),f.nativeName])];if(aliases.length>50||aliases.some(x=>x.length>200))throw Error('Too many historical field names: '+f.label);f.labelAliases=aliases;}f.nativeName=m.label;if(/^(Integer|Real|Decimal|Selection|Currency)FieldDefinition$/.test(m.type))f.numeric=true;else delete f.numeric;if(m.type==='BooleanFieldDefinition')f.boolean=true;else delete f.boolean;if(m.type==='IntegerFieldDefinition')f.integer=true;else delete f.integer;if(m.type==='CharacterFieldDefinition')f.character=true;else delete f.character;for(const r of roles)if(f[r]&&!roleAllowed(m,r)){
  // Preserve existing developer configuration on legacy fields; never grant a new unsupported role.
  if(!existing?.fields.find(x=>x.id===f.id)?.[r])throw Error('Unsupported '+r+' role: '+f.label);
 }if(f.write&&!f.group&&!f.lane)throw Error('Write requires a column or swimlane role: '+f.label);}
 if(!Number.isInteger(d.pageSize)||d.pageSize<1||d.pageSize>100||!Number.isInteger(d.maxRows)||d.maxRows<1||d.maxRows>MAX_BOARD_ROWS)throw Error('Invalid page or row limit');
 if(typeof d.qualification!=='string'||d.qualification.length>10000)throw Error('Invalid base qualification');
 const b=existing?clone(existing):simpleArea(d.areaKey,d.record,String(d.key),String(d.title),String(d.column??''),'','');
 const old=b.defaultBoard, oldAppearance=b.defaultAppearance;
 const appearance={label:oldAppearance?.label??null,color:oldAppearance?.color??null,assignee:oldAppearance?.assignee??null,avatar:oldAppearance?.avatar??null,...oldAppearance};
 for(const [k,r] of [['label','labelRole'],['color','colorRole'],['assignee','assignee'],['avatar','avatar']] as const){if(d.presentation&&Object.prototype.hasOwnProperty.call(d.presentation,k)){const id=d.presentation[k]??null;if(id!==null&&!fields.some(f=>f.id===id&&f[r]))throw Error('Presentation field not allowed: '+k);appearance[k]=id;}else if(!(existing?.defaultAppearance&&oldAppearance?.[k]===null)&&!fields.some(f=>f.id===appearance[k]&&f[r]))appearance[k]=fields.find(f=>f[r])?.id??null;}
 if(d.titleMaxLength!==undefined&&!validTitleLength(d.titleMaxLength))throw Error('Card title length must be 0 or 10–2000');
 if(d.titleMaxLength!==undefined)appearance.titleMaxLength=d.titleMaxLength;
 if(oldAppearance?.color!==appearance.color&&appearance.colors)appearance.colors=appearance.colors.filter(r=>r.field!==undefined);if(appearance.colors)appearance.colors=appearance.colors.filter(r=>r.field===undefined||fields.some(f=>f.id===r.field&&(f.card||f.id===appearance.color||f.id===appearance.label)));if(appearance.colors?.length===0)delete appearance.colors;
 b.fields=fields;b.defaultAppearance=appearance;b.allowLaneMove=d.allowLaneMove;b.name=d.areaName.trim()||d.areaKey;if(!existing)b.defaultBoard.name=b.name.slice(0,120);
 if(existing?.allowCreate!==undefined||d.allowCreate===false)b.allowCreate=d.allowCreate;if(existing?.allowEdit!==undefined||d.allowEdit===false)b.allowEdit=d.allowEdit;if(existing?.allowArchive!==undefined||d.allowArchive===true)b.allowArchive=d.allowArchive;
 if(d.myAssigneeField!==undefined)b.myAssigneeField=d.myAssigneeField;else delete b.myAssigneeField;
 if(d.assignmentDirectory){b.assignmentDirectory=clone(d.assignmentDirectory);configureAssignmentDirectory(b);b.restrictBoardEditors=d.restrictBoardEditors!==false;}else{delete b.assignmentDirectory;delete b.restrictBoardEditors;}
 if(d.retention)b.retention=clone(d.retention);else delete b.retention;
 if(d.sectionField!=null&&(d.sectionField===d.column||d.sectionField===d.lane))throw Error('Section, column and swimlane must be different');if(d.sectionField!==undefined)b.sectionField=d.sectionField;else delete b.sectionField;
 if(d.scopeField!==undefined){b.scopeField=d.scopeField;const scope=b.fields.find(f=>f.id===d.scopeField);if(scope?.lookup){scope.lookup.mode='all';scope.lookup.allowRepeatedKeys=true;delete scope.lookup.usedOnly;delete scope.lookup.keyType;delete scope.lookup.includeEmpty;}}else delete b.scopeField;
 for(const k of ['lockColumnGrouping','lockSectionGrouping','lockSwimlaneGrouping'] as const){if(d[k])b[k]=true;else delete b[k];}
 if(d.scopeField!==undefined&&d.singleScope)b.singleScope=true;else delete b.singleScope;
 if(d.requireBoardFilter)b.requireBoardFilter=true;else delete b.requireBoardFilter;
 if(d.link.trim())b.linkTemplate=d.link.trim();else delete b.linkTemplate;
 old.dataset={...old.dataset,...(d.nativeArForm?{recordIdField:1}:{}),recordDefinition:d.record,idFieldId:d.key,titleFieldId:d.title,pageSize:d.pageSize,maxRows:d.maxRows};if(d.qualification.trim())old.dataset.qualification=d.qualification;else delete old.dataset.qualification;
 old.grouping={column:d.column===null?null:{fieldId:d.column,...(col?.groupLabelField===undefined?{}:{labelFieldId:col.groupLabelField,labelFieldValues:clone(find(Number(col.groupLabelField))?.values||[])}),values:defaultColumnValues(d,col,existing)},swimlane:lane?{fieldId:lane.id,...(lane.groupLabelField===undefined?{}:{labelFieldId:lane.groupLabelField,labelFieldValues:clone(find(Number(lane.groupLabelField))?.values||[])}),values:clone(find(Number(lane.id))?.type==='SelectionFieldDefinition'?lane.values||[]:[])}:null};
 const oldBadges=existing?old.card.badges.filter(b=>fields.some(f=>f.id===b.fieldId&&f.card&&!f.avatar)):[];const extra=fields.filter(f=>f.card&&!f.avatar&&!existing?.fields.some(x=>x.id===f.id&&x.card)&&!oldBadges.some(b=>b.fieldId===f.id));old.card={...old.card,badges:[...oldBadges,...extra.map(f=>({fieldId:f.id,label:f.label}))].slice(0,8)};
 old.filters={searchFieldIds:[...new Set([d.key,d.title,...(existing?.defaultBoard.filters.searchFieldIds||[]).filter(x=>typeof x==='number'&&!!find(x))]) ]};
 old.readOnly=d.readOnly||!fields.some(f=>f.write&&(f.group||f.lane));old.move={enabled:!old.readOnly&&!!col?.write,type:!old.readOnly&&col?.write?'fieldUpdate':'none',fieldId:!old.readOnly&&col?.write?col.id:null};
 for(const f of fields)for(const u of f.lookup?.updates||[])if(!find(u.field)?.writable)throw Error('Related update target is not writable: '+u.field);
 const moveExtra=nativeExtraUpdate(d,metadata);if(moveExtra)old.additionalMoveField=moveExtra;else delete old.additionalMoveField;
 assertArea(b);return b;
}


export function defaultColumnValues(d:NativeDraft,f:AreaField|null,existing:BoardArea|null):KanbanValue[]{
 if(!f)return [];if(d.defaultColumnsText===undefined){const old=existing?.defaultBoard.grouping.column;if(old?.fieldId===f.id&&!d.refreshValues){if(f.values?.length)return clone(old.values.filter(v=>f.values!.some(x=>x.key===v.key)));return clone(old.values);}return clone(f.values||[]);}
 const entries=d.defaultColumnsText.split(/\r?\n/).filter(v=>v.trim()).map(line=>{const [raw,...label]=line.split('|');return explicitColumn(raw.trim(),label.join('|'),f);});if(entries.length>100||new Set(entries.map(v=>v.key)).size!==entries.length)throw Error('Duplicate or too many default columns');return entries;
}
