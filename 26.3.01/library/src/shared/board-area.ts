import {validInitialCards} from './card-window';
import {authoritativeStatus} from './related-values';
import {CardAction,assertCardActions} from './card-actions';
import {AvatarMapping,assertAvatarMapping} from './user-avatars';
import {ManualOrder,decodeOrder} from './manual-order';
import {AssignmentDirectory,assertRelated,membershipSource,ValueLookup,TransitionSource,SavedSearchSource,MembershipSource,CardRelationSource} from './related-values';
import {compileQualification} from './qualification';
import {sortableFields,SortPreference,FilterMode} from './board-projection';
import {CardAppearance,emptyAppearance,validColor,cardLink,linkFields,validTitleLength,PriorityMapping,priorityPaths,ExtraFieldDisplay} from './card-presentation';
import {ColumnAlias,WipLimit,assertLayout} from './board-layout';
import {KanbanConfiguration,KanbanValue,Field,assertConfig,assertAdditionalMoveField,keyOf,fieldValue,groupValues,fieldsFor} from './kanban-core';
export interface AreaField {lookup?:ValueLookup;transitions?:TransitionSource;membership?:MembershipSource;id:Field;label:string;nativeName?:string;labelAliases?:string[];group?:boolean;lane?:boolean;card?:boolean;filter?:boolean;write?:boolean;labelRole?:boolean;colorRole?:boolean;assignee?:boolean;avatar?:boolean;values?:KanbanValue[];groupLabelField?:Field;numeric?:boolean;boolean?:boolean;integer?:boolean;character?:boolean}
export interface BoardArea {restrictBoardEditors?:boolean;lockColumnGrouping?:boolean;lockSectionGrouping?:boolean;lockSwimlaneGrouping?:boolean;assignmentDirectory?:AssignmentDirectory;cardActions?:CardAction[];avatarLookup?:AvatarMapping|false;priority?:PriorityMapping;cardRelations?:CardRelationSource;scopeField?:Field;singleScope?:boolean;sectionField?:Field|null;myAssigneeField?:Field;retention?:{modifiedField:number;terminalField:Field;terminalKeys:string[];minimumStatus?:number;defaultDays:number};savedSearch?:SavedSearchSource;areaKey:string;name:string;defaultBoard:KanbanConfiguration;fields:AreaField[];legacyKeys?:string[];defaultAppearance?:CardAppearance;linkTemplate?:string;allowLaneMove?:boolean;allowCreate?:boolean;allowEdit?:boolean;allowArchive?:boolean;requireBoardFilter?:boolean}
export function validRetentionDays(v:unknown){return typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=3650;}
export interface BoardFilter {field:Field;value:string;label?:string;qualification?:string;savedSearchId?:string}
export interface BoardPreferences {initialCards?:number;editorGroupKeys?:string[];groupKeys?:string[];cardFieldDisplay?:ExtraFieldDisplay[];description?:string;manualOrder?:ManualOrder;terminalDays?:number;savedSearchId?:string;schemaVersion:2;areaKey:string;boardKey:string;name:string;column:Field|null;lane:Field|null;section?:Field|null;columns:KanbanValue[];cards:Field[];filters:BoardFilter[];quickFilters:BoardFilter[];density:'compact'|'comfortable';hideEmptyLanes:boolean;move:boolean;appearance?:CardAppearance;aliases?:ColumnAlias[];wip?:WipLimit[];moveLane?:boolean;sort?:SortPreference;filterMode?:FilterMode;columnVisibility?:{column:string;mode:'session'|'hidden'}[]}
/** Enforced when saving board settings; old boards remain readable until explicitly edited. */
export function singleScopeValid(a:BoardArea,p:BoardPreferences):boolean{
 return !a.singleScope||a.scopeField===undefined||p.filters.filter(f=>f.field===a.scopeField&&f.qualification===undefined&&f.savedSearchId===undefined).length===1;
}
export function validEditorGroups(keys:unknown):keys is string[]{return Array.isArray(keys)&&keys.length>0&&keys.length<=100&&keys.every(k=>typeof k==='string'&&!!k&&k.length<=200&&!/["\\\x00-\x1f\x7f]/.test(k))&&new Set(keys).size===keys.length;}
export function boardEditorAllowed(a:BoardArea,p:BoardPreferences|undefined,mine:readonly string[],nativeAdministrator=false):boolean{if(nativeAdministrator||!a.restrictBoardEditors)return true;if(!validEditorGroups(p?.editorGroupKeys))return false;const groups=new Set(mine);return p!.editorGroupKeys!.some(k=>groups.has(k));}
const copy=<T>(v:T):T=>JSON.parse(JSON.stringify(v));
export function areaField(a:BoardArea,id:Field|null){return a.fields.find(f=>f.id===id);}
export function assertArea(a:any):asserts a is BoardArea{
 if(!a||typeof a.areaKey!=='string'||!/^[-A-Za-z0-9_.:]{1,80}$/.test(a.areaKey)||typeof a.name!=='string'||!a.name.trim()||!Array.isArray(a.fields)||a.fields.length>40)throw Error('Invalid board area');
 assertConfig(a.defaultBoard);const native=a.defaultBoard.dataset.adapter==='HELIX_RECORD';
 if(a.fields.some((f:any)=>!f||typeof f.label!=='string'||!f.label.trim()||(f.nativeName!==undefined&&(typeof f.nativeName!=='string'||!f.nativeName.trim()))||(f.labelAliases!==undefined&&(!Array.isArray(f.labelAliases)||f.labelAliases.length>50||f.labelAliases.some((x:any)=>typeof x!=='string'||!x.trim()||x.length>200)))||(native?(!Number.isSafeInteger(f.id)||f.id<=0):(typeof f.id!=='string'||!f.id.trim()||f.id.split('.').some((x:string)=>['__proto__','constructor','prototype'].includes(x))))||['group','lane','card','filter','write','labelRole','colorRole','assignee','avatar'].some(k=>f[k]!==undefined&&typeof f[k]!=='boolean'))||new Set(a.fields.map((f:any)=>f.id)).size!==a.fields.length)throw Error('Invalid area fields');
 assertAdditionalMoveField(a.defaultBoard,a.fields.flatMap((f:AreaField)=>[...(f.group||f.lane?[f.id]:[]),...(f.groupLabelField===undefined?[]:[f.groupLabelField])]));
 if(a.legacyKeys!==undefined&&(!Array.isArray(a.legacyKeys)||a.legacyKeys.some((x:any)=>typeof x!=='string')))throw Error('Invalid legacy keys');
 for(const f of a.fields){if(['numeric','integer','boolean','character'].some(k=>(f as any)[k]!==undefined&&typeof (f as any)[k]!=='boolean'))throw Error('Invalid field type flag');if(f.character&&(f.numeric||f.integer||f.boolean))throw Error('Conflicting character and numeric/boolean field types: '+f.label);if(f.groupLabelField!==undefined&&(!native||(!f.group&&!f.lane)||f.groupLabelField===f.id||!areaField(a,f.groupLabelField)))throw Error('Invalid grouping label field');if(f.values!==undefined){const v=f.values;if(!Array.isArray(v)||v.length>100||v.some((x:KanbanValue)=>!x||typeof x.key!=='string'||typeof x.label!=='string'||(x.value!==undefined&&(x.value!==null&&!['string','number','boolean'].includes(typeof x.value)||keyOf(x.value)!==x.key)))||new Set(v.map(x=>x.key)).size!==v.length)throw Error('Invalid area values');}}
 if(a.sectionField!=null&&(!sectionAllowed(a,a.sectionField)||a.sectionField===a.defaultBoard.grouping.column?.fieldId))throw Error('Section grouping field must be an allowed filter or swimlane field');
 if(a.restrictBoardEditors!==undefined&&(typeof a.restrictBoardEditors!=='boolean'||a.restrictBoardEditors&&!a.assignmentDirectory))throw Error('Board editing groups require an assignment directory');
 if(a.singleScope!==undefined&&typeof a.singleScope!=='boolean')throw Error('Invalid single scope setting');
 if(a.singleScope&&a.scopeField===undefined)throw Error('Single case type requires a scope field');
 if(a.scopeField!==undefined){const f=areaField(a,a.scopeField);if(!f?.filter||(!f.lookup&&!f.values?.length))throw Error('Board scope field must have a configured value source and filter role');}
 if(a.myAssigneeField!==undefined&&(!native||!areaField(a,a.myAssigneeField)?.filter||!areaField(a,a.myAssigneeField)?.assignee))throw Error('Invalid personal assignee mapping');
 if(a.retention){const x=a.retention;if(!native||!Number.isSafeInteger(x.modifiedField)||x.modifiedField<=0||!areaField(a,x.terminalField)?.group||!Array.isArray(x.terminalKeys)||(!x.terminalKeys.length&&x.minimumStatus===undefined)||x.terminalKeys.length>100||(x.minimumStatus!==undefined&&(!Number.isSafeInteger(x.minimumStatus)||!areaField(a,x.terminalField)?.numeric))||x.terminalKeys.some((k:unknown)=>typeof k!=='string'||!k||k.length>200)||!validRetentionDays(x.defaultDays))throw Error('Invalid terminal retention mapping');}
 if(a.avatarLookup!==undefined&&a.avatarLookup!==false)assertAvatarMapping(a,a.avatarLookup);
 assertRelated(a);
 if(a.cardActions!==undefined)assertCardActions(a,a.cardActions);
 if(a.requireBoardFilter&& !native)throw Error('Required board filters need a native Helix data source');
 if(a.priority!==undefined){const p=a.priority;if(!p||!areaField(a,p.field)||areaField(a,p.field)?.avatar||!['value','label'].includes(p.matchAgainst)||!Array.isArray(p.rules)||!p.rules.length||p.rules.length>100||p.rules.some((r:any)=>!r||typeof r.value!=='string'||!r.value||r.value.length>200||!['exact','prefix'].includes(r.match)||!Object.prototype.hasOwnProperty.call(priorityPaths,r.icon)||!validColor(r.color))||new Set(p.rules.map((r:any)=>JSON.stringify([r.match,r.value]))).size!==p.rules.length)throw Error('Invalid priority mapping');}
 if(a.defaultAppearance!==undefined)assertAppearance(a,a.defaultAppearance);
 if(a.linkTemplate!==undefined){
  if(typeof a.linkTemplate!=='string')throw Error('Invalid card link template');
  const refs=linkFields(a.linkTemplate,native),allowed=new Set([...fieldsFor(a.defaultBoard),...a.fields.map((f:AreaField)=>f.id)]);
  if(refs.some(f=>!allowed.has(f)))throw Error('URL field must be mapped in the board area');
  if(!cardLink(a.linkTemplate,'test','test','https://example.invalid/helix/index.html',()=> 'test'))throw Error('Invalid card link template');
 }
 if(['allowLaneMove','allowCreate','allowEdit','allowArchive','requireBoardFilter','lockColumnGrouping','lockSectionGrouping','lockSwimlaneGrouping'].some(k=>(a as any)[k]!==undefined&&typeof (a as any)[k]!=='boolean'))throw Error('Invalid area capabilities');
 if(a.defaultBoard.grouping.column&&!areaField(a,a.defaultBoard.grouping.column.fieldId)?.group)throw Error('Default column must be allowed');
 const lane=a.defaultBoard.grouping.swimlane;if(lane&&(lane.fieldId===a.defaultBoard.grouping.column?.fieldId||!areaField(a,lane.fieldId)?.lane))throw Error('Default swimlane must be allowed and distinct');
}
export function assertAppearance(a:BoardArea,p:any):asserts p is CardAppearance{
 if(!p||typeof p!=='object')throw Error('Invalid card appearance');
 for(const [key,role] of [['label','labelRole'],['color','colorRole'],['assignee','assignee'],['avatar','avatar']] as const){if(p[key]!==null&&!areaField(a,p[key])?.[role])throw Error('Card presentation field not allowed: '+key);}
 if(p.titleMaxLength!==undefined&&!validTitleLength(p.titleMaxLength))throw Error('Invalid card title length (0 or 10–2000)');
 if(['showEdge','coloredLabels','showPriority'].some(k=>p[k]!==undefined&&typeof p[k]!=='boolean'))throw Error('Invalid card visual setting');
 if(p.showLink!==undefined&&typeof p.showLink!=='boolean')throw Error('Invalid card link setting');
 if(p.colors!==undefined&&(!Array.isArray(p.colors)||p.colors.length>100||p.colors.some((x:any)=>!x||typeof x.value!=='string'||x.value.length>200||!validColor(x.color)||(x.match!==undefined&&!['exact','prefix'].includes(x.match))||(x.match==='prefix'&&!x.value)||(x.field!==undefined&&(!areaField(a,x.field)||(x.field!==p.color&&x.field!==p.label&&!areaField(a,x.field)?.card))))||new Set(p.colors.map((x:any)=>JSON.stringify([x.field??p.color,x.match??'exact',x.value]))).size!==p.colors.length))throw Error('Invalid card colors');
}
export function resolvedAppearance(a:BoardArea,p?:BoardPreferences):CardAppearance{return copy(p?.appearance??a.defaultAppearance??emptyAppearance());}
export function sectionAllowed(a:BoardArea,field:Field):boolean{const f=areaField(a,field);return !!f&&!f.avatar&&!!(f.filter||f.lane);}
/** Legacy scope-as-lane boards become sections, preserving filters, columns and stored card order. */
export function migrateSection(a:BoardArea,p:BoardPreferences):boolean{
 if(p.section!==undefined)return false;
 const field=a.sectionField!==undefined?a.sectionField:(p.lane===a.scopeField?a.scopeField:null);
 if(field==null||field===p.column||!sectionAllowed(a,field))return false;
 p.section=field;if(p.lane===field){p.lane=null;p.moveLane=false;}return true;
}
export function canMoveLane(a:BoardArea,p:BoardPreferences):boolean{return !!a.allowLaneMove&&p.lane!==null&&p.lane!==p.section&&canWrite(a,p.lane);}
export function canWrite(a:BoardArea,id:Field|null):boolean{const b=a.defaultBoard;return !b.readOnly&&!!areaField(a,id)?.write;}
export function fromLegacy(a:BoardArea,b:KanbanConfiguration):BoardPreferences{
 assertConfig(b);const col=areaField(a,b.grouping.column?.fieldId??null);if(b.grouping.column&&!col?.group)throw Error('Column not allowed in area');
 const lane=b.grouping.swimlane?.fieldId??null;
 return {schemaVersion:2,areaKey:a.areaKey,boardKey:b.boardKey,name:b.name,column:col?.id??null,lane:lane!==col?.id&&lane!==a.sectionField&&areaField(a,lane)?.lane?lane:null,...(a.sectionField!==undefined&&a.sectionField!==col?.id?{section:a.sectionField}:{}),columns:copy(b.grouping.column?.values??[]),cards:[...new Set(b.card.badges.filter(x=>areaField(a,x.fieldId)?.card&&!areaField(a,x.fieldId)?.avatar).map(x=>x.fieldId))].slice(0,8),filters:[],quickFilters:[],density:b.layout?.density||'comfortable',hideEmptyLanes:a.scopeField===undefined,...(a.scopeField!==undefined?{filterMode:'anyPerField' as const}:{}),move:b.move.enabled&&canWrite(a,col?.id??null)};
}
export function assertPreferences(a:BoardArea,p:any):asserts p is BoardPreferences{
 if(!p||p.schemaVersion!==2||p.areaKey!==a.areaKey||typeof p.boardKey!=='string'||!/^[-A-Za-z0-9_.:]{1,120}$/.test(p.boardKey)||typeof p.name!=='string'||!p.name.trim()||p.name.length>120)throw Error('Invalid board identity');
 if(p.description!==undefined&&(typeof p.description!=='string'||p.description.length>1000))throw Error('Invalid board description');
 if(p.terminalDays!==undefined&&(!a.retention||!validRetentionDays(p.terminalDays)))throw Error('Invalid completed-card retention days');
 if(p.savedSearchId!==undefined&&(typeof p.savedSearchId!=='string'||!p.savedSearchId||p.savedSearchId.length>200))throw Error('Invalid saved search selection');
 if(p.section!=null&&(!sectionAllowed(a,p.section)||p.section===p.column||p.section===p.lane))throw Error('Section grouping not allowed or overlaps another axis');
 if(a.lockColumnGrouping||a.lockSectionGrouping||a.lockSwimlaneGrouping){const defaults=fromLegacy(a,a.defaultBoard);migrateSection(a,defaults);if(a.lockColumnGrouping&&p.column!==defaults.column||a.lockSectionGrouping&&(p.section??null)!==(defaults.section??null)||a.lockSwimlaneGrouping&&p.lane!==defaults.lane)throw Error('Grouping is locked by View Designer');}
 const f=areaField(a,p.column);if((p.column!==null&&!f?.group)||(p.lane!==null&&(!areaField(a,p.lane)?.lane||p.lane===p.column)))throw Error('Grouping not allowed in area');
 if(!Array.isArray(p.columns)||p.columns.length>100||p.columns.some((x:any)=>!x||typeof x.key!=='string'||typeof x.label!=='string'||!x.label.trim()||x.label.length>120||(x.value!==undefined&&(x.value!==null&&!['number','boolean','string'].includes(typeof x.value)||keyOf(x.value)!==x.key)))||new Set(p.columns.map((x:any)=>x.key)).size!==p.columns.length)throw Error('Invalid columns');
 if(f?.values?.length&&p.columns.some((x:KanbanValue)=>!f.values!.some(v=>v.key===x.key)))throw Error('Column value not allowed in area');
 if(f&&!f.values?.length&&(f.numeric||f.boolean))for(const v of p.columns){if(explicitColumn(v.key,v.label,f).key!==v.key)throw Error('Column value has the wrong native type');}
 if(p.column===null&&(p.columns.length||p.move||p.aliases?.length||p.wip?.length))throw Error('Ungrouped board cannot have column mappings or moves');
 if(!Array.isArray(p.cards)||p.cards.length>8||new Set(p.cards).size!==p.cards.length||p.cards.some((x:Field)=>!areaField(a,x)?.card))throw Error('Card fields not allowed');
 if(p.cardFieldDisplay!==undefined&&(!Array.isArray(p.cardFieldDisplay)||p.cardFieldDisplay.length>8||new Set(p.cardFieldDisplay.map((x:any)=>x?.field)).size!==p.cardFieldDisplay.length||p.cardFieldDisplay.some((x:any)=>!x||!p.cards.includes(x.field)||!areaField(a,x.field)?.card||areaField(a,x.field)?.avatar||!['badge','text','field','tags'].includes(x.mode)||x.label!==undefined&&(typeof x.label!=='string'||x.label.length>80||!x.label.trim()))))throw Error('Invalid additional card field presentation');
 if(p.editorGroupKeys!==undefined&&(!a.assignmentDirectory||!validEditorGroups(p.editorGroupKeys)))throw Error('Invalid board editing groups');
 if(p.groupKeys!==undefined&&(!a.assignmentDirectory||!Array.isArray(p.groupKeys)||p.groupKeys.length>500||p.groupKeys.some((k:unknown)=>typeof k!=='string'||!k||k.length>200||/["\\\x00-\x1f\x7f]/.test(k))||new Set(p.groupKeys).size!==p.groupKeys.length))throw Error('Invalid assignment group filter');
 for(const list of [p.filters,p.quickFilters]){if(!Array.isArray(list)||list.length>12)throw Error('Filter not allowed');for(const x of list){if(!x||(x.label!==undefined&&(typeof x.label!=='string'||!x.label.trim()||x.label.length>80)))throw Error('Invalid filter label');if(x.savedSearchId!==undefined){if(list!==p.quickFilters||!a.savedSearch||x.qualification!==undefined||x.field!==0||x.value!==''||typeof x.savedSearchId!=='string'||!x.savedSearchId||x.savedSearchId.length>200)throw Error('Invalid saved search filter');}else if(x.qualification!==undefined){if(x.field!==0||x.value!==''||!x.label)throw Error('Invalid qualification filter');compileQualification(a,x.qualification);}else if(!areaField(a,x.field)?.filter||typeof x.value!=='string'||x.value.length>200)throw Error('Filter not allowed');}}
 for(const list of [p.filters,p.quickFilters]){const seen=new Set<string>();for(const f of list){const key=JSON.stringify(f.savedSearchId!==undefined?['saved',f.savedSearchId]:f.qualification!==undefined?['qual',f.qualification]:[f.field,f.value]);if(seen.has(key))throw Error('Duplicate filter');seen.add(key);}}
 if(p.filterMode==='all'||p.filterMode===undefined){const fixed=new Map<Field,string>();for(const f of p.filters as BoardFilter[]){if(f.qualification!==undefined||f.field===a.scopeField)continue;if(fixed.has(f.field)&&fixed.get(f.field)!==f.value)throw Error('Conflicting base filters: use OR within the same field');fixed.set(f.field,f.value);}}
 if(p.manualOrder!==undefined&&(p.column===null||JSON.stringify(decodeOrder(p.manualOrder))!==JSON.stringify(p.manualOrder)))throw Error('Invalid board card order');
 if(p.initialCards!==undefined&&!validInitialCards(p.initialCards))throw Error('Initial card count must be between 1 and 5000');
 if(p.sort!==undefined&&(!p.sort||!sortableFields(a).includes(p.sort.field)||!['asc','desc'].includes(p.sort.direction)))throw Error('Sort field not allowed');
 if(p.filterMode!==undefined&&!['all','anyPerField'].includes(p.filterMode))throw Error('Invalid filter combination');
 if(p.appearance!==undefined)assertAppearance(a,p.appearance);
 const membership=f&&membershipSource(f);
 if(a.scopeField!==undefined&&membership?.primaryContextField===a.scopeField&&(p.section!=null?p.section!==a.scopeField:p.lane!==a.scopeField)&&new Set(p.filters.filter((x:BoardFilter)=>x.field===a.scopeField&&x.qualification===undefined).map((x:BoardFilter)=>x.value)).size!==1)throw Error('Use the scope field as section (or legacy swimlane), choose a single scope, or use a common column field');
 if(membership&&(membership.primaryContextField===p.lane||membership.primaryContextField===p.section)&&p.aliases?.length&&!authoritativeStatus(f))throw Error('Column aliases are not supported for lane-specific columns');
 assertLayout(p.columns,p.aliases,p.wip,authoritativeStatus(f));
 if(p.columnVisibility!==undefined&&(!Array.isArray(p.columnVisibility)||p.columnVisibility.length>100||p.columnVisibility.some((v:any)=>!v||!['session','hidden'].includes(v.mode)||(typeof v.column!=='string'||v.column.length>200||(!f?.lookup||f.lookup.mode!=='all')&&!p.columns.some((c:KanbanValue)=>c.key===v.column))||p.aliases?.some((x:ColumnAlias)=>x.source===v.column))||new Set(p.columnVisibility.map((v:any)=>v.column)).size!==p.columnVisibility.length))throw Error('Invalid column visibility');
 if(!authoritativeStatus(f)&&p.columns.length&&p.columns.filter((c:KanbanValue)=>!p.aliases?.some((v:ColumnAlias)=>v.source===c.key)).every((c:KanbanValue)=>p.columnVisibility?.some((v:any)=>v.column===c.key&&v.mode==='hidden')))throw Error('At least one column must remain visible');
 if(p.moveLane!==undefined&&(typeof p.moveLane!=='boolean'||(p.moveLane&&!canMoveLane(a,p))))throw Error('Lane move not allowed');
 if(!['compact','comfortable'].includes(p.density)||typeof p.hideEmptyLanes!=='boolean'||typeof p.move!=='boolean'||(p.move&&!canWrite(a,p.column)))throw Error('Invalid layout or move permission');
}
export function effectiveBoard(a:BoardArea,p:BoardPreferences):KanbanConfiguration{
 assertPreferences(a,p);const b=copy(a.defaultBoard);delete b.dataset.relatedRead;delete b.relatedFieldTypes;delete b.transitionFields;delete b.transitionRules;delete b.membershipRules;delete b.destinationUpdates;delete b.relatedLabels;const f=areaField(a,p.column);const l=areaField(a,p.lane);const section=areaField(a,p.section??null);const appearance=resolvedAppearance(a,p);
 const values=p.columns.map(x=>{const configured=f?.values?.find(v=>v.key===x.key);return {...x,value:configured?.value!==undefined?configured.value:f&&!f.values?.length&&(f.numeric||f.boolean)?explicitColumn(x.key,x.label,f).value:x.value!==undefined?x.value:f?explicitColumn(x.key,x.label,f).value:x.key};});
 const c:KanbanConfiguration={...b,boardKey:p.boardKey,name:p.name,grouping:{...(section?{section:{fieldId:section.id,values:copy(section.values||[]),...(section.groupLabelField===undefined?{}:{labelFieldId:section.groupLabelField,labelFieldValues:copy(areaField(a,section.groupLabelField)?.values||[])})}}:{}),column:p.column===null?null:{fieldId:p.column,values,...(f?.groupLabelField===undefined?{}:{labelFieldId:f.groupLabelField,labelFieldValues:copy(areaField(a,f.groupLabelField)?.values||[])})},swimlane:l?{fieldId:l.id,values:copy(l.values||[]),...(l.groupLabelField===undefined?{}:{labelFieldId:l.groupLabelField,labelFieldValues:copy(areaField(a,l.groupLabelField)?.values||[])})}:null},card:{badges:p.cards.filter(id=>!areaField(a,id)?.avatar).map(id=>({fieldId:id,label:areaField(a,id)!.label}))},layout:{...b.layout,density:p.density},laneMoveEnabled:!!p.moveLane&&canMoveLane(a,p),move:{enabled:p.move&&canWrite(a,p.column),type:p.move?'fieldUpdate':'none',fieldId:p.move?p.column:null},filters:{searchFieldIds:b.filters.searchFieldIds},additionalFields:[...new Set([...a.fields.filter(f=>!f.avatar||appearance.avatar===f.id||f.group||f.lane||f.filter||f.colorRole||f.labelRole||f.assignee).map(f=>f.id),...(a.retention?[a.retention.modifiedField,a.retention.terminalField]:[]),...(a.cardRelations?[a.cardRelations.primaryKey,...(a.cardRelations.roleField===undefined?[]:[a.cardRelations.roleField])]:[]),...linkFields(a.linkTemplate,b.dataset.adapter==='HELIX_RECORD')])]};assertConfig(c);return c;
}
export function matchesFilters(row:any,filters:BoardFilter[]):boolean{return filters.every(f=>keyOf(fieldValue(row,f.field))===f.value);}
export function columnChoices(a:BoardArea,id:Field,rows:any[]):KanbanValue[]{const f=areaField(a,id);if(!f?.group)return [];return f.values?.length?copy(f.values):groupValues(rows.filter(r=>fieldValue(r,id)!==undefined),{fieldId:id,values:[]});}
export function simpleArea(key:string,record:string,id:string,title:string,column:string,map:string,values:string):BoardArea{
 const num=(v:string)=>{const n=Number(v.trim());if(!Number.isSafeInteger(n)||n<=0)throw Error('Field ID must be a positive number: '+v);return n;};
 const col=column.trim()?num(column):null;const fields:AreaField[]=map.split(/\r?\n|;/).filter(s=>s.trim()).map(s=>{const [id,label,flags='card,filter,lane,group']=s.split('|').map(x=>x.trim());const roles=flags.split(',').map(x=>x.trim());if(!label||roles.some(r=>!['group','lane','card','filter','write','label','color','assignee','avatar'].includes(r)))throw Error('Invalid field mapping: '+s);return {id:num(id),label,group:roles.includes('group'),lane:roles.includes('lane'),card:roles.includes('card'),filter:roles.includes('filter'),write:roles.includes('write'),labelRole:roles.includes('label'),colorRole:roles.includes('color'),assignee:roles.includes('assignee'),avatar:roles.includes('avatar')};});
 let cf=fields.find(f=>f.id===col);if(col!==null){if(!cf){cf={id:col,label:'Status',group:true,filter:true};fields.unshift(cf);}cf.group=true;}
 const cv=values.split(';').filter(s=>s.trim()).map(s=>{const [k,l,t]=s.split('|').map(v=>v.trim());let value:string|number|boolean|null=k;if(t==='number'){value=Number(k);if(!k||!Number.isFinite(value))throw Error('Invalid numeric column value');}else if(t==='boolean'){if(!['true','false'].includes(k))throw Error('Invalid boolean column value');value=k==='true';}else if(t==='null'){value=null;}else if(t&&t!=='string')throw Error('Unknown column value type');return {key:keyOf(value),label:l||k||'—',value};});if(cv.length){if(!cf)throw Error('Column values require a column field');cf.values=cv;}
 const b:KanbanConfiguration={schemaVersion:1,boardKey:'default',name:key,dataset:{adapter:'HELIX_RECORD',recordDefinition:record,idFieldId:num(id),titleFieldId:num(title),pageSize:100,maxRows:5000},grouping:{column:col===null?null:{fieldId:col,values:cv},swimlane:null},card:{badges:fields.filter(f=>f.card).slice(0,8).map(f=>({fieldId:f.id,label:f.label}))},move:{enabled:!!cf?.write,type:cf?.write?'fieldUpdate':'none',fieldId:cf?.write?col:null},filters:{searchFieldIds:[num(id),num(title)]},readOnly:!fields.some(f=>(f.group||f.lane)&&f.write)};
 // Area capability is represented by the default move; keep the default read-only if no default write mapping.
 if(!cf?.write){b.move={enabled:false,type:'none',fieldId:null};}
 const a:BoardArea={areaKey:key,name:key,defaultBoard:b,fields,defaultAppearance:{label:fields.find(f=>f.labelRole)?.id??null,color:fields.find(f=>f.colorRole)?.id??null,assignee:fields.find(f=>f.assignee)?.id??null,avatar:fields.find(f=>f.avatar)?.id??null}};assertArea(a);return a;
}

/** Read-time adaptation to a changed trusted area. Never drop filters or change grouping fields.
 * No records are written automatically. Only explicit board save persists these adjustments.
 */
export function reconcilePreferences(a:BoardArea,input:BoardPreferences):{pref:BoardPreferences;adjusted:boolean}{
 const p=copy(input);let adjusted=false;
 if(!p||p.schemaVersion!==2||p.areaKey!==a.areaKey)throw Error('Invalid board identity');
 // Retire the obsolete layout preference without changing persisted records on read.
 if(Object.prototype.hasOwnProperty.call(p,'viewLayout')){delete (p as BoardPreferences & {viewLayout?:unknown}).viewLayout;adjusted=true;}
 if(p.terminalDays!==undefined){delete p.terminalDays;adjusted=true;}
 if(Array.isArray(p.columnVisibility)&&p.columnVisibility.some(v=>v?.mode==='session')){p.columnVisibility=p.columnVisibility.filter(v=>v?.mode!=='session');adjusted=true;}
 if(migrateSection(a,p))adjusted=true;
 if(a.lockColumnGrouping||a.lockSectionGrouping||a.lockSwimlaneGrouping){const defaults=fromLegacy(a,a.defaultBoard);migrateSection(a,defaults);if(a.lockColumnGrouping&&p.column!==defaults.column){p.column=defaults.column;p.columns=copy(defaults.columns);p.move=defaults.move;delete p.aliases;delete p.wip;delete p.columnVisibility;delete p.manualOrder;adjusted=true;}if(a.lockSectionGrouping&&(p.section??null)!==(defaults.section??null)){p.section=defaults.section??null;delete p.manualOrder;adjusted=true;}if(a.lockSwimlaneGrouping&&p.lane!==defaults.lane){p.lane=defaults.lane;p.moveLane=false;delete p.manualOrder;adjusted=true;}if(p.lane!==null&&(p.lane===p.column||p.lane===p.section)&&!a.lockSwimlaneGrouping){p.lane=null;p.moveLane=false;delete p.manualOrder;adjusted=true;}if(p.section!=null&&(p.section===p.column||p.section===p.lane)&&!a.lockSectionGrouping){p.section=null;delete p.manualOrder;adjusted=true;}if(p.column!==null&&(p.column===p.section||p.column===p.lane)&&!a.lockColumnGrouping){p.column=null;p.columns=[];p.move=false;delete p.aliases;delete p.wip;delete p.columnVisibility;delete p.manualOrder;adjusted=true;}}

 // Revoked write permissions must take effect immediately without making the whole board invisible.
 if(p.move===true&&!canWrite(a,p.column)){p.move=false;adjusted=true;}
 if(p.moveLane===true&&!canMoveLane(a,p)){p.moveLane=false;adjusted=true;}
 const f=areaField(a,p.column);
 // The underlying group is unchanged. Reconcile an updated developer-owned value list;
 // do not touch filters, which could otherwise widen the scope of the board.
 if(f?.group&&!authoritativeStatus(f)&&f.values?.length&&Array.isArray(p.columns)){
  if(p.columns.some(c=>!c||typeof c.key!=='string'||typeof c.label!=='string')||new Set(p.columns.map(c=>c.key)).size!==p.columns.length)throw Error('Invalid stored columns');
  const allowed=new Set(f.values.map(v=>v.key));
  if(p.columns.some(v=>!allowed.has(v.key))){
   p.columns=p.columns.filter(v=>allowed.has(v.key));
   if(Array.isArray(p.aliases))p.aliases=p.aliases.filter(v=>v&&allowed.has(v.source)&&allowed.has(v.target));
   if(Array.isArray(p.wip))p.wip=p.wip.filter(v=>v&&allowed.has(v.column));if(Array.isArray(p.columnVisibility))p.columnVisibility=p.columnVisibility.filter(v=>v&&allowed.has(v.column));adjusted=true;
  }
 }
 assertPreferences(a,p);return {pref:p,adjusted};
}

/** Explicit board column: preserve native value type and never infer from a currently visible row. */
export function explicitColumn(raw:string,label:string,f:AreaField):KanbanValue{
 const configured=f.values?.find(v=>v.key===raw);if(f.values?.length){if(!configured)throw Error('Select an allowed column value');return {...configured,label:label.trim()||configured.label};}
 let value:string|number|boolean|null=raw;
 if(raw==='')value=null;
 else if(f.numeric){if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw.trim()))throw Error('Enter a numeric column value');value=Number(raw);if(!Number.isFinite(value)||(f.integer&&!Number.isSafeInteger(value)))throw Error('Invalid numeric column value');}
 else if(f.boolean){if(!['true','false'].includes(raw))throw Error('Enter true or false');value=raw==='true';}
 const key=keyOf(value);const name=label.trim()||key||'—';if(key.length>200||name.length>120)throw Error('Column value or name too long');return {key,label:name,value};
}
