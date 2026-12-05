/** Temporarily enable both axes on the existing Helix scrollport. No scroll listeners
 * or per-card measurements. Reference-count leases and restore previous inline styles. */
interface Lease {count:number;previous:string;priority:string;value:string;}
const leases=new WeakMap<HTMLElement,Map<string,Lease>>();
function lease(el:HTMLElement,property:string,value:string):()=>void {
 let map=leases.get(el);if(!map){map=new Map();leases.set(el,map);}
 let entry=map.get(property);
 if(entry){entry.count++;}else{
  entry={count:1,previous:el.style.getPropertyValue(property),priority:el.style.getPropertyPriority(property),value};
  map.set(property,entry);el.style.setProperty(property,value,'important');
 }
 return ()=>{if(--entry!.count!==0)return;map!.delete(property);
  if(el.style.getPropertyValue(property)===entry!.value&&el.style.getPropertyPriority(property)==='important'){
   if(entry!.previous)el.style.setProperty(property,entry!.previous,entry!.priority);else el.style.removeProperty(property);
  }
 };
}
const scrollable=(v:string)=>v==='auto'||v==='scroll'||v==='overlay';
const clips=(v:string)=>v==='hidden'||v==='clip';
export function connectNativeScroll(board:HTMLElement):()=>void {
 const doc=board.ownerDocument,win=doc?.defaultView;if(!win||!board.style)return ()=>{};
 const ancestors:HTMLElement[]=[];let owner:HTMLElement|undefined;
 for(let el=board.parentElement;el;el=el.parentElement){
  ancestors.push(el);const css=win.getComputedStyle(el);
  if(scrollable(css.overflowY)){owner=el;break;}
  if(el===doc.documentElement)break;
 }
 // Never unlock a global application scroll lock. An ordinary document already scrolls.
 const releases:(()=>void)[]=[];
 if(owner&&owner!==doc.body&&owner!==doc.documentElement){
  const css=win.getComputedStyle(owner);
  if(clips(css.overflowX)||leases.get(owner)?.has('overflow-x'))releases.push(lease(owner,'overflow-x','auto'));
  for(const el of ancestors){if(el===owner)break;const style=win.getComputedStyle(el);
   // Release only non-scrolling layout wrappers, not meaningful vertical clips.
   if(leases.get(el)?.has('overflow-y')||(clips(style.overflowX)&&!scrollable(style.overflowY)&&el.scrollHeight<=el.clientHeight+1)){releases.push(lease(el,'overflow-x','visible'),lease(el,'overflow-y','visible'));}
  }
 }
 // Mask the owner's padding gutter, not an arbitrary number of pixels above the board.
 const padding=owner&&owner!==doc.documentElement&&owner!==doc.body?Math.max(0,parseFloat(win.getComputedStyle(owner).paddingTop)||0):0;
 board.style.setProperty('--yk-scroll-top-gutter',`${padding}px`);
 return ()=>{board.style.removeProperty('--yk-scroll-top-gutter');for(const release of releases.reverse())release();};
}
