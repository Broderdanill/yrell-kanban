import {Field,KanbanConfiguration,fieldValue,keyOf} from './kanban-core';
import type {BoardArea} from './board-area';
import {avatarSource} from './card-presentation';
import {resolveContext} from './context-values';
import type {LookupReader} from './related-values';
export const AVATAR_RECORD='com.yrell.kanban.lib:YK User Avatar';
export const AVATAR_FIELDS={id:379,login:2,image:536870917} as const;
export interface AvatarMapping {record:string;recordId:1|379;primaryField:number;loginField:number;imageField:number;qualification?:string}
export function avatarMapping(a:BoardArea|undefined,assignee:Field|null):AvatarMapping|undefined{if(!a||assignee===null)return;const field=a.myAssigneeField??assignee;return a.avatarLookup===false?undefined:a.avatarLookup??(typeof field==='number'&&a.defaultBoard.dataset.adapter==='HELIX_RECORD'?{record:AVATAR_RECORD,recordId:379,primaryField:field,loginField:2,imageField:536870917}:undefined);}
export function assertAvatarMapping(a:BoardArea,m:AvatarMapping){if(!m||typeof m.record!=='string'||!m.record.trim()||m.record.length>255||![1,379].includes(m.recordId)||![m.primaryField,m.loginField,m.imageField].every(x=>Number.isSafeInteger(x)&&x>0)||m.loginField===m.imageField||!a.fields.some(f=>f.id===m.primaryField&&!f.avatar&&!f.numeric&&!f.boolean)||m.qualification!==undefined&&(typeof m.qualification!=='string'||m.qualification.length>10000))throw Error('Invalid avatar lookup mapping');if(m.record===AVATAR_RECORD&&(m.recordId!==379||m.loginField!==2||m.imageField!==536870917))throw Error('Invalid built-in avatar mapping');}
const safeKey=(v:string)=>!!v&&v.length<=254&&!/["\\\x00-\x1f\x7f]/.test(v);
export function avatarQuery(m:AvatarMapping,keys:string[],contexts:Map<string,unknown>,own=false):KanbanConfiguration{if(!own&&(!keys.length||keys.length>20||keys.some(k=>!safeKey(k))))throw Error('Invalid avatar keys');const selection=own?"'2' = $USER$":keys.map(k=>`'${m.loginField}' = "${k}"`).join(' OR ');const base=resolveContext(m.qualification,contexts);return {schemaVersion:1,boardKey:'avatars',name:'Avatars',dataset:{adapter:'HELIX_RECORD',recordDefinition:m.record,recordIdField:m.recordId,idFieldId:m.recordId,titleFieldId:m.recordId,pageSize:40,maxRows:40,qualification:base?`(${base}) AND (${selection})`:selection},grouping:{column:null,swimlane:null},card:{badges:[]},move:{enabled:false,type:'none',fieldId:null},filters:{searchFieldIds:[]},additionalFields:[m.loginField,m.imageField],readOnly:true};}
export function ownAvatarMapping():AvatarMapping{return {record:AVATAR_RECORD,recordId:379,primaryField:2,loginField:2,imageField:536870917};}
export function avatarImage(v:unknown){return typeof v==='string'&&v.length<=160000?avatarSource(v):null;}
/** Per-component cache, bounded; missing images cached too. Failed requests are not cached. */
export class AvatarCache{
 private values=new Map<string,{src:string|null,until:number}>();private signature='';private epoch=0;
 clear(){this.values.clear();this.signature='';this.epoch++;}
 async load(m:AvatarMapping,rows:any[],read:LookupReader,s:AbortSignal,contexts:Map<string,unknown>,now=Date.now()):Promise<Map<string,string|null>>{
 const sig=JSON.stringify([m,resolveContext(m.qualification,contexts)]);if(sig!==this.signature){this.clear();this.signature=sig;}const epoch=this.epoch;
 const keys=[...new Set(rows.map(r=>keyOf(fieldValue(r,m.primaryField))).filter(safeKey))].slice(0,200);const wanted=keys.filter(k=>(this.values.get(k)?.until??0)<=now);const result=new Map<string,string|null>();
 for(let i=0;i<wanted.length;i+=20){if(s.aborted||epoch!==this.epoch)return new Map();const part=wanted.slice(i,i+20),rows=await read(avatarQuery(m,part,contexts),s);if(s.aborted||epoch!==this.epoch)return new Map();const byKey=new Map<string,string|null>();for(const r of rows){const key=keyOf(fieldValue(r,m.loginField));if(part.includes(key))byKey.set(key,byKey.has(key)?null:avatarImage(fieldValue(r,m.imageField)));}for(const key of part){this.values.delete(key);this.values.set(key,{src:byKey.get(key)??null,until:now+120000});}}
 while(this.values.size>200)this.values.delete(this.values.keys().next().value!);for(const k of keys){const v=this.values.get(k);if(v&&v.until>now)result.set(k,v.src);}return result;
 }
}
export async function resizeAvatar(file:File):Promise<string>{if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024||!file.size)throw Error('Choose a PNG, JPEG or WebP image up to 5 MB');const img=await createImageBitmap(file);try{const side=Math.min(img.width,img.height);if(!side||img.width*img.height>25000000)throw Error('Image dimensions too large');const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');if(!ctx)throw Error('Image processing unavailable');ctx.fillStyle='#eeeeee';ctx.fillRect(0,0,128,128);ctx.drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,128,128);const data=c.toDataURL('image/jpeg',.84);if(!avatarImage(data))throw Error('Invalid avatar image');return data;}finally{img.close();}}
