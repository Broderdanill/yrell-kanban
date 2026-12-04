import {KanbanValue} from './kanban-core';
export interface ScopePair {key:string;scope:string;label?:string;order?:number}
export interface ValueGroup {key:string;label:string;values:KanbanValue[]}
/** Scope membership is authoritative; never infer context from names or numeric prefixes. */
export function scopedSettingsGroups(values:KanbanValue[],pairs:ScopePair[]|undefined,scopes:KanbanValue[],selected:string[],unscopedLabel:string):ValueGroup[]{
 if(!pairs)return [{key:'',label:'',values}];
 const active=scopes.filter(s=>!selected.length||selected.includes(s.key));
 const byScope=new Map<string,Map<string,ScopePair>>();for(const p of pairs){const keys=byScope.get(p.scope)??new Map<string,ScopePair>();keys.set(p.key,p);byScope.set(p.scope,keys);}
 const groups=active.map(s=>({key:s.key,label:s.label,values:values.filter(v=>byScope.get(s.key)?.has(v.key)).sort((a,b)=>(byScope.get(s.key)?.get(a.key)?.order??0)-(byScope.get(s.key)?.get(b.key)?.order??0)).map(v=>({...v,label:byScope.get(s.key)?.get(v.key)?.label??v.label}))}));
 // A missing relationship is not an implicit permission to use a value in every scope.
 if(!scopes.length&&pairs.length)return [{key:'',label:unscopedLabel,values:[]}];
 return groups;
}
export function scopedFilterChoices(values:KanbanValue[],pairs:ScopePair[]|undefined,scopes:KanbanValue[],selected:string[]):KanbanValue[]{
 const groups=scopedSettingsGroups(values,pairs,scopes,selected,'');
 const names=new Map<string,string[]>(),statusNames=new Map<string,Set<string>>();for(const g of groups)for(const v of g.values){const labels=names.get(v.key)??[];if(g.label&&!labels.includes(g.label))labels.push(g.label);names.set(v.key,labels);const namesForId=statusNames.get(v.key)??new Set<string>();namesForId.add(v.label);statusNames.set(v.key,namesForId);}
 const available=pairs?values.filter(v=>names.has(v.key)).map(v=>{const labels=statusNames.get(v.key);return labels?.size===1?{...v,label:[...labels][0]}:v;}):values;
 const counts=new Map<string,number>(),duplicateInGroup=new Set<string>();for(const v of available)counts.set(v.label,(counts.get(v.label)??0)+1);for(const g of groups){const seen=new Set<string>();for(const v of g.values){if(seen.has(v.label))duplicateInGroup.add(v.label);seen.add(v.label);}}
 return available.map(v=>{const context=names.get(v.key)?.join(', ');return {...v,label:context&&(selected.length!==1||counts.get(v.label)!>1)?`${v.label} — ${context}${counts.get(v.label)!>1&&duplicateInGroup.has(v.label)?` (${v.key})`:''}`:counts.get(v.label)!>1?`${v.label} (${v.key})`:v.label};});
}
export function visibleGroupsValid(groups:ValueGroup[],hidden:(key:string)=>boolean):boolean{return groups.length>0&&groups.every(g=>g.values.some(v=>!hidden(v.key)));}

/** Number of controls that fit one line, independent of selected state. */
export function firstFilterRow(widths:number[],width:number,gap:number,reserve:number):number{if(!widths.length)return 0;const sum=widths.reduce((n,w)=>n+w,0)+gap*(widths.length-1);if(sum<=width)return widths.length;let n=0,used=0;const available=Math.max(0,width-reserve);for(const w of widths){const next=used+(n?gap:0)+w;if(next>available)break;used=next;n++;}return n;}
