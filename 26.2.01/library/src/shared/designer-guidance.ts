import {NativeDraft,NativeField,MappingRole,toggleRole} from './native-mapping';
import type {AreaField} from './board-area';
import {ValueLookup,MembershipSource} from './related-values';
/** Do not replace existing field mappings or grant implicit write permissions. */
export function enableGuidedRole(d:NativeDraft,fields:NativeField[],id:number,role:MappingRole):void{const f=fields.find(x=>x.id===id);if(!f||!f.scalar)throw Error('Primary field not found: '+id);if(role==='write')throw Error('Enable write explicitly in movement settings');toggleRole(d,f,role,true);}
/** Explicitly reuse status definitions; context field still needs to be selected. */
export function copyStatusMembership(l:ValueLookup,primaryContextField:number):MembershipSource{return {record:l.record,recordId:l.recordId,valueField:l.key,contextField:0,primaryContextField,allowEmpty:false,qualification:l.qualification,maxRows:l.maxRows};}
/** Add required fields without changing the existing qualification's AND/OR precedence. */
export function requiredQualification(base:string|undefined,ids:(number|undefined)[]):string{const clauses=[...new Set(ids.filter((x):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>0))].map(id=>`'${id}' != $NULL$`);const old=(base||'').trim();const suffix=clauses.join(' AND ');if(!suffix||old===suffix||old.endsWith(') AND '+suffix))return old;return [old?'('+old+')':'',suffix].filter(Boolean).join(' AND ');}

/** Simple status configuration: definitions and membership are one native source. */
export function isStatusDirectory(f:AreaField):boolean{
 const l=f.lookup,m=f.membership;return !!l&&!!m&&!f.membershipFromTransitions&&!m.contextDelimiter&&!m.additionalValueField&&!m.allowEmpty&&l.record===m.record&&l.recordId===m.recordId&&l.key===m.valueField&&(l.qualification||'')===(m.qualification||'')&&l.maxRows===m.maxRows;
}
export function syncStatusDirectory(f:AreaField,sourceContext:number,primaryContext:number):void{
 if(!f.lookup)throw Error('Connect the status definitions first');const l=f.lookup;
 if(!sourceContext){delete f.membership;delete f.membershipFromTransitions;return;}
 f.membership={...copyStatusMembership(l,primaryContext),contextField:sourceContext};delete f.membershipFromTransitions;l.mode='all';delete l.usedOnly;delete l.keyType;delete l.includeEmpty;
 if(f.transitions?.contextField)f.transitions.primaryContextField=primaryContext;
}
