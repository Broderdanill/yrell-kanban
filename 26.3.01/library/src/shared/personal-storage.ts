import {ColorMode,colorMode} from './area-theme';
import {PersonalBoards,readPersonal,emptyPersonal,refreshSeconds} from './personal-boards';
import {Field} from './kanban-core';
import {ManualOrder,decodeOrder} from './manual-order';
import type {SectionView} from './section-navigation';
export const PERSONAL_FIELDS={id:379,owner:2,scope:536870913,json:536870917} as const;
export interface ViewPreference {quick:string[];lanes:string[];laneField?:Field;sectionField?:Field;sections?:string[];sectionView?:SectionView;activeSection?:string;mine:boolean;manualOrder?:ManualOrder}
export interface PersonalSettings extends PersonalBoards {version:1;theme?:ColorMode;width:number;max:string;auto:number;views:[string,ViewPreference][]}
export const defaultSettings=():PersonalSettings=>({...emptyPersonal(),version:1,theme:'light',width:230,max:'1fr',auto:0,views:[]});
export const validWidth=(v:unknown)=>[150,170,190,230,300].includes(Number(v))?Number(v):230;
export const validMax=(v:unknown)=>typeof v==='string'&&['1fr','340px','440px'].includes(v)?v:'1fr';
const strings=(v:unknown,limit:number)=>Array.isArray(v)?[...new Set(v.filter((s):s is string=>typeof s==='string'&&s.length<=500))].slice(0,limit):[];
export function decodeSettings(raw:string):PersonalSettings{const v=JSON.parse(raw);if(!v||v.version!==1)throw Error('Unsupported personal preferences version');const views:PersonalSettings['views']=[];if(Array.isArray(v.views))for(const x of v.views.slice(-50)){if(!Array.isArray(x)||typeof x[0]!=='string'||x[0].length>200||!x[1]||typeof x[1]!=='object')continue;const p=x[1];views.push([x[0],{quick:strings(p.quick,100),lanes:strings(p.lanes,100),laneField:typeof p.laneField==='string'||typeof p.laneField==='number'?p.laneField:undefined,mine:p.mine===true,...(typeof p.sectionField==='number'||typeof p.sectionField==='string'?{sectionField:p.sectionField,sections:strings(p.sections,100),...(p.sectionView==='tabs'||p.sectionView==='sections'?{sectionView:p.sectionView}:{}),...(typeof p.activeSection==='string'&&p.activeSection.length<=500?{activeSection:p.activeSection}:{})}:{}),...(p.manualOrder!==undefined?{manualOrder:decodeOrder(p.manualOrder)}:{})}]);}return {...readPersonal(raw),version:1,theme:colorMode(v.theme),width:validWidth(v.width),max:validMax(v.max),auto:refreshSeconds(v.auto),views};}
export function preferenceScope(store:string,area:string):string{const scope=encodeURIComponent(store)+'|'+encodeURIComponent(area);if(!store||!area||scope.length>500)throw Error('Invalid preference scope');return scope;}
export function preferenceQuery(scope:string):string{if(!/^[A-Za-z0-9_.!~*'()%|:-]+$/.test(scope)||scope.includes('"'))throw Error('Invalid preference scope');return `'2' = $USER$ AND '${PERSONAL_FIELDS.scope}' = "${scope}"`;}
export type PreferenceEdit=(p:PersonalSettings)=>PersonalSettings;
export interface PreferenceRow {id:string;owner:string;scope:string;raw:string}
export interface PreferencePort {list():Promise<PreferenceRow[]>;save(previous:PreferenceRow|null,raw:string):Promise<void>}
/** Serial caller queue; reread on every edit to avoid overwriting unrelated choices from another tab. No automatic retry on uncertain writes. */
export class PersonalRecordStore {
 private currentOwner?:string;
 /** Owner from the existing permission-scoped preference read; no extra request. */
 get owner(){return this.currentOwner;}
 constructor(private readonly port:PreferencePort,private readonly scope:string){}
 private async row(){const rows=await this.port.list();if(rows.length>1)throw Error('Duplicate personal preference records');const r=rows[0];if(r&&(!r.id||!r.owner||r.scope!==this.scope))throw Error('Invalid preference record identity');this.currentOwner=r?.owner;return r||null;}
 async load(){const r=await this.row();return r?decodeSettings(r.raw):defaultSettings();}
 async change(edit:PreferenceEdit){const r=await this.row();const base=r?decodeSettings(r.raw):defaultSettings();const raw=JSON.stringify(edit(base));if(raw.length>120000)throw Error('Personal preference limit exceeded');const normalized=decodeSettings(raw);const serialized=JSON.stringify(normalized);if(JSON.stringify(base)===serialized)return base;await this.port.save(r,serialized);const confirmed=await this.row();if(!confirmed||confirmed.raw!==serialized||(r&&(confirmed.id!==r.id||confirmed.owner!==r.owner)))throw Error('Personal preference write not confirmed');return normalized;}
}

/** Shape only; cannot certify RLS, record-level access or submitter mode from client metadata. */
export function personalStorageIssues(def:any):string[]{if(!Array.isArray(def?.fieldDefinitions))return ['Missing fieldDefinitions'];return [1,2,8,379,PERSONAL_FIELDS.scope,PERSONAL_FIELDS.json].flatMap(id=>{const f=def.fieldDefinitions.find((x:any)=>Number(x?.id)===id);return !f?[`Field ${id} missing`]:String(f.resourceType||'').split('.').pop()!=='CharacterFieldDefinition'?[`Field ${id} must be Character`]:[];});}
