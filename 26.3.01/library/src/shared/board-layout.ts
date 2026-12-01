import {KanbanValue,KanbanGrouping,fieldValue,keyOf} from './kanban-core';
export interface ColumnAlias{source:string;target:string}
export interface WipLimit{column:string;max:number}
export function mappedKey(key:string,aliases:ColumnAlias[]=[]):string{return aliases.find(x=>x.source===key)?.target??key;}
export function visualColumns(rows:any[],group:KanbanGrouping,aliases:ColumnAlias[]=[]):KanbanValue[]{return group.values.filter(c=>mappedKey(c.key,aliases)===c.key);}
export function visualRows(rows:any[],group:KanbanGrouping,key:string,aliases:ColumnAlias[]=[]):any[]{const allowed=new Set(group.values.map(v=>v.key));return rows.filter(r=>fieldValue(r,group.fieldId)!==undefined&&allowed.has(keyOf(fieldValue(r,group.fieldId)))&&mappedKey(keyOf(fieldValue(r,group.fieldId)),aliases)===key);}
export function assertLayout(columns:KanbanValue[],aliases:unknown,wip:unknown){const keys=new Set(columns.map(c=>c.key));
 if(aliases!==undefined){if(!Array.isArray(aliases)||aliases.length>100||aliases.some(x=>!x||!keys.has(x.source)||!keys.has(x.target)||x.source===x.target)||new Set(aliases.map(x=>x.source)).size!==aliases.length||aliases.some(x=>aliases.some(y=>y.source===x.target)))throw Error('Invalid column mapping');}
 if(wip!==undefined){if(!Array.isArray(wip)||wip.length>100||wip.some(x=>!x||!keys.has(x.column)||mappedKey(x.column,(aliases||[]) as ColumnAlias[])!==x.column||!Number.isInteger(x.max)||x.max<1||x.max>500)||new Set(wip.map(x=>x.column)).size!==wip.length)throw Error('Invalid WIP limits');}
}
