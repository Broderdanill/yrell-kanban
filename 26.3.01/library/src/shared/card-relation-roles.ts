import {fieldValue,keyOf} from './kanban-core';
import type {CardRelationGroup,CardRelationSource,CardRelationType} from './related-values';
export type OwnRelationRole='parent'|'task'|'both';
export type OwnRelationRoleSetting='auto'|'none'|'parent'|'task';
const normalize=(v:string)=>v.trim().toLocaleLowerCase('en');
const parents=new Set(['moderärende','moder','parent','parent case','parent issue']);
const tasks=new Set(['uppdrag','task','assignment','subtask','sub-task','subtasks','sub-tasks']);
/** Labels describe the related record, not the current card. Never infer from arbitrary icons/progress. */
function configuredMask(type:CardRelationType,direction:'outgoing'|'incoming'):number{
 const configured=direction==='outgoing'?type.outgoingRole:type.incomingRole;
 if(configured==='none')return 0;if(configured==='parent')return 1;if(configured==='task')return 2;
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
export function ownRelationRole(source:CardRelationSource|undefined,row:any,groups:CardRelationGroup[]):OwnRelationRole|null{
 if(!source)return null;const mask=ownRoleFieldMask(source,row)|relationsMask(source,groups);return mask===3?'both':mask===1?'parent':mask===2?'task':null;
}
