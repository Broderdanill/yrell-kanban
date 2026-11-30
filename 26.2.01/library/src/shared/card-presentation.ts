import {Field,fieldValue,keyOf} from './kanban-core';
export interface CardAppearance {label:Field|null;color:Field|null;assignee:Field|null;avatar:Field|null;colors?:{value:string;color:string}[];showLink?:boolean;titleMaxLength?:number}
export const emptyAppearance=():CardAppearance=>({label:null,color:null,assignee:null,avatar:null,showLink:true});
export const DEFAULT_TITLE_LENGTH=120;
export function validTitleLength(v:unknown):v is number{return typeof v==='number'&&Number.isInteger(v)&&(v===0||(v>=10&&v<=2000));}
export function titleLength(override?:number,defaultValue?:number):number{return validTitleLength(override)?override:validTitleLength(defaultValue)?defaultValue:DEFAULT_TITLE_LENGTH;}
/** Presentation only: retain the entire source value for filters and selection. */
export function truncateTitle(value:string,limit:number):string{if(!validTitleLength(limit)||limit===0)return value;const chars=Array.from(value);return chars.length<=limit?value:chars.slice(0,limit-1).join('').trimEnd()+'…';}
export function validColor(s:unknown):s is string{return typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s);}
const palette=['#0c66e4','#00875a','#6554c0','#b65c02','#ae2e24','#006c80','#44546f'];
export function colorFor(value:unknown,rules:CardAppearance['colors']=[]):string|null{const k=keyOf(value);if(!k)return null;const rule=rules.find(r=>r.value===k);if(rule&&validColor(rule.color))return rule.color;let h=0;for(const c of k)h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;return palette[h%palette.length];}
export function initials(name:unknown):string{return keyOf(name).trim().split(/\s+/).filter(Boolean).slice(0,2).map(s=>Array.from(s)[0]).join('').toUpperCase()||'?';}
/** Inline raster images only. Reject SVG, external URLs, HTML and oversized payloads. */
export function avatarSource(value:unknown):string|null{
 if(typeof value!=='string'||value.length>350000)return null;
 const m=/^data:image\/(png|jpeg|gif|webp);base64,(.*)$/i.exec(value);const payload=(m?m[2]:value).replace(/\s/g,'');
 if(!payload||payload.length>349528||payload.length%4!==0||! /^[A-Za-z0-9+/]+={0,2}$/.test(payload))return null;
 let prefix:string;try{prefix=atob(payload.slice(0,24));}catch{return null;}
 const mime=prefix.startsWith('\x89PNG\r\n\x1a\n')?'png':prefix.startsWith('\xff\xd8\xff')?'jpeg':/^GIF8[79]a/.test(prefix)?'gif':prefix.startsWith('RIFF')&&prefix.slice(8,12)==='WEBP'?'webp':null;
 if(!mime||(m&&m[1].toLowerCase()!==mime))return null;return `data:image/${mime};base64,${payload}`;
}
/** Field placeholders are read-only and resolved from the current authorized row. */
export function linkField(token:string,native:boolean):Field|null{
 if(token==='requestId')return native?1:null;
 if(!token.startsWith('field:'))return null;
 const raw=token.slice(6);
 if(native)return /^[1-9]\d*$/.test(raw)&&Number.isSafeInteger(Number(raw))?Number(raw):null;
 return /^[A-Za-z0-9_ .-]{1,160}$/.test(raw)&&raw.trim()===raw&&!raw.split('.').some(k=>['__proto__','constructor','prototype'].includes(k))?raw:null;
}
export function linkFields(template:string|undefined,native:boolean):Field[]{
 const fields:Field[]=[];for(const m of (template||'').matchAll(/\{([^{}]+)\}/g)){if(m[1]==='id'||m[1]==='recordId')continue;const f=linkField(m[1],native);if(f===null)throw Error('Invalid URL placeholder: '+m[1]);fields.push(f);}
 return [...new Set(fields)];
}
/** Trusted developer template only; encoded scalar values, static authority, no unsafe schemes. */
export function cardLink(template:string|undefined,key:unknown,recordId:unknown,base:string,resolve?:(token:string)=>unknown):string|null{
 if(!template||template.length>2048||/[\x00-\x20\x7f\\]/.test(template)||template.startsWith('//'))return null;
 const tokenPattern=/\{([^{}]+)\}/g;const matches=[...template.matchAll(tokenPattern)];
 if(/[{}]/.test(template.replace(tokenPattern,'')))return null;
 const authority=/^https?:\/\/([^/?#]*)/i.exec(template);if(authority&&/[{}]/.test(authority[1]))return null;
 // Reject noncanonical absolute schemes and a variable scheme/authority.
 if(/^[A-Za-z][A-Za-z0-9+.-]*:/.test(template)&&!authority)return null;
 if(!matches.length&&(!['string','number','boolean'].includes(typeof key)||key===''||!/[=/#?&-]$/.test(template)))return null;
 try{
  let invalid=false;
  const raw=matches.length?template.replace(tokenPattern,(_,k:string)=>{const v=k==='id'?key:k==='recordId'?recordId:resolve?.(k);if(v===null||v===undefined||!['string','number','boolean'].includes(typeof v)||(typeof v==='number'&&!Number.isFinite(v))||String(v)===''||String(v).length>2048||['.','..'].includes(String(v))){invalid=true;return '';}return encodeURIComponent(String(v));}):template+encodeURIComponent(String(key));
  if(invalid||raw.length>8192||raw.startsWith('//'))return null;
  const u=new URL(raw,base),probe=new URL(matches.length?template.replace(tokenPattern,'yk-value'):template+'yk-value',base);
  if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.origin!==probe.origin)return null;
  return u.href;
 }catch{return null;}
}
export function appearanceValue(row:any,field:Field|null|undefined):string{return field==null?'':keyOf(fieldValue(row,field));}
