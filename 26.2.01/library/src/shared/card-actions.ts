import type {BoardArea} from './board-area';
import {compileQualification} from './qualification';
import {resolveContext} from './context-values';
import {cardLink} from './card-presentation';
import {fieldValue,keyOf} from './kanban-core';
export interface CardAction {label:string;qualification:string;link?:string}
export const MAX_CARD_ACTIONS=12;
export function assertCardActions(area:BoardArea,actions:unknown):asserts actions is CardAction[]{
 if(!Array.isArray(actions)||actions.length>MAX_CARD_ACTIONS||area.defaultBoard.dataset.adapter!=='HELIX_RECORD')throw Error('Invalid card actions');
 const labels=new Set<string>();
 for(const a of actions){if(!a||typeof a.label!=='string'||!a.label.trim()||a.label.length>80||labels.has(a.label.trim().toLowerCase())||typeof a.qualification!=='string')throw Error('Invalid or duplicate card action name');labels.add(a.label.trim().toLowerCase());
  if(a.qualification.trim())compileQualification(area,a.qualification);
  if(a.link!==undefined&&(typeof a.link!=='string'||a.link.trim()!==a.link||!a.link||[...a.link.matchAll(/\{([^{}]+)\}/g)].some(m=>!['id','recordId'].includes(m[1]))||!cardLink(a.link,'sample','sample','https://example.invalid/helix/index.html')))throw Error('Invalid card action link: '+a.label);
 }
}
/** Always bind the native identity of this card, not the displayed case number. */
export function cardActionQualification(area:BoardArea,action:CardAction,row:any,contexts:Map<string,unknown>):string{
 const id=area.defaultBoard.dataset.recordIdField??379;const value=fieldValue(row,id);if(typeof id!=='number'||!Number.isSafeInteger(id)||id<=0||typeof value!=='string'||!value.trim()||value.length>255||/["\\\x00-\x1f\x7f]/.test(value))throw Error('Invalid card action record identity');
 const clause=`'${id}' = "${value}"`;const q=action.qualification.trim()?resolveContext(compileQualification(area,action.qualification),contexts):'';
 return q?`(${clause}) AND (${q})`:clause;
}
export function actionMatches(rows:any[],identity:number,expected:string):boolean{if(!Array.isArray(rows)||rows.length>1)throw Error('Invalid card action query result');return rows.length===1&&keyOf(fieldValue(rows[0],identity))===expected;}
/** A configured assignee must have a real nonblank identity. Image-only layouts can still show a valid image. */
export function hasCardAvatar(assignee:unknown,assigneeConfigured:boolean,image:unknown):boolean{return assigneeConfigured?(['string','number'].includes(typeof assignee)&&keyOf(assignee).trim()!==''):!!image;}
