import {Field,KanbanConfiguration,KanbanValue,fieldValue,keyOf,groupValues,UNGROUPED_COLUMN,columnKey} from './kanban-core';
import type {BoardArea,BoardPreferences,BoardFilter} from './board-area';
import {contextualColumns} from './related-values';
import {visualColumns,groupedLabels} from './board-layout';
import {ManualOrder,applyOrder,orderCell,rowIdentity,sectionLaneKey} from './manual-order';
export interface SortPreference {field:Field;direction:'asc'|'desc'}
export type FilterMode='all'|'anyPerField';
export function compileBoardFilters(filters:BoardFilter[],mode:FilterMode='all'):(row:any)=>boolean {
 const local=filters.filter(f=>f.qualification===undefined&&f.savedSearchId===undefined);
 if(!local.length)return ()=>true;
 if(mode==='all')return row=>local.every(f=>keyOf(fieldValue(row,f.field))===f.value);
 const groups=new Map<Field,Set<string>>();for(const f of local){let values=groups.get(f.field);if(!values){values=new Set();groups.set(f.field,values);}values.add(f.value);}
 return row=>{for(const [field,values] of groups)if(!values.has(keyOf(fieldValue(row,field))))return false;return true;};
}
export function matchesBoardFilters(row:any,filters:BoardFilter[],mode:FilterMode='all'):boolean{return compileBoardFilters(filters,mode)(row);}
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
export function scopedColumnRule(board:KanbanConfiguration|null){return board?.grouping.column&&(board.grouping.section||board.grouping.swimlane)?board.membershipRules?.find(r=>r.field===board.grouping.column!.fieldId&&r.contextField===(board.grouping.section??board.grouping.swimlane)!.fieldId):undefined;}
const scopedKeysCache=new WeakMap<import('./related-values').MembershipRule,Map<string,Set<string>>>();
export function scopedColumnKeys(board:KanbanConfiguration|null,lane:string):Set<string>|undefined{const rule=scopedColumnRule(board);if(!rule)return undefined;let index=scopedKeysCache.get(rule);if(!index){index=new Map();for(const p of rule.pairs){const key=keyOf(p.context),set=index.get(key)||new Set<string>();set.add(keyOf(p.value));if(rule.allowEmpty)set.add('');index.set(key,set);}scopedKeysCache.set(rule,index);}return index.get(lane)??new Set(rule.allowEmpty?['']:[]);}
export interface BoardSection extends KanbanValue {columns:KanbanValue[];lanes:KanbanValue[];counts:Map<string,number>;wip:Map<string,number>;count:number}
/** A single speculative render-only move. Never mutate the confirmed row. */
export interface PendingCardMove {original:any;preview:any}
export interface Projection {unmatchedStatusCards:number;sections:BoardSection[];laneColumns:Map<string,KanbanValue[]>;allColumns:KanbanValue[];base:any[];filtered:any[];columns:KanbanValue[];lanes:KanbanValue[];counts:Map<string,number>;wip:Map<string,number>;cells:Map<string,Map<string,any[]>>;laneCounts:Map<string,number>}
/** SDK transports may return seconds, milliseconds or an ISO timestamp. Unknown timestamps stay visible. */
export function timestampMs(v:unknown):number|undefined{if(v===null||v===undefined||v==='')return undefined;let n=typeof v==='number'?v:typeof v==='string'&&/^\d+(?:\.\d+)?$/.test(v)?Number(v):typeof v==='string'?Date.parse(v):NaN;if(!Number.isFinite(n)||n<=0)return undefined;if(n<1e11)n*=1000;return n;}
export function recentTerminal(row:any,retention:BoardArea['retention'],days:number|undefined,now=Date.now()):boolean{if(!retention||!days)return true;const k=keyOf(fieldValue(row,retention.terminalField));const terminal=retention.terminalKeys.includes(k)||(retention.minimumStatus!==undefined&&/^-?\d+$/.test(k)&&Number.isSafeInteger(Number(k))&&Number(k)>=retention.minimumStatus);if(!terminal)return true;const time=timestampMs(fieldValue(row,retention.modifiedField));return time===undefined||time>=now-days*86400000;}
export function projectBoard(rows:any[],board:KanbanConfiguration|null,p:BoardPreferences|undefined,query:string,activeQuick:Set<number>,locale:string,mine?:BoardFilter,qualificationIds?:Set<string>,manualOrder?:ManualOrder,sessionCards?:ReadonlySet<string>,extra?:{scopeField?:Field;retention?:BoardArea['retention'];days?:number;groupField?:Field;groups?:ReadonlySet<string>;serverFiltered?:boolean},pending?:PendingCardMove):Projection{
 const out:Projection={unmatchedStatusCards:0,sections:[],laneColumns:new Map(),base:[],filtered:[],allColumns:[],columns:[],lanes:[],counts:new Map(),wip:new Map(),cells:new Map(),laneCounts:new Map()};if(!board)return out;
 const mode=p?.filterMode??'all';const q=query.trim().toLocaleLowerCase(locale);const quick=p?.quickFilters.filter((_,i)=>activeQuick.has(i))||[];
 const normalFilters=p?.filters.filter(f=>f.field!==extra?.scopeField)||[],scopeFilters=p?.filters.filter(f=>f.field===extra?.scopeField)||[];
 const matchesNormal=compileBoardFilters(normalFilters,mode),matchesScope=compileBoardFilters(scopeFilters,'anyPerField'),matchesQuick=compileBoardFilters(quick,mode),matchesMine=compileBoardFilters(mine?[mine]:[]);
 const labelAxes=[board.grouping.column,board.grouping.swimlane,board.grouping.section].filter(g=>g&&g.labelFieldId!==undefined);
 out.base=rows.filter(r=>(!p||matchesNormal(r)&&matchesScope(r))&&labelAxes.every(g=>fieldValue(r,g!.fieldId)!==undefined));
 const scopeRule=scopedColumnRule(board);const matchesScoped=(r:any)=>!scopeRule||!!scopedColumnKeys(board,keyOf(fieldValue(r,scopeRule.contextField)))?.has(keyOf(fieldValue(r,scopeRule.field)));if(scopeRule)out.unmatchedStatusCards=out.base.reduce((n,r)=>n+Number(!matchesScoped(r)),0);
 const configured=board.grouping.column; if(configured){const keys=new Set(configured.values.map(v=>v.key));out.base=out.base.filter(r=>fieldValue(r,configured.fieldId)!==undefined&&keys.has(columnKey(r,board)));}
 const strictLane=board.grouping.swimlane;if(strictLane?.strictValues){const keys=new Set(strictLane.values.map(v=>v.key));out.base=out.base.filter(r=>fieldValue(r,strictLane.fieldId)!==undefined&&keys.has(keyOf(fieldValue(r,strictLane.fieldId))));}
 const section=board.grouping.section;if(section){const keys=new Set(section.values.map(v=>v.key));out.base=out.base.filter(r=>fieldValue(r,section.fieldId)!==undefined&&(!section.strictValues||keys.has(keyOf(fieldValue(r,section.fieldId)))));}
 const scoped=scopeRule;if(scoped)out.base=out.base.filter(matchesScoped);
 if(extra?.retention&&extra.days){const now=Date.now();out.base=out.base.filter(r=>recentTerminal(r,extra.retention,extra.days,now));}
 const hasCustom=quick.some(f=>f.qualification!==undefined||f.savedSearchId!==undefined)||qualificationIds!==undefined;const identity=board.dataset.recordIdField??379;
 out.filtered=extra?.serverFiltered?out.base.slice():sortRows(out.base.filter(r=>(!hasCustom||!!qualificationIds?.has(keyOf(fieldValue(r,identity))))&&matchesMine(r)&&(!extra?.groups?.size||extra.groupField!==undefined&&extra.groups.has(keyOf(fieldValue(r,extra.groupField))))&&matchesQuick(r)&&(!q||board.filters.searchFieldIds.some(f=>keyOf(fieldValue(r,f)).toLocaleLowerCase(locale).includes(q)))),p?.sort,locale);
 const aliases=new Map<string,string>(),visibility=new Map<string,string>();for(const alias of p?.aliases??[])if(!aliases.has(alias.source))aliases.set(alias.source,alias.target);for(const item of p?.columnVisibility??[])if(!visibility.has(item.column))visibility.set(item.column,item.mode);const modeFor=(key:string)=>visibility.get(key)??'all';
 const col=board.grouping.column,lane=board.grouping.swimlane;const colKey=(r:any)=>{const key=columnKey(r,board);return col?aliases.get(key)??key:UNGROUPED_COLUMN;};const rawLane=(r:any)=>lane?keyOf(fieldValue(r,lane.fieldId)):'__ALL__';const sectionKey=(r:any)=>section?keyOf(fieldValue(r,section.fieldId)):'';const laneKey=(r:any)=>section?sectionLaneKey(sectionKey(r),rawLane(r)):rawLane(r);
 // Apply filters and session visibility to the last confirmed row first. The pending
 // card stays visible until Helix answers, even if its proposed value leaves the query.
 out.filtered=out.filtered.filter(r=>{const k=colKey(r),v=modeFor(k);return v==='all'||(v==='session'&&!!sessionCards?.has(sessionCardKey(board,k,keyOf(fieldValue(r,identity)))));});
 if(pending&&out.base.includes(pending.original)){
  out.base=out.base.map(r=>r===pending.original?pending.preview:r);
  out.filtered=out.filtered.map(r=>r===pending.original?pending.preview:r).filter(r=>modeFor(colKey(r))!=='hidden');
 }
 out.allColumns=col?visualColumns(out.base,col,p?.aliases):[{key:UNGROUPED_COLUMN,label:''}];out.columns=out.allColumns.filter(c=>modeFor(c.key)!=='hidden');
 for(const r of out.base){const k=colKey(r);out.wip.set(k,(out.wip.get(k)||0)+1);}
 for(const r of out.filtered){const c=colKey(r),l=laneKey(r);out.counts.set(c,(out.counts.get(c)||0)+1);out.laneCounts.set(l,(out.laneCounts.get(l)||0)+1);let cells=out.cells.get(l);if(!cells){cells=new Map();out.cells.set(l,cells);}let cell=cells.get(c);if(!cell){cell=[];cells.set(c,cell);}cell.push(r);}

 if(section){
  const selected=p?.filters.filter(f=>f.field===section.fieldId&&f.qualification===undefined&&f.savedSearchId===undefined).map(f=>f.value)||[];
  const baseBy=new Map<string,any[]>(),visibleBy=new Map<string,any[]>();for(const [list,map] of [[out.base,baseBy],[out.filtered,visibleBy]] as const)for(const row of list){const k=sectionKey(row);const bucket=map.get(k)||[];bucket.push(row);map.set(k,bucket);}
  // Selected empty sections and configured status columns remain visible. Avoid multiplying a large directory by every section.
  const selectedKeys=new Set(selected);
  const sections=groupValues(out.base,section).filter(v=>selectedKeys.size?selectedKeys.has(v.key):baseBy.has(v.key)||!!section.values.length&&!section.observedOnly);
  // Index membership pairs once rather than scan the directory for every section.
  const membership=lane&&board.membershipRules?.find(r=>r.field===lane.fieldId&&r.contextField===section.fieldId);
  const permittedByContext=new Map<string,Set<string>>();if(membership)for(const pair of membership.pairs){const key=keyOf(pair.context),values=permittedByContext.get(key)||new Set<string>();values.add(keyOf(pair.value));permittedByContext.set(key,values);}
  for(const s of sections){const base=baseBy.get(s.key)||[],filtered=visibleBy.get(s.key)||[];const allowed=scopedColumnKeys(board,s.key);const available=out.columns.filter(c=>!allowed||allowed.has(c.key));const columns=col&&allowed?groupedLabels(contextualColumns(board,col.fieldId,s.key,available),p?.aliases):available;const counts=new Map<string,number>(),wip=new Map<string,number>();for(const row of base){const k=colKey(row);wip.set(k,(wip.get(k)||0)+1);}for(const row of filtered){const k=colKey(row);counts.set(k,(counts.get(k)||0)+1);}
   const observed=new Set(base.map(rawLane));const permitted=membership?permittedByContext.get(s.key)??new Set<string>():undefined;if(permitted&&membership?.allowEmpty)permitted.add('');
   const raw=lane?groupValues(base,lane).filter(v=>observed.has(v.key)||(!lane.observedOnly&&!p?.hideEmptyLanes&&(permitted?permitted.size<=30&&permitted.has(v.key):lane.values.length<=30))):[{key:'__ALL__',label:''}];
   const lanes=raw.map(v=>({...v,key:sectionLaneKey(s.key,v.key)})).filter(v=>!lane||!p?.hideEmptyLanes||out.laneCounts.has(v.key));
   for(const l of lanes)out.laneColumns.set(l.key,columns);
   out.sections.push({...s,columns,lanes,counts,wip,count:filtered.length});out.lanes.push(...lanes);
  }return orderProjection(out,board,manualOrder);
 }
 out.lanes=lane?groupValues(out.base,lane).filter(v=>!p?.hideEmptyLanes||out.laneCounts.has(v.key)):[{key:'__ALL__',label:''}];const scope=extra?.scopeField??scoped?.contextField;if(scope!==undefined&&lane?.fieldId===scope){const filters=p?.filters.filter(f=>f.qualification===undefined&&f.field===scope)||[];if(filters.length)out.lanes=out.lanes.filter(v=>filters.some(f=>f.value===v.key));}if(scoped){for(const l of out.lanes){const allowed=scopedColumnKeys(board,l.key)!;out.laneColumns.set(l.key,col?groupedLabels(contextualColumns(board,col.fieldId,l.key,out.columns.filter(c=>allowed.has(c.key))),p?.aliases):out.columns);}}return orderProjection(out,board,manualOrder);
}
/** Only copy affected cell arrays, not filters, status indexes or counts. The source projection stays immutable. */
export function orderProjection(out:Projection,board:KanbanConfiguration|null,manualOrder?:ManualOrder):Projection{
 if(!board||!manualOrder?.length)return out;const order=new Map(manualOrder),cells=new Map(out.cells);let changed=false;
 for(const [lane,columns] of out.cells){let copy:Map<string,any[]>|undefined;for(const [column,rows] of columns){const ranks=order.get(orderCell(board,lane,column));if(!ranks?.length||rows.length<2)continue;if(!copy)copy=new Map(columns);copy.set(column,applyOrder(rows,ranks,r=>rowIdentity(board,r)));}if(copy){cells.set(lane,copy);changed=true;}}
 return changed?{...out,cells}:out;
}
