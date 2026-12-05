import type {Field,KanbanValue} from './kanban-core';
export type SectionView='sections'|'tabs';
export interface SectionNavigation {field:Field;view:SectionView;active?:string}
export function activeSection<T extends KanbanValue>(sections:readonly T[],wanted:string|undefined):T|undefined{return sections.find(s=>s.key===wanted)??sections[0];}
/** Keep source order, reserve a visible slot for the active type, never discard an overflow option. */
export function sectionTabPartition<T extends KanbanValue>(sections:readonly T[],active:string|undefined,max:number):{visible:T[];hidden:T[]}{
 const size=Math.max(1,Math.floor(max)),chosen=new Set(sections.slice(0,size).map(s=>s.key));
 if(active!==undefined&&sections.some(s=>s.key===active)&&!chosen.has(active)){chosen.delete(sections[Math.min(size,sections.length)-1].key);chosen.add(active);}
 return {visible:sections.filter(s=>chosen.has(s.key)),hidden:sections.filter(s=>!chosen.has(s.key))};
}
const validField=(v:unknown):v is Field=>typeof v==='string'&&v.length>0&&v.length<=200||typeof v==='number'&&Number.isSafeInteger(v)&&v>0;
const validKey=(v:unknown):v is string=>typeof v==='string'&&v.length<=500;
export function validSectionNavigation(v:any):SectionNavigation|undefined{
 if(!v||!validField(v.field)||!['sections','tabs'].includes(v.view))return undefined;
 return {field:v.field,view:v.view,...(validKey(v.active)?{active:v.active}:{})};
}
/** Local display preference only; never used as a permission or query source. Bounded and scoped by caller. */
export function decodeSectionNavigation(raw:string|null):Map<string,SectionNavigation>{const out=new Map<string,SectionNavigation>();try{const list=JSON.parse(raw||'[]');if(Array.isArray(list))for(const item of list.slice(-50)){if(!Array.isArray(item)||!validKey(item[0]))continue;const value=validSectionNavigation(item[1]);if(value)out.set(item[0],value);}}catch{/* malformed browser preference */}return out;}
export function encodeSectionNavigation(raw:string|null,board:string,value:SectionNavigation):string{const map=decodeSectionNavigation(raw);map.delete(board);map.set(board,value);return JSON.stringify([...map].slice(-50));}
