/** Canonical insertion slot between stationary cards. Hysteresis applies only
 * around the immediately adjacent boundary, so fast drags can skip many slots. */
export function insertionSlot(count:number,midpoint:(index:number)=>number,y:number,previous?:number,tolerance=6):number {
 let lo=0,hi=count;while(lo<hi){const mid=(lo+hi)>>>1;if(y<=midpoint(mid))hi=mid;else lo=mid+1;}
 if(previous!==undefined&&previous>=0&&previous<=count){
  if(lo===previous+1&&y<=midpoint(previous)+tolerance)return previous;
  if(lo===previous-1&&y>=midpoint(lo)-tolerance)return previous;
 }
 return lo;
}
/** Find the existing vertical scrollport, including fullscreen and document mode. */
export function findDragScrollport(cell:HTMLElement):HTMLElement|undefined {
 const doc=cell.ownerDocument,win=doc?.defaultView;if(!win)return;
 for(let el=cell.parentElement;el&&el!==doc.body&&el!==doc.documentElement;el=el.parentElement){
  if(/^(auto|scroll|overlay)$/.test(win.getComputedStyle(el).overflowY))return el;
 }
 return doc.scrollingElement as HTMLElement|undefined;
}
export function scrollViewport(owner:HTMLElement):{top:number;bottom:number}{
 const doc=owner.ownerDocument,win=doc.defaultView!;if(owner===doc.scrollingElement)return {top:0,bottom:win.innerHeight};
 const r=owner.getBoundingClientRect(),top=r.top+owner.clientTop;return {top:Math.max(0,top),bottom:Math.min(win.innerHeight,top+owner.clientHeight)};
}
/** Bounded, progressive vertical scrolling near a viewport edge. */
export function dragScrollDelta(y:number,top:number,bottom:number):number {
 if(bottom<=top||y<top||y>bottom)return 0;const zone=Math.min(64,(bottom-top)/3),a=y-top,b=bottom-y;
 if(a<zone)return -Math.max(1,Math.round(18*((zone-a)/zone)**2));
 if(b<zone)return Math.max(1,Math.round(18*((zone-b)/zone)**2));return 0;
}
