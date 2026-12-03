import {KanbanConfiguration,fieldValue,keyOf} from './kanban-core';
export type ManualOrder=[string,string[]][];
export function sectionLaneKey(section:string,lane:string):string{return JSON.stringify([section,lane]);}
export function splitSectionLane(key:string):[string,string]{try{const p=JSON.parse(key);if(Array.isArray(p)&&p.length===2&&p.every(x=>typeof x==='string'))return p as [string,string];}catch{}throw Error('Invalid section/lane identity');}
export function orderCell(b:KanbanConfiguration,lane:string,column:string):string{
 const s=b.grouping.section;if(s){const [section,inner]=splitSectionLane(lane);if(!b.grouping.swimlane)return JSON.stringify([b.dataset.recordDefinition,b.grouping.column?.fieldId??null,s.fieldId,section,column]);return JSON.stringify([b.dataset.recordDefinition,b.grouping.column?.fieldId??null,b.grouping.swimlane.fieldId,inner,column,s.fieldId,section]);}
 return JSON.stringify([b.dataset.recordDefinition,b.grouping.column?.fieldId??null,b.grouping.swimlane?.fieldId??null,lane,column]);}
export function rowIdentity(b:KanbanConfiguration,row:any):string{return keyOf(fieldValue(row,b.dataset.recordIdField??379));}
/** Limit persisted presentation data; never use it to fetch or authorize records. */
export function decodeOrder(raw:unknown):ManualOrder{if(!Array.isArray(raw))return [];const out:ManualOrder=[];let remaining=500;for(const x of raw){if(!Array.isArray(x)||typeof x[0]!=='string'||x[0].length>1000||out.some(e=>e[0]===x[0])||!Array.isArray(x[1]))continue;const ids=[...new Set<string>(x[1].filter((id:unknown):id is string=>typeof id==='string'&&id.length>0&&id.length<=500))].slice(0,remaining);if(ids.length>1){out.push([x[0],ids]);remaining-=ids.length;}if(remaining<2)break;}return out;}
/** Reorder only known identities in their existing slots. New/unranked rows retain base-sort slots. */
export function applyOrder<T>(rows:T[],ids:string[]|undefined,identity:(r:T)=>string):T[]{if(!ids?.length)return rows;const rank=new Map(ids.map((id,i)=>[id,i]));const ranked=rows.filter(r=>rank.has(identity(r))).sort((a,b)=>rank.get(identity(a))!-rank.get(identity(b))!);let i=0;return rows.map(r=>rank.has(identity(r))?ranked[i++]:r);}
/** Rearrange visible identities in the full cell without moving hidden cards out of their slots. */
export function reorderVisible(all:string[],visible:string[],id:string,target:string,after:boolean):string[]{if(id===target||!visible.includes(id)||!visible.includes(target)||!all.includes(id)||!all.includes(target))return all;const next=visible.filter(v=>v!==id);next.splice(next.indexOf(target)+(after?1:0),0,id);const set=new Set(visible);let i=0;return all.map(v=>set.has(v)?next[i++]:v);}

/** Replace observed ranks without forgetting ranks hidden by a server-side filter. */
export function mergeCellOrder(previous:string[]|undefined,observed:string[]):string[]{const known=new Set(observed);const out=[...(previous??[])];let i=0;for(let n=0;n<out.length;n++)if(known.has(out[n]))out[n]=observed[i++];out.push(...observed.slice(i));return [...new Set(out)];}
