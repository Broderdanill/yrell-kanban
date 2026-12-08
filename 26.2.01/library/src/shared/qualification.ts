import {contextToken} from './context-values';
import type {BoardArea,BoardFilter} from './board-area';
// Intentionally constrained Helix qualification grammar. Never concatenate unchecked user input.
export function compileQualification(area:BoardArea,raw:string):string{
 if(area.defaultBoard.dataset.adapter!=='HELIX_RECORD')throw Error('Qualifications require a native Helix data source');
 if(typeof raw!=='string'||!raw.trim()||raw.length>400||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\\]/.test(raw))throw Error('Invalid qualification (max 400 characters; no control characters or escapes)');
 const tokens:string[]=[];const lex=/\s*('(?:[^'"\\]| )+'|"[^"\\]*"|\{context:[A-Za-z][A-Za-z0-9_]{0,39}(?::number)?\}|\$USER\$|\$NULL\$|>=|<=|!=|<>|=|>|<|\(|\)|-?\d+(?:\.\d+)?|AND\b|OR\b|NOT\b|LIKE\b)/iy;
 let pos=0;const text=raw.trim();while(pos<text.length){lex.lastIndex=pos;const m=lex.exec(text);if(!m)throw Error('Unsupported qualification syntax near '+text.slice(pos,pos+24));if(/[\r\n\t]/.test(m[1]))throw Error('Line breaks and tabs are not allowed inside literals');tokens.push(m[1]);pos=lex.lastIndex;if(tokens.length>100)throw Error('Qualification too complex');}
 let i=0;const peek=()=>tokens[i]?.toUpperCase();const take=()=>tokens[i++];
 const atom=(depth:number):string=>{if(depth>12)throw Error('Qualification nesting limit');if(peek()==='NOT'){take();return 'NOT '+atom(depth+1);}if(peek()==='('){take();const e=expr(depth+1);if(take()!==')')throw Error('Missing closing parenthesis');return '('+e+')';}
 const field=take();if(!field?.startsWith("'"))throw Error('Expected a quoted filter field name or ID');const name=field.slice(1,-1);const fields=area.fields.filter(f=>f.filter&&typeof f.id==='number'&&(/^[0-9]+$/.test(name)?String(f.id)===name:[f.label,f.nativeName,...(f.labelAliases||[])].some(n=>n?.toLowerCase()===name.toLowerCase())));if(fields.length!==1)throw Error('Qualification field not allowed or ambiguous: '+name);
 let op=take()?.toUpperCase();if(op==='NOT'&&peek()==='LIKE'){take();op='NOT LIKE';}if(!['=','!=','<>','>','<','>=','<=','LIKE','NOT LIKE'].includes(op))throw Error('Expected a comparison operator');if(op==='<>')op='!=';
 const v=take();if(!v||!(/^"[^"\\]*"$/.test(v)||/^-?\d+(?:\.\d+)?$/.test(v)||/^\$(USER|NULL)\$$/i.test(v)||contextToken.test(v)))throw Error('Expected a quoted value, number, $USER$ or $NULL$');return "'"+fields[0].id+"' "+op+' '+(v.startsWith('$')?v.toUpperCase():v);};
 const and=(d:number):string=>{let v=atom(d);while(peek()==='AND'){take();v+=' AND '+atom(d);}return v;};
 const expr=(d:number):string=>{let v=and(d);while(peek()==='OR'){take();v+=' OR '+and(d);}return v;};
 const result=expr(0);if(i!==tokens.length)throw Error('Unexpected qualification token');if(result.length>400)throw Error('Normalized qualification exceeds 400 characters');return result;
}

/** Presentation only; never change the stored or executed expression. */
export function qualificationDisplay(area:BoardArea,raw:string):string{
 let normalized:string;try{normalized=compileQualification(area,raw);}catch{return raw;}
 return normalized.replace(/"[^"\\]*"|'[^'\\]*'/g,token=>{if(!/^'\d+'$/.test(token))return token;const f=area.fields.find(x=>x.filter&&String(x.id)===token.slice(1,-1));return f&&!/['"\\]/.test(f.label)?"'"+f.label+"'":token;});
}
/** Native stored expressions only. Helix parses/evaluates the qualification with the current session.
 * Check lexical boundaries before composing with mandatory AND scopes; this is not an AR grammar parser.
 * Interactive user-authored qualifications still go through compileQualification. */
export function compileSavedQualification(area:BoardArea,raw:unknown):string{
 if(!area.savedSearch?.nativeQualification)return compileQualification(area,raw as string);
 if(area.defaultBoard.dataset.adapter!=='HELIX_RECORD'||typeof raw!=='string'||!raw.trim()||raw.length>10000||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(raw))throw Error('Invalid native saved qualification (max 10000 characters)');
 const text=raw.trim();let quote='',depth=0;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quote){if(c==='\\'){if(++i>=text.length)throw Error('Incomplete escape in saved qualification');continue;}if(c===quote){if(text[i+1]===quote)i++;else quote='';}continue;}
  if(c==='"'||c==="'"){quote=c;continue;}
  if(c==='('){if(++depth>100)throw Error('Saved qualification nesting limit');}
  else if(c===')'){if(--depth<0)throw Error('Unbalanced saved qualification');}
  else if(c===';'||text.startsWith('--',i)||text.startsWith('/*',i)||text.startsWith('*/',i)||c==='\\')throw Error('Unsupported qualification boundary or escape');
 }
 if(quote||depth!==0)throw Error('Unbalanced saved qualification');
 // Preserve mapped labels for existing simple searches where possible.
 try{return compileQualification(area,text);}catch{return text;}
}

