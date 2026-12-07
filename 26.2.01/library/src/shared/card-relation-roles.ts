import {fieldValue,keyOf} from './kanban-core';
import {relationIconPath, type CardRelationGroup,type CardRelationSource,type CardRelationType} from './related-values';
export type OwnRelationRole='parent'|'task'|'both';
export type OwnRelationRoleSetting='auto'|'none'|'parent'|'task'|'custom';
const normalize=(v:string)=>v.trim().toLocaleLowerCase('en');
const parents=new Set(['moderärende','moder','parent','parent case','parent issue']);
const tasks=new Set(['uppdrag','task','assignment','subtask','sub-task','subtasks','sub-tasks']);
/** Labels describe the related record, not the current card. Never infer from arbitrary icons/progress. */
function configuredMask(type:CardRelationType,direction:'outgoing'|'incoming'):number{
 const configured=direction==='outgoing'?type.outgoingRole:type.incomingRole;
 if(configured==='none'||configured==='custom')return 0;if(configured==='parent')return 1;if(configured==='task')return 2;
 const label=normalize(type[direction]||'');return tasks.has(label)?1:parents.has(label)?2:0;
}
export function ownRoleFieldMask(source:CardRelationSource|undefined,row:any):number{
 if(!source||source.roleField===undefined)return 0;const key=keyOf(fieldValue(row,source.roleField));if(!key)return 0;
 if(source.bothRoleValue&&key===source.bothRoleValue)return 3;
 const name=normalize(key);return (source.parentRoleValue!==undefined?key===source.parentRoleValue:parents.has(name))?1:(source.taskRoleValue!==undefined?key===source.taskRoleValue:tasks.has(name))?2:0;
}
const indexCache=new WeakMap<CardRelationSource,Map<string,number>>();
const maskCache=new WeakMap<CardRelationGroup[],{source:CardRelationSource;mask:number}>();
function relationsMask(source:CardRelationSource,groups:CardRelationGroup[]):number{
 if(!groups.length)return 0;const cached=maskCache.get(groups);if(cached?.source===source)return cached.mask;
 let index=indexCache.get(source);if(!index){index=new Map();for(const t of source.types){index.set(JSON.stringify([t.key,'outgoing']),configuredMask(t,'outgoing'));index.set(JSON.stringify([t.key,'incoming']),configuredMask(t,'incoming'));}indexCache.set(source,index);}
 let mask=0;for(const group of groups)if(group.items.length)mask|=index.get(JSON.stringify([group.typeKey,group.direction]))??0;
 maskCache.set(groups,{source,mask});return mask;
}
/** A configured own-role field is already subject to primary record permissions. Relation-derived roles only use resolved, visible links. */
export function primaryRoleOnly(source:CardRelationSource|undefined):boolean{return source?.roleField!==undefined&&source.inferRoleFromRelations!==true;}
export function ownRelationRole(source:CardRelationSource|undefined,row:any,groups:CardRelationGroup[]):OwnRelationRole|null{
 if(!source)return null;const mask=ownRoleFieldMask(source,row)|(primaryRoleOnly(source)?0:relationsMask(source,groups));return mask===3?'both':mask===1?'parent':mask===2?'task':null;
}

export interface CardRoleMarker {label:string;path:string}
export function ownRoleFieldRule(source:CardRelationSource|undefined,row:any){
 if(!source?.ownRoleRules?.length||source.roleField===undefined)return undefined;
 const key=keyOf(fieldValue(row,source.roleField));return key?source.ownRoleRules.find(r=>r.value===key):undefined;
}
const customIndex=new WeakMap<CardRelationSource,Map<string,CardRoleMarker>>();
const customCache=new WeakMap<CardRelationGroup[],{source:CardRelationSource;markers:CardRoleMarker[]}>();
/** Only visible resolved links may establish a custom relation role. Exact own-field rules override inference,
 * so two incoming links with the same type can still distinguish tasks and daughters. */
export function customRoleMarkers(source:CardRelationSource|undefined,row:any,groups:CardRelationGroup[],parentLabel:string,taskLabel:string):CardRoleMarker[]|null{
 if(!source)return null;
 const rule=ownRoleFieldRule(source,row);if(rule)return [{label:rule.label,path:relationIconPath(rule.icon??'link','outgoing')}];
 // A primary role field is authoritative by default, including blank and unmapped values.
 if(primaryRoleOnly(source))return null;
 let index=customIndex.get(source);if(!index){index=new Map();for(const t of source.types){for(const dir of ['outgoing','incoming'] as const){const role=dir==='outgoing'?t.outgoingRole:t.incomingRole,label=dir==='outgoing'?t.outgoingOwnLabel:t.incomingOwnLabel,icon=dir==='outgoing'?t.outgoingOwnIcon:t.incomingOwnIcon;if(role==='custom'&&label)index.set(JSON.stringify([t.key,dir]),{label,path:relationIconPath(icon??'link',dir)});}}customIndex.set(source,index);}
 if(!index.size||!groups.length)return null;
 let cached=customCache.get(groups);if(cached?.source!==source){const markers:CardRoleMarker[]=[];for(const g of groups){const m=g.items.length?index.get(JSON.stringify([g.typeKey,g.direction])):undefined;if(m&&!markers.some(x=>x.label===m.label))markers.push(m);}cached={source,markers};customCache.set(groups,cached);}
 if(!cached.markers.length)return null;
 const result=[...cached.markers];const mask=ownRoleFieldMask(source,row)|relationsMask(source,groups);
 const add=(label:string,path:string)=>{if(!result.some(x=>x.label===label))result.push({label,path});};
 if(mask&1)add(parentLabel,relationIconPath('layers','incoming'));if(mask&2)add(taskLabel,relationIconPath('check','outgoing'));return result;
}
