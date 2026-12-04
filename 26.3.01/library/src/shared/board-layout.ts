import {KanbanValue,KanbanGrouping,fieldValue,keyOf} from './kanban-core';
export interface ColumnAlias{source:string;target:string;label?:string}
export interface WipLimit{column:string;max:number}
export function mappedKey(key:string,aliases:ColumnAlias[]=[]):string{return aliases.find(x=>x.source===key)?.target??key;}
export function visualColumns(rows:any[],group:KanbanGrouping,aliases:ColumnAlias[]=[]):KanbanValue[]{return group.values.filter(c=>mappedKey(c.key,aliases)===c.key).map(c=>({...c,label:aliases.find(a=>a.target===c.key&&a.label)?.label??c.label}));}
export function visualRows(rows:any[],group:KanbanGrouping,key:string,aliases:ColumnAlias[]=[]):any[]{const allowed=new Set(group.values.map(v=>v.key));return rows.filter(r=>fieldValue(r,group.fieldId)!==undefined&&allowed.has(keyOf(fieldValue(r,group.fieldId)))&&mappedKey(keyOf(fieldValue(r,group.fieldId)),aliases)===key);}
export function assertLayout(columns:KanbanValue[],aliases:unknown,wip:unknown,dynamic=false){const keys=new Set(columns.map(c=>c.key));
 if(aliases!==undefined){if(!Array.isArray(aliases)||aliases.length>100||aliases.some(x=>!x||typeof x.source!=='string'||typeof x.target!=='string'||x.source.length>200||x.target.length>200||(!dynamic&&(!keys.has(x.source)||!keys.has(x.target)))||x.source===x.target||x.label!==undefined&&(typeof x.label!=='string'||!x.label.trim()||x.label.length>120))||new Set(aliases.map(x=>x.source)).size!==aliases.length||aliases.some(x=>aliases.some(y=>y.source===x.target)))throw Error('Invalid column mapping');}
 if(wip!==undefined){if(!Array.isArray(wip)||wip.length>100||wip.some(x=>!x||(!dynamic&&!keys.has(x.column))||mappedKey(x.column,(aliases||[]) as ColumnAlias[])!==x.column||!Number.isInteger(x.max)||x.max<1||x.max>500)||new Set(wip.map(x=>x.column)).size!==wip.length)throw Error('Invalid WIP limits');}
}

/** A group must have a native destination in every context where one of its members exists. */
export function assertScopedAliases(aliases:ColumnAlias[]=[],groups:{values:KanbanValue[]}[]){
 for(const a of aliases)for(const g of groups){const keys=new Set(g.values.map(v=>v.key));if(keys.has(a.source)&&!keys.has(a.target))throw Error('Grouped status '+a.source+' has no destination '+a.target+' in this case type');}
}
export function groupedLabels(values:KanbanValue[],aliases:ColumnAlias[]=[]):KanbanValue[]{return values.map(v=>({...v,label:aliases.find(a=>a.target===v.key&&a.label)?.label??v.label}));}
