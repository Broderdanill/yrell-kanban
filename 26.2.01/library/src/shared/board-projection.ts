import {Field,KanbanConfiguration,KanbanValue,fieldValue,keyOf,groupValues,UNGROUPED_COLUMN,columnKey} from './kanban-core';
import type {BoardArea,BoardPreferences,BoardFilter} from './board-area';
import {mappedKey,visualColumns} from './board-layout';
import {ManualOrder,applyOrder,orderCell,rowIdentity} from './manual-order';
export interface SortPreference {field:Field;direction:'asc'|'desc'}
export type FilterMode='all'|'anyPerField';
export function matchesBoardFilters(row:any, filters:BoardFilter[], mode:FilterMode='all'):boolean {
 filters=filters.filter(f=>f.qualification===undefined&&f.savedSearchId===undefined);
 if(mode==='all')return filters.every(f=>keyOf(fieldValue(row,f.field))===f.value);
 const groups=new Map<Field,Set<string>>();for(const f of filters){let values=groups.get(f.field);if(!values){values=new Set();groups.set(f.field,values);}values.add(f.value);}
 for(const [field,values] of groups)if(!values.has(keyOf(fieldValue(row,field))))return false;return true;
}
export function sortableFields(a:BoardArea):Field[]{return [...new Set([a.defaultBoard.dataset.idFieldId,a.defaultBoard.dataset.titleFieldId,...a.fields.filter(f=>!f.avatar&&(f.card||f.filter||f.group||f.lane||f.assignee||f.labelRole)).map(f=>f.id)])];}
export function sortRows(rows:any[],sort:SortPreference|undefined,locale:string):any[]{
 if(!sort)return rows;
 const collator=new Intl.Collator(locale,{numeric:true,sensitivity:'base'});
 return rows.map((row,i)=>({row,i,v:fieldValue(row,sort.field)})).sort((a,b)=>{
  const blank=(v:unknown)=>v==null||v==='';if(blank(a.v)||blank(b.v))return Number(blank(a.v))-Number(blank(b.v))||a.i-b.i;
  const cmp=typeof a.v==='number'&&typeof b.v==='number'?a.v-b.v:collator.compare(keyOf(a.v),keyOf(b.v));return (sort.direction==='desc'?-cmp:cmp)||a.i-b.i;
 }).map(x=>x.row);
}
export function columnVisibility(p:BoardPreferences|undefined,key:string){return p?.columnVisibility?.find(v=>v.column===key)?.mode??'all';}
export function sessionCardKey(board:KanbanConfiguration,col:string,id:string){return JSON.stringify([board.boardKey,board.grouping.column?.fieldId,col,id]);}
export function scopedColumnRule(board:KanbanConfiguration|null){return board?.grouping.column&&board.grouping.swimlane?board.membershipRules?.find(r=>r.field===board.grouping.column!.fieldId&&r.contextField===board.grouping.swimlane!.fieldId):undefined;}
export function scopedColumnKeys(board:KanbanConfiguration|null,lane:string):Set<string>|undefined{const rule=scopedColumnRule(board);if(!rule)return undefined;const keys=new Set(rule.pairs.filter(p=>keyOf(p.context)===lane).map(p=>keyOf(p.value)));if(rule.allowEmpty)keys.add('');return keys;}
export interface Projection {laneColumns:Map<string,KanbanValue[]>;allColumns:KanbanValue[];base:any[];filtered:any[];columns:KanbanValue[];lanes:KanbanValue[];counts:Map<string,number>;wip:Map<string,number>;cells:Map<string,Map<string,any[]>>;laneCounts:Map<string,number>}
/** SDK transports may return seconds, milliseconds or an ISO timestamp. Unknown timestamps stay visible. */
export function timestampMs(v:unknown):number|undefined{if(v===null||v===undefined||v==='')return undefined;let n=typeof v==='number'?v:typeof v==='string'&&/^\d+(?:\.\d+)?$/.test(v)?Number(v):typeof v==='string'?Date.parse(v):NaN;if(!Number.isFinite(n)||n<=0)return undefined;if(n<1e11)n*=1000;return n;}
export function recentTerminal(row:any,retention:BoardArea['retention'],days:number|undefined,now=Date.now()):boolean{if(!retention||!days)return true;const k=keyOf(fieldValue(row,retention.terminalField));const terminal=retention.terminalKeys.includes(k)||(retention.minimumStatus!==undefined&&/^-?\d+$/.test(k)&&Number.isSafeInteger(Number(k))&&Number(k)>=retention.minimumStatus);if(!terminal)return true;const time=timestampMs(fieldValue(row,retention.modifiedField));return time===undefined||time>=now-days*86400000;}
export function projectBoard(rows:any[],board:KanbanConfiguration|null,p:BoardPreferences|undefined,query:string,activeQuick:Set<number>,locale:string,mine?:BoardFilter,qualificationIds?:Set<string>,manualOrder?:ManualOrder,sessionCards?:ReadonlySet<string>,extra?:{scopeField?:Field;retention?:BoardArea['retention'];days?:number;groupField?:Field;groups?:ReadonlySet<string>}):Projection{
 const out:Projection={laneColumns:new Map(),base:[],filtered:[],allColumns:[],columns:[],lanes:[],counts:new Map(),wip:new Map(),cells:new Map(),laneCounts:new Map()};if(!board)return out;
 const mode=p?.filterMode??'all';const q=query.trim().toLocaleLowerCase(locale);const quick=p?.quickFilters.filter((_,i)=>activeQuick.has(i))||[];
 out.base=(p?rows.filter(r=>matchesBoardFilters(r,p.filters.filter(f=>f.field!==extra?.scopeField),mode)&&matchesBoardFilters(r,p.filters.filter(f=>f.field===extra?.scopeField),'anyPerField')):rows).filter(r=>[board.grouping.column,board.grouping.swimlane].every(g=>!g||g.labelFieldId===undefined||fieldValue(r,g.fieldId)!==undefined));
 const configured=board.grouping.column; if(configured){const keys=new Set(configured.values.map(v=>v.key));out.base=out.base.filter(r=>fieldValue(r,configured.fieldId)!==undefined&&keys.has(columnKey(r,board)));}
 const strictLane=board.grouping.swimlane;if(strictLane?.strictValues){const keys=new Set(strictLane.values.map(v=>v.key));out.base=out.base.filter(r=>fieldValue(r,strictLane.fieldId)!==undefined&&keys.has(keyOf(fieldValue(r,strictLane.fieldId))));}
 const scoped=scopedColumnRule(board);if(scoped){const allowed=new Map<string,Set<string>>();for(const pair of scoped.pairs){const k=keyOf(pair.context);let set=allowed.get(k);if(!set){set=new Set();allowed.set(k,set);}set.add(keyOf(pair.value));}out.base=out.base.filter(r=>{const col=keyOf(fieldValue(r,scoped.field));return (scoped.allowEmpty&&col==='')||!!allowed.get(keyOf(fieldValue(r,scoped.contextField)))?.has(col);});}
 out.base=out.base.filter(r=>recentTerminal(r,extra?.retention,extra?.days));
 const hasCustom=quick.some(f=>f.qualification!==undefined||f.savedSearchId!==undefined)||qualificationIds!==undefined;const identity=board.dataset.recordIdField??379;
 out.filtered=sortRows(out.base.filter(r=>(!hasCustom||!!qualificationIds?.has(keyOf(fieldValue(r,identity))))&&(!mine||matchesBoardFilters(r,[mine]))&&(!extra?.groups?.size||extra.groupField!==undefined&&extra.groups.has(keyOf(fieldValue(r,extra.groupField))))&&matchesBoardFilters(r,quick,mode)&&(!q||board.filters.searchFieldIds.some(f=>keyOf(fieldValue(r,f)).toLocaleLowerCase(locale).includes(q)))),p?.sort,locale);
 const col=board.grouping.column,lane=board.grouping.swimlane;const colKey=(r:any)=>col?mappedKey(columnKey(r,board),p?.aliases):UNGROUPED_COLUMN;const laneKey=(r:any)=>lane?keyOf(fieldValue(r,lane.fieldId)):'__ALL__';
 out.allColumns=col?visualColumns(out.base,col,p?.aliases):[{key:UNGROUPED_COLUMN,label:''}];out.columns=out.allColumns.filter(c=>columnVisibility(p,c.key)!=='hidden');
 out.filtered=out.filtered.filter(r=>{const k=colKey(r),v=columnVisibility(p,k);return v==='all'||(v==='session'&&!!sessionCards?.has(sessionCardKey(board,k,keyOf(fieldValue(r,identity)))));});for(const r of out.base){const k=colKey(r);out.wip.set(k,(out.wip.get(k)||0)+1);}
 for(const r of out.filtered){const c=colKey(r),l=laneKey(r);out.counts.set(c,(out.counts.get(c)||0)+1);out.laneCounts.set(l,(out.laneCounts.get(l)||0)+1);let cells=out.cells.get(l);if(!cells){cells=new Map();out.cells.set(l,cells);}let cell=cells.get(c);if(!cell){cell=[];cells.set(c,cell);}cell.push(r);}
 if(manualOrder?.length){const order=new Map(manualOrder);for(const [l,cells] of out.cells)for(const [c,cell] of cells)cells.set(c,applyOrder(cell,order.get(orderCell(board,l,c)),r=>rowIdentity(board,r)));}
 out.lanes=lane?groupValues(out.base,lane).filter(v=>!p?.hideEmptyLanes||out.laneCounts.has(v.key)):[{key:'__ALL__',label:''}];const scope=extra?.scopeField??scoped?.contextField;if(scope!==undefined&&lane?.fieldId===scope){const filters=p?.filters.filter(f=>f.qualification===undefined&&f.field===scope)||[];if(filters.length)out.lanes=out.lanes.filter(v=>filters.some(f=>f.value===v.key));}if(scoped){for(const l of out.lanes){const allowed=scopedColumnKeys(board,l.key)!;out.laneColumns.set(l.key,out.columns.filter(c=>allowed.has(c.key)));}}return out;
}