export function filterIdentity(f:BoardFilter):string{return f.savedSearchId!==undefined?'S:'+f.savedSearchId:f.qualification!==undefined?'Q:'+f.qualification:JSON.stringify([f.field,f.value]);}
export function combinedQualification(area:BoardArea,base:string|undefined,filters:BoardFilter[]):string{
 const custom=filters.filter(f=>f.qualification!==undefined).map(f=>f.savedSearchId!==undefined?compileSavedQualification(area,f.qualification):compileQualification(area,f.qualification!));
 if(!custom.length)return base||'';
 return [...(base?.trim()?[base]:[]),...custom].map(q=>'('+q+')').join(' AND ');
}

/** Native simple board filters must narrow the query before pagination/row limits. */
export function boardQualification(area:BoardArea,base:string|undefined,filters:BoardFilter[],mode:'all'|'anyPerField'='all',groupKeys?:string[]):string{
 if(area.defaultBoard.dataset.adapter!=='HELIX_RECORD')return combinedQualification(area,base,filters);
 const groups=new Map<number,string[]>(),clauses:string[]=[];
 if(groupKeys!==undefined){const f=area.fields.find(f=>f.id===area.assignmentDirectory?.groupField);if(!f||typeof f.id!=='number'||!f.filter||!Array.isArray(groupKeys)||groupKeys.length>500)throw Error('Invalid assignment group selection');const field="'"+f.id+"'";const terms=[...new Set(groupKeys)].map(k=>{if(typeof k!=='string'||!k||k.length>200||/["\\\x00-\x1f\x7f]/.test(k))throw Error('Invalid assignment group ID');if(f.numeric){if(!/^-?\d+(?:\.\d+)?$/.test(k)||!Number.isFinite(Number(k)))throw Error('Invalid numeric group ID');return field+' = '+Number(k);}return field+' = "'+k+'"';});const q=terms.length?'('+terms.join(' OR ')+')':'('+field+' = $NULL$ AND '+field+' != $NULL$)';if(q.length>10000)throw Error('Group qualification too long; select fewer groups');clauses.push(q);}

 for(const f of filters){if(f.qualification!==undefined){clauses.push(compileQualification(area,f.qualification));continue;}
  const field=area.fields.find(x=>x.id===f.field&&x.filter);if(!field||typeof field.id!=='number'||typeof f.value!=='string')throw Error('Filter field not allowed');
  if(/["\\\x00-\x1f\x7f]/.test(f.value))throw Error('Use a supported qualification for filter values containing quotes or escapes');
  const v=field.values?.find(x=>x.key===f.value)?.value;
  if(field.numeric&&f.value!==''&&typeof v!=='number'&&(!/^-?\d+(?:\.\d+)?$/.test(f.value)||!Number.isFinite(Number(f.value))))throw Error('Invalid numeric filter value');
  const literal=f.value===''?'$NULL$':typeof v==='number'?String(v):field.numeric?String(Number(f.value)):typeof v==='boolean'?(v?'1':'0'):'"'+f.value+'"';
  const expr="'"+field.id+"' = "+literal;
  if(mode==='all'&&field.id!==area.scopeField)clauses.push(expr);else{const group=groups.get(field.id)||[];group.push(expr);groups.set(field.id,group);}
 }
 for(const group of groups.values())clauses.push(group.length>1?'('+group.join(' OR ')+')':group[0]);
 return [...(base?.trim()?[base]:[]),...clauses].map(q=>'('+q+')').join(' AND ')||'';
}
export function needsBoardFilter(area:BoardArea|null,p:BoardPreferencesLike|undefined):boolean{return !!area?.requireBoardFilter&&!p?.filters.length&&!p?.savedSearchId&&p?.groupKeys===undefined;}
type BoardPreferencesLike={filters:BoardFilter[];savedSearchId?:string;groupKeys?:string[]};

/** Restrict native case reads to the accessible, qualified reference catalogue, independently of observed cards. */
export function caseCatalogueQualification(area:BoardArea,base:string|undefined,keys:readonly string[],selected:readonly string[]=[]):string{
 const field=area.fields.find(f=>f.id===area.scopeField);if(!field||!field.lookup||typeof field.id!=='number'||area.defaultBoard.dataset.adapter!=='HELIX_RECORD')return base||'';
 const wanted=new Set(selected),values=[...new Set(keys)].filter(k=>k!=='%'&&k!==''&&(!wanted.size||wanted.has(k)));
 const terms=values.map(value=>boardQualification(area,undefined,[{field:field.id,value}]));
 const name="'"+field.id+"'",q=terms.length?terms.join(' OR '):name+' = $NULL$ AND '+name+' != $NULL$';
 if(q.length>10000)throw Error('Case type qualification too long; narrow the case type source qualification');
 return [base,q].filter(Boolean).map(v=>'('+v+')').join(' AND ');
}
