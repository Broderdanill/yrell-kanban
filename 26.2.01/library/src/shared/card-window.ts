/** Presentation-only pagination. Never use a render window as a qualification or permission boundary. */
export function initialCellBudgets(cells:ReadonlyMap<string,ReadonlyMap<string,readonly unknown[]>>,limit:number):Map<string,number>{
 const sizes:{key:string;size:number}[]=[];
 for(const [lane,cols] of cells)for(const [col,rows] of cols)if(rows.length)sizes.push({key:cellWindowKey(lane,col),size:rows.length});
 const out=new Map<string,number>();let remaining=Math.max(0,Math.floor(limit));let active=sizes;
 // Fair distribution: a small column does not waste its share of the initial budget.
 while(remaining&&active.length){const share=Math.max(1,Math.floor(remaining/active.length));const next:typeof sizes=[];for(const c of active){const old=out.get(c.key)||0;const added=Math.min(c.size-old,share,remaining);out.set(c.key,old+added);remaining-=added;if(old+added<c.size)next.push(c);}active=next;}
 return out;
}
export function cellWindowKey(lane:string,col:string){return JSON.stringify([lane,col]);}
export function validInitialCards(value:unknown):value is number{return typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=5000;}
