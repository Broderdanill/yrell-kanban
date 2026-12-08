import {Field,fieldValue,keyOf} from './kanban-core';
export interface CardAppearance {label:Field|null;color:Field|null;assignee:Field|null;avatar:Field|null;colors?:{value:string;color:string;match?:'exact'|'prefix';field?:Field}[];showLink?:boolean;showEdge?:boolean;coloredLabels?:boolean;showPriority?:boolean;titleMaxLength?:number}
export const emptyAppearance=():CardAppearance=>({label:null,color:null,assignee:null,avatar:null,showLink:true});
export const DEFAULT_TITLE_LENGTH=120;
export function validTitleLength(v:unknown):v is number{return typeof v==='number'&&Number.isInteger(v)&&(v===0||(v>=10&&v<=2000));}
export function titleLength(override?:number,defaultValue?:number):number{return validTitleLength(override)?override:validTitleLength(defaultValue)?defaultValue:DEFAULT_TITLE_LENGTH;}
/** Presentation only: retain the entire source value for filters and selection. */
export function truncateTitle(value:string,limit:number):string{if(!validTitleLength(limit)||limit===0)return value;if(value.length<=limit)return value;const chars=Array.from(value);return chars.length<=limit?value:chars.slice(0,limit-1).join('').trimEnd()+'…';}
export function validColor(s:unknown):s is string{return typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s);}
const palette=['#0c66e4','#00875a','#6554c0','#b65c02','#ae2e24','#006c80','#44546f'];
export function colorFor(value:unknown,rules:CardAppearance['colors']=[]):string|null{const k=keyOf(value);if(!k)return null;const rule=matchingRule(k,rules);if(rule&&validColor(rule.color))return rule.color;let h=0;for(const c of k)h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;return palette[h%palette.length];}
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

/** Old unscoped rules apply only to the selected card color field. */
export function rulesForField(a:CardAppearance,field:Field|null):NonNullable<CardAppearance['colors']>{return (a.colors||[]).filter(r=>r.field===field||(r.field===undefined&&a.color===field));}
/** Choose the higher contrast foreground (WCAG relative luminance). */
export function contrastingText(color:string|null):string|null{if(!validColor(color))return null;const [r,g,b]=[1,3,5].map(i=>{const v=parseInt(color.slice(i,i+2),16)/255;return v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4;});return 0.2126*r+0.7152*g+0.0722*b>0.179?'#000000':'#ffffff';}
/** Stable color for the full assignee identity, not initials. Finite colors can collide. */
export function assigneeColor(identity:unknown):string|null{const k=keyOf(identity).trim();if(!k)return null;let h=2166136261;for(const c of k)h=Math.imul(h^c.codePointAt(0)!,16777619)>>>0;const colors=['#5b7085','#55786e','#77698c','#8a6c58','#806277','#61734e','#526c94','#826d42','#596b70','#875e59','#586782','#6f7152'];return colors[h%colors.length];}

/** Priority mapping is owned by the area; no assumptions about application field names. */
export const priorityPaths={highest:'M5 12l7-7 7 7 M5 19l7-7 7 7',high:'M5 15l7-7 7 7',medium:'M5 9h14 M5 15h14',low:'M5 9l7 7 7-7',lowest:'M5 5l7 7 7-7 M5 12l7 7 7-7'} as const;
export type PriorityIcon=keyof typeof priorityPaths;
export interface PriorityRule {value:string;match:'exact'|'prefix';icon:PriorityIcon;color:string}
export interface PriorityMapping {field:Field;matchAgainst:'value'|'label';rules:PriorityRule[]}
export const defaultPriorityRules=():PriorityRule[]=>[
 {value:'Kritisk',match:'exact',icon:'highest',color:'#a63d40'},
 {value:'Hög',match:'exact',icon:'high',color:'#a15e32'},
 {value:'Normal',match:'exact',icon:'medium',color:'#687482'},
 {value:'Låg',match:'exact',icon:'low',color:'#47769a'},
 {value:'Mycket låg',match:'exact',icon:'lowest',color:'#47769a'}];
export function priorityFor(mapping:PriorityMapping|undefined,raw:unknown,label:string){if(!mapping)return null;const value=mapping.matchAgainst==='label'?label:keyOf(raw);if(!value)return null;const rule=matchingRule(value,mapping.rules);return rule?{path:priorityPaths[rule.icon],color:rule.color,label:label||value}:null;}
export function matchingRule<T extends {value:string;match?:'exact'|'prefix'}>(value:string,rules:readonly T[]):T|undefined{let prefix:T|undefined;for(const rule of rules){if(rule.match!=='prefix'&&rule.value===value)return rule;if(rule.match==='prefix'&&rule.value&&value.startsWith(rule.value)&&(!prefix||rule.value.length>prefix.value.length))prefix=rule;}return prefix;}
/** Color is opt-in. Explicit rules remain available for neutral-by-default card edges. */
export function explicitColor(value:unknown,rules:CardAppearance['colors']=[]):string|null{const k=keyOf(value);const r=k?matchingRule(k,rules):undefined;return r&&validColor(r.color)?r.color:null;}
/** Enabling colored labels opts into the stable palette; explicit per-field rules win. */
export function labelAppearanceColor(a:CardAppearance,field:Field,value:unknown):string|null{return a.coloredLabels?colorFor(value,rulesForField(a,field)):null;}
export function visibleCardFields(fields:Field[],a:CardAppearance,column:Field|null|undefined,lane:Field|null|undefined,priority:Field|null,identity?:Field|null):Field[]{return [...new Set(fields)].filter(f=>![a.label,a.assignee,a.avatar,column,lane,priority,...(a.assignee!==null?[identity]:[])].includes(f));}
export function visibleCardLabel(a:CardAppearance,column:Field|null|undefined,lane:Field|null|undefined,priority:Field|null,identity?:Field|null):Field|null{return a.label!==null&&![column,lane,a.assignee,a.avatar,priority,...(a.assignee!==null?[identity]:[])].includes(a.label)?a.label:null;}

/** Per-board presentation of a selected extra field. Missing settings keep the legacy neutral badge. */
export type ExtraFieldMode='badge'|'text'|'field'|'tags';
export interface ExtraFieldDisplay {field:Field;mode:ExtraFieldMode;label?:string}
export function extraFieldDisplay(field:Field,defaultLabel:string,settings:readonly ExtraFieldDisplay[]|undefined){const config=settings?.find(x=>x.field===field);return {mode:config?.mode??'badge',label:config?.label?.trim()||defaultLabel};}

/** Presentation only. Preserve case and order, ignore empty tokens and exact duplicates.
 * Bound the number of DOM elements while exposing the total unique count. */
export const MAX_VISIBLE_TAGS=20;
export function splitCardTags(value:string):{tags:string[];remaining:number}{
 const seen=new Set<string>(),tags:string[]=[];
 for(const part of value.split(';')){const tag=part.trim();if(!tag||seen.has(tag))continue;seen.add(tag);if(tags.length<MAX_VISIBLE_TAGS)tags.push(tag);}
 return {tags,remaining:seen.size-tags.length};
}
