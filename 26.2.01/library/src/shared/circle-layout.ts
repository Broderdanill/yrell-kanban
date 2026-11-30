import {KanbanValue} from './kanban-core';
export interface CircleNode extends KanbanValue {x:number;y:number;width:number}
/** Positions in percent of a square; larger groups use two rings. Above 30, use a grid. */
export function circleNodes(values:readonly KanbanValue[]):CircleNode[]{
 const count=values.length;if(count>30)return values.map(v=>({...v,x:0,y:0,width:0}));
 const outer=count<=12?count:Math.ceil(count*2/3),inner=count-outer;
 return values.map((v,i)=>{const isOuter=i<outer,n=isOuter?outer:inner,j=isOuter?i:i-outer;
  const radius=count<=4?32:count<=8?36:count<=12?40:isOuter?43:24;
  const angle=-Math.PI/2+2*Math.PI*j/n+(isOuter?0:Math.PI/n);
  return {...v,x:50+radius*Math.cos(angle),y:50+radius*Math.sin(angle),width:count<=4?24:count<=8?18:count<=12?15:12};});
}
export function selectedCircleGroup(columns:readonly KanbanValue[],selected:string|null):KanbanValue|undefined{
 return columns.find(c=>c.key===selected)??columns.find(c=>c.key!=='')??columns[0];
}
