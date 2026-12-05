import {KanbanConfiguration,KanbanValue,Field,fieldValue,keyOf,targetValue,UNGROUPED_COLUMN} from './kanban-core';
import {BoardArea,BoardPreferences,BoardFilter} from './board-area';
import {scopedColumnKeys,scopedColumnRule} from './board-projection';
import {mappedKey} from './board-layout';
import {boardQualification} from './qualification';

export const DEFAULT_COLUMN_PAGE=50;
export const MAX_COLUMN_PAGE=100;
export const MAX_PAGE_STREAMS=200;
export const columnPageSize=(value:unknown)=>typeof value==='number'&&Number.isFinite(value)?Math.max(1,Math.min(MAX_COLUMN_PAGE,Math.floor(value))):DEFAULT_COLUMN_PAGE;
export const and=(...parts:(string|undefined)[])=>parts.filter(x=>x?.trim()).map(x=>'('+x+')').join(' AND ');
export const or=(parts:string[])=>parts.length?parts.map(x=>'('+x+')').join(' OR '):'';
export function fieldName(f:Field){if(!Number.isSafeInteger(f)||Number(f)<=0)throw Error('Invalid native paging field');return "'"+f+"'";}
export function literal(v:unknown){if(v===null||v==='')return '$NULL$';if(typeof v==='number'&&Number.isFinite(v))return String(v);if(typeof v==='boolean')return v?'1':'0';if(typeof v!=='string'||/["\\\x00-\x1f\x7f]/.test(v))throw Error('Unsupported native paging value');return '"'+v+'"';}
export const equals=(f:Field,v:unknown)=>fieldName(f)+' = '+literal(v);
function typed(a:BoardArea|undefined,f:Field,v:KanbanValue){const meta=a?.fields.find(x=>x.id===f);const raw=targetValue(v);if(raw===null||raw==='')return null;if((meta?.numeric||meta?.integer)&&typeof raw==='string'){if(!/^-?\d+(?:\.\d+)?$/.test(raw)||!Number.isFinite(Number(raw)))throw Error('Invalid numeric paging value');return Number(raw);}return raw;}
export function pagingSort(b:KanbanConfiguration,p?:BoardPreferences):string[]{const identity=b.dataset.recordIdField??379;fieldName(identity);if(!p?.sort)return [String(identity)];fieldName(p.sort.field);return [...new Set([(p.sort.direction==='desc'?'-':'')+p.sort.field,...(p.sort.field===identity?[]:[String(identity)])])];}
/** Server expressions replace local-only search in paged mode; never enumerate IDs of the base selection. */
export function pagingQualification(a:BoardArea|undefined,b:KanbanConfiguration,base:string|undefined,p:BoardPreferences|undefined,quick:BoardFilter[],groups:ReadonlySet<string>,groupField:Field|undefined,mine:BoardFilter|undefined,text:string):string{
 const parts=[base||''];const simple=quick.filter(f=>f.qualification===undefined&&f.savedSearchId===undefined);if(a&&simple.length)parts.push(boardQualification(a,undefined,simple,p?.filterMode));
 if(groups.size){if(groupField===undefined)throw Error('Missing group filter field');parts.push(or([...groups].map(key=>equals(groupField,typed(a,groupField,{key,label:key})))));}
 if(mine)parts.push(equals(mine.field,mine.value));
 const q=text.trim();if(q){if(q.length>200||/["\\\x00-\x1f\x7f]/.test(q))throw Error('Unsupported search characters');const terms=b.filters.searchFieldIds.map(f=>{const m=a?.fields.find(x=>x.id===f);return m?.numeric||m?.integer?(/^-?\d+(?:\.\d+)?$/.test(q)?equals(f,Number(q)):''):fieldName(f)+' LIKE "%'+q+'%"';}).filter(Boolean);parts.push(or(terms)||fieldName(b.dataset.recordIdField??379)+' = $NULL$');}
 const retention=a?.retention;if(retention?.defaultDays){const f=fieldName(retention.terminalField),m=fieldName(retention.modifiedField);const terms=retention.terminalKeys.map(key=>equals(retention.terminalField,typed(a,retention.terminalField,{key,label:key})));if(retention.minimumStatus!==undefined)terms.push(f+' >= '+retention.minimumStatus);if(terms.length)parts.push(or([f+' = $NULL$', 'NOT ('+or(terms)+')',m+' = $NULL$',m+' >= ($TIMESTAMP$ - '+(retention.defaultDays*86400)+')']));}
 return and(...parts);
}
export interface PageStream {key:string;section?:string;column?:string;qualification:string;offset:number;more:boolean;count:number;checked:boolean;values?:string[];anchor?:string;nextId?:string;}
export const streamKey=(section:string|undefined,column:string)=>JSON.stringify([section??null,column]);
/** Authoritative configured columns and sections are disjoint queries. Observed-only axes
 * cannot be enumerated without scanning the full source; use a single bounded discovery stream. */
export function planPages(b:KanbanConfiguration,a:BoardArea|undefined,p:BoardPreferences|undefined,base:string,unresolvedAxes=false):PageStream[]{
 const col=b.grouping.column,section=b.grouping.section;
 const visible=col?.values.filter(v=>!p?.columnVisibility?.some(x=>x.column===mappedKey(v.key,p?.aliases)&&x.mode==='hidden'))??[];
 const fallback=():PageStream[]=>{
  const known=col&&!col.observedOnly&&col.values.length&&!unresolvedAxes;
  if(known&&!visible.length)return [];
  return [{key:'discovery',qualification:and(base,known?or(visible.map(v=>equals(col.fieldId,typed(a,col.fieldId,v)))):undefined),offset:0,more:true,count:0,checked:false}];
 };
 if(unresolvedAxes||col?.observedOnly||section?.observedOnly||section&&!section.strictValues||section&&!section.values.length)return fallback();
 const selected=new Set(p?.filters.filter(f=>f.field===section?.fieldId&&f.qualification===undefined&&f.savedSearchId===undefined).map(f=>f.value));
 const sections=section?section.values.filter(v=>!selected.size||selected.has(v.key)):[undefined];
 const aliases=p?.aliases??[],streams:PageStream[]=[];const rule=scopedColumnRule(b);
 for(const sec of sections){const allowed=sec?scopedColumnKeys(b,sec.key):undefined;const values=col?col.values.filter(v=>!allowed||allowed.has(v.key)):[];const buckets=new Map<string,KanbanValue[]>();for(const v of values){const key=mappedKey(v.key,aliases);if(p?.columnVisibility?.some(x=>x.column===key&&x.mode==='hidden'))continue;const list=buckets.get(key)||[];list.push(v);buckets.set(key,list);}if(!col)buckets.set(UNGROUPED_COLUMN,[]);
  for(const [key,vs] of buckets){const terms=col?vs.map(v=>equals(col.fieldId,typed(a,col.fieldId,v))):[];
   // When the status context is a swimlane rather than a section, filter invalid
   // status/context combinations at the server as well.
   let contextual:string|undefined;
   if(col&&!sec&&rule){const values=new Set(vs.map(v=>v.key));const byContext=new Map<string,KanbanValue>();for(const pair of rule.pairs){if(values.has(keyOf(pair.value))||rule.allowEmpty&&values.has(''))byContext.set(keyOf(pair.context),{key:keyOf(pair.context),label:'',value:pair.context as KanbanValue['value']});}const combos=[...byContext.values()].map(context=>{const allowed=scopedColumnKeys(b,context.key)!;return and(equals(rule.contextField,typed(a,rule.contextField,context)),or(vs.filter(v=>allowed.has(v.key)).map(v=>equals(col.fieldId,typed(a,col.fieldId,v)))));});if(!combos.length)continue;contextual=or(combos);}
   const qualification=and(base,sec&&section?equals(section.fieldId,typed(a,section.fieldId,sec)):undefined,contextual??(col?or(terms):undefined));streams.push({key:streamKey(sec?.key,key),section:sec?.key,column:key,qualification,offset:0,more:true,count:0,checked:false,values:col?vs.map(v=>v.key):undefined});if(streams.length>MAX_PAGE_STREAMS)return fallback();}
 }
 return streams;
}
export type PageReader=(qualification:string,size:number,start:number,sort:string[],selection?:readonly Field[])=>Promise<any[]>;
/** One page plus a one-record lookahead. No unbounded requests; discard the sentinel.
 * Offset pagination is not a snapshot. Detect duplicate identities and require refresh on drift. */
export class BoardPager {
 readonly sort:string[]; readonly pageSize:number;readonly maxRows:number;readonly streams:PageStream[];
 rows:any[]=[];private ids=new Set<string>();private reading=false;
 constructor(private board:KanbanConfiguration,p:BoardPreferences|undefined,streams:PageStream[],private read:PageReader,private signal:AbortSignal){this.sort=pagingSort(board,p);this.pageSize=columnPageSize(p?.initialCards);this.maxRows=board.dataset.maxRows;this.streams=streams;}
 get atLimit(){return this.rows.length>=this.maxRows;}
 get more(){return this.streams.some(x=>x.more);}
 get discovery(){return this.streams[0]?.key==='discovery';}
 suffix(column?:string,section?:string){const streams=this.streams.filter(x=>this.discovery||(column===undefined||x.column===column)&&(section===undefined||x.section===section));if(this.discovery&&(column!==undefined||section!==undefined)&&streams.some(x=>x.more))return '?';return streams.some(x=>x.checked&&x.more)?'+':streams.some(x=>!x.checked)?'?':'';}
 private check(){if(this.signal.aborted)throw Error('Request cancelled');}
 private identity(row:any){const id=keyOf(fieldValue(row,this.board.dataset.recordIdField??379));if(!id)this.drift();return id;}
 private drift():never{throw Error('Paged selection changed on server; refresh board');}
 /** Prevent racing cursors or overcommitting the shared memory budget. */
 private async exclusive<T>(work:()=>Promise<T>):Promise<T>{
  this.check();if(this.reading)throw Error('A page read is already in progress');this.reading=true;
  try{return await work();}finally{this.reading=false;}
 }
 private async fetch(stream:PageStream,limit:number){
  this.check();const rows:any[]=[];const cap=Math.min(100,this.board.dataset.pageSize);let more=false;let nextId:string|undefined;
  // Offset reads are not snapshots. Verify the last committed identity and
  // previous lookahead before advancing. Detect common insert/delete drift
  // even when the new page contains no duplicate. Use only the identity field.
  if(stream.offset>0){
   const anchor=await this.read(stream.qualification,1,stream.offset-1,this.sort,[this.board.dataset.recordIdField??379]);this.check();
   if(!Array.isArray(anchor)||anchor.length!==1||this.identity(anchor[0])!==stream.anchor)this.drift();
  }
  // Respect the developer's transport cap, even when the user requests a larger page.
  while(rows.length<limit){const remaining=limit-rows.length,size=Math.min(cap,remaining+1),data=await this.read(stream.qualification,size,stream.offset+rows.length,this.sort);this.check();
   if(!Array.isArray(data)||data.length>size)throw Error('Invalid native page');
   if(!rows.length&&stream.nextId!==undefined&&(!data.length||this.identity(data[0])!==stream.nextId))this.drift();
   for(const row of data){if(stream.section!==undefined&&this.board.grouping.section&&keyOf(fieldValue(row,this.board.grouping.section.fieldId))!==stream.section||stream.values&&this.board.grouping.column&&!stream.values.includes(keyOf(fieldValue(row,this.board.grouping.column.fieldId))))throw Error('Native page does not match the requested column or section');}
   rows.push(...data.slice(0,remaining));if(data.length>remaining){more=true;nextId=this.identity(data[remaining]);break;}if(data.length<size)return {stream,rows,more:false,nextId:undefined};
  }
  if(rows.length===limit&&!more){const tail=await this.read(stream.qualification,1,stream.offset+limit,this.sort,[this.board.dataset.recordIdField??379]);this.check();if(!Array.isArray(tail)||tail.length>1)throw Error('Invalid native lookahead');more=tail.length===1;if(more)nextId=this.identity(tail[0]);}
  return {stream,rows,more,nextId};
 }
 private commit(pages:Awaited<ReturnType<BoardPager['fetch']>>[]){this.check();const additions=pages.flatMap(p=>p.rows);const next=new Set<string>();for(const row of additions){const id=keyOf(fieldValue(row,this.board.dataset.recordIdField??379));if(!id||this.ids.has(id)||next.has(id))throw Error('Paged selection changed on server; refresh board');next.add(id);}if(this.rows.length+additions.length>this.maxRows)throw Error('Technical card limit exceeded');for(const p of pages){p.stream.offset+=p.rows.length;p.stream.count+=p.rows.length;p.stream.more=p.more;p.stream.checked=true;if(p.rows.length)p.stream.anchor=this.identity(p.rows[p.rows.length-1]);p.stream.nextId=p.nextId;}for(const id of next)this.ids.add(id);this.rows=[...this.rows,...additions];return additions;}
 /** Initial page for the requested sections. Other streams remain explicitly unchecked.
  * Reopening an already loaded section does not repeat its initial requests. */
 async initial(sections?:ReadonlySet<string>,previous?:BoardPager){return this.exclusive(async()=>{
  const streams=this.streams.filter(x=>!x.checked&&(!sections||x.section===undefined||sections.has(x.section)));
  for(let i=0;i<streams.length&&!this.atLimit;i+=4){const batch=streams.slice(i,i+4),remaining=this.maxRows-this.rows.length;let left=remaining;const tasks:Promise<Awaited<ReturnType<BoardPager['fetch']>>>[]=[];
   for(let j=0;j<batch.length&&left>0;j++){const stream=batch[j],old=previous?.streams.find(x=>x.key===stream.key&&x.qualification===stream.qualification),target=Math.max(this.pageSize,old?.count??0);const limit=Math.min(target,Math.max(1,Math.floor(left/(streams.length-i-j))),left);left-=limit;tasks.push(this.fetch(stream,limit));}
   // Wait for every in-flight read before releasing the operation lock on failure.
   const settled=await Promise.allSettled(tasks);const failed=settled.find(x=>x.status==='rejected');if(failed?.status==='rejected')throw failed.reason;
   this.commit(settled.map(x=>{if(x.status!=='fulfilled')throw x.reason;return x.value;}));
  }return this.rows;
 });}
 async next(key:string){return this.exclusive(async()=>{const stream=this.streams.find(x=>x.key===key);if(!stream?.more||this.atLimit)return [];return this.commit([await this.fetch(stream,Math.min(this.pageSize,this.maxRows-this.rows.length))]);});}

}
