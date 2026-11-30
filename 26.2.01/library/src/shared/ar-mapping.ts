import {BoardArea,assertArea} from './board-area';
import {KanbanValue,Field} from './kanban-core';
import {MappingRole,roles} from './native-mapping';
export interface ArField {id:number;name:string;type:string;writable:boolean;values:KanbanValue[]}
const clone=<T>(v:T):T=>JSON.parse(JSON.stringify(v));
export function arMetadata(raw:unknown):ArField[]{
 if(!Array.isArray(raw))throw Error('AR field metadata must be an array');
 const out:ArField[]=[];for(const f of raw){if(!f||!Number.isSafeInteger(f.id)||f.id<=0||typeof f.name!=='string'||!f.name.trim()||/[(),]/.test(f.name)||['__proto__','constructor','prototype'].includes(f.name)||!['CHAR','ENUM','INTEGER','REAL','DECIMAL','TIME','DATE','TIME_OF_DAY'].includes(f.datatype))continue;
 const values:KanbanValue[]=f.datatype==='ENUM'&&Array.isArray(f.limit?.selection_values)?f.limit.selection_values.filter((v:any)=>typeof v?.name==='string'&&v.name.trim()).map((v:any)=>({key:v.name,label:v.name,value:v.name})):[];
 if(out.some(x=>x.name===f.name||x.id===f.id))throw Error('Ambiguous AR field metadata');
 out.push({id:f.id,name:f.name,type:f.datatype,writable:![1,2,3,5,6].includes(f.id)&&f.field_option!=='SYSTEM'&&['CHAR','ENUM','INTEGER','REAL','DECIMAL'].includes(f.datatype),values});}
 if(!out.length)throw Error('No supported data fields returned');return out.sort((a,b)=>a.name.localeCompare(b.name));
}
export function newArArea(form:string,key:string):BoardArea{
 if(!form.trim()||['.','..'].includes(form.trim())||/[\u0000-\u001f]/.test(form)||!/^[-A-Za-z0-9_.:]{1,80}$/.test(key))throw Error('Enter a form and unique area key first');
 return {areaKey:key,name:key,fields:[],defaultBoard:{schemaVersion:1,boardKey:'DEFAULT',name:key,dataset:{adapter:'AR_FORM',form:form.trim(),recordIdField:'Request ID',idFieldId:'Request ID',titleFieldId:'Short Description',pageSize:100,maxRows:500},grouping:{column:null,swimlane:null},card:{badges:[]},move:{enabled:false,type:'none',fieldId:null},filters:{searchFieldIds:[]},readOnly:true}};
}
export function arRoleAllowed(f:ArField,r:MappingRole){return r==='write'?f.writable:r==='avatar'?f.type==='CHAR':true;}
export function toggleArRole(a:BoardArea,f:ArField,r:MappingRole,on:boolean){if(on&&!arRoleAllowed(f,r))throw Error('Unsupported field role');let x=a.fields.find(x=>x.id===f.name);if(!x){if(!on)return;x={id:f.name,label:f.name,values:clone(f.values)};a.fields.push(x);}x[r]=on;}
export function arExtraValue(f:ArField,raw:string,clear:boolean){if(!f.writable)throw Error('Field is not writable');if(clear)return null;if(f.type==='ENUM'){if(!f.values.some(v=>v.key===raw))throw Error('Select a valid AR selection value');return raw;}if(['INTEGER','REAL','DECIMAL'].includes(f.type)){if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw.trim()))throw Error('Enter a numeric value');const n=Number(raw);if(!Number.isFinite(n)||(f.type==='INTEGER'&&!Number.isSafeInteger(n)))throw Error('Invalid numeric value');return n;}return raw;}
export function buildArArea(draft:BoardArea,metadata:ArField[],existing:BoardArea|null,refresh=false):BoardArea{
 const a=clone(draft),b=a.defaultBoard,d=b.dataset;if(d.adapter!=='AR_FORM')throw Error('Not an AR area');if(existing&&(existing.areaKey!==a.areaKey||existing.defaultBoard.dataset.form!==d.form||existing.defaultBoard.dataset.adapter!=='AR_FORM'))throw Error('Existing source and area identity are locked');
 const find=(id:Field|null|undefined)=>metadata.find(f=>f.name===id);const req=metadata.find(f=>f.id===1);if(!req)throw Error('Request ID metadata unavailable');if(existing&&(existing.defaultBoard.dataset.recordIdField??existing.defaultBoard.dataset.idFieldId)!==req.name)throw Error('Legacy record identity needs explicit review before editing');d.recordIdField=req.name;
 if(!find(d.idFieldId)||!find(d.titleFieldId))throw Error('Select valid card ID and title');
 for(const [g,r] of [[b.grouping.column,'group'],[b.grouping.swimlane,'lane']] as const){if(!g)continue;const m=find(g.fieldId);if(!m)throw Error('Grouping field missing');let f=a.fields.find(x=>x.id===g.fieldId);if(!f){f={id:m.name,label:m.name,values:clone(m.values)};a.fields.push(f);}f[r]=true;if(refresh||!existing||!g.values.length)g.values=clone(f.values?.length&&!refresh?f.values:m.values);}
 for(const f of a.fields){const m=find(f.id);if(!m)throw Error('Mapped AR field missing: '+f.id);if(refresh&&m.type==='ENUM')f.values=clone(m.values);for(const r of roles)if(f[r]&&!arRoleAllowed(m,r))throw Error('Unsupported role: '+f.label+' '+r);if(f.write&&!f.group&&!f.lane)throw Error('Write requires group or lane role');}
 a.fields=a.fields.filter(f=>roles.some(r=>f[r]));const col=a.fields.find(f=>f.id===b.grouping.column?.fieldId);delete b.laneMoveEnabled;b.move={enabled:!b.readOnly&&!!col?.write,type:!b.readOnly&&col?.write?'fieldUpdate':'none',fieldId:!b.readOnly&&col?.write?col.id:null};
 const appearance={label:null,color:null,assignee:null,avatar:null,...a.defaultAppearance};for(const [k,r] of [['label','labelRole'],['color','colorRole'],['assignee','assignee'],['avatar','avatar']] as const){if(appearance[k]!==null&&!a.fields.some(f=>f.id===appearance[k]&&f[r])){appearance[k]=null;if(k==='color')delete (appearance as any).colors;}}a.defaultAppearance=appearance;
 b.card.badges=b.card.badges.filter(x=>a.fields.some(f=>f.id===x.fieldId&&f.card&&!f.avatar));for(const f of a.fields)if(f.card&&!f.avatar&&!b.card.badges.some(x=>x.fieldId===f.id)&&b.card.badges.length<8)b.card.badges.push({fieldId:f.id,label:f.label});
 b.filters.searchFieldIds=[...new Set([d.idFieldId,d.titleFieldId,...b.filters.searchFieldIds])];for(const f of b.filters.searchFieldIds)if(!find(f))throw Error('Search field missing: '+f);
 if(b.additionalMoveField){const m=find(b.additionalMoveField.field);if(!m||!m.writable)throw Error('Additional AR field not writable');const val=b.additionalMoveField.value;if(val!==null&&arExtraValue(m,String(val),false)!==val)throw Error('Additional AR field value type mismatch');}
 assertArea(a);return a;
}
