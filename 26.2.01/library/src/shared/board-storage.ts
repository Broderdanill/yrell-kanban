/** Storage record contract shared by native designer and runtime; no demo-app dependency. */
export const BOARD_FIELDS={id:379,key:536870913,name:536870914,template:536870915,scope:536870916,json:536870917,version:536870918,enabled:536870919} as const;
export function storageIssues(def:any):string[]{
 if(!Array.isArray(def?.fieldDefinitions))return ['Missing fieldDefinitions'];
 const expected:[number,string,string][]=[[379,'ID','CharacterFieldDefinition'],[8,'Description','CharacterFieldDefinition'],[BOARD_FIELDS.key,'Board Key','CharacterFieldDefinition'],[BOARD_FIELDS.name,'Name','CharacterFieldDefinition'],[BOARD_FIELDS.template,'Template Key','CharacterFieldDefinition'],[BOARD_FIELDS.scope,'Area','CharacterFieldDefinition'],[BOARD_FIELDS.json,'Board JSON','CharacterFieldDefinition'],[BOARD_FIELDS.version,'Version','IntegerFieldDefinition'],[BOARD_FIELDS.enabled,'Enabled','CharacterFieldDefinition']];
 return expected.flatMap(([id,name,type])=>{const f=def.fieldDefinitions.find((x:any)=>Number(x?.id)===id);return !f?[`${name} (${id}): missing`]:String(f.resourceType||'').split('.').pop()!==type?[`${name} (${id}): expected ${type}`]:[];});
}

/** Board version is a required native integer. Missing values (e.g. field access
 * denied) must never be treated as version 1. AR Integer fields are signed 32-bit. */
export function boardVersion(value:unknown):number {
 const n=typeof value==='number'?value:typeof value==='string'&&/^[1-9]\d*$/.test(value)?Number(value):NaN;
 if(!Number.isSafeInteger(n)||n<1||n>2147483647)throw Error('Missing or invalid board version');
 return n;
}
export function nextBoardVersion(value:unknown):number {
 const n=boardVersion(value);if(n===2147483647)throw Error('Board version limit reached');return n+1;
}
/** Optimistic stale-read detection, NOT atomic authorization or compare-and-swap.
 * Include record identity and persisted metadata, not just the editable JSON. */
export interface BoardWriteSnapshot {id?:string;key:string;raw?:string;version?:number;storageScope?:string;storageName?:string;storageTemplate?:string;}
/** SDK field accessors may return a field instance rather than its scalar value.
 * Do not stringify arbitrary objects or turn missing values into empty strings. */
export function boardFieldScalar(value:unknown):unknown {
 if(value!==null&&typeof value==='object'&&Object.prototype.hasOwnProperty.call(value,'value'))return (value as {value:unknown}).value;
 return value;
}
export function boardSnapshotDifferences(read:(field:number)=>unknown,old:BoardWriteSnapshot,enabled='Y'):string[] {
 const mismatches:string[]=[];
 const compare=(label:string,field:number,expected:unknown)=>{
  try{if(boardFieldScalar(read(field))!==expected)mismatches.push(label);}catch{mismatches.push(label);}
 };
 if(!old.id)mismatches.push('ID');else compare('ID',BOARD_FIELDS.id,old.id);
 compare('Board Key',BOARD_FIELDS.key,old.key);
 if(typeof old.raw!=='string')mismatches.push('Board JSON');else compare('Board JSON',BOARD_FIELDS.json,old.raw);
 compare('Enabled',BOARD_FIELDS.enabled,enabled);
 try{if(boardVersion(boardFieldScalar(read(BOARD_FIELDS.version)))!==boardVersion(old.version))mismatches.push('Version');}catch{mismatches.push('Version');}
 if(old.storageScope!==undefined)compare('Area',BOARD_FIELDS.scope,old.storageScope);
 if(old.storageName!==undefined)compare('Name',BOARD_FIELDS.name,old.storageName);
 if(old.storageTemplate!==undefined)compare('Template Key',BOARD_FIELDS.template,old.storageTemplate);
 return mismatches;
}
export function boardSnapshotMatches(read:(field:number)=>unknown,old:BoardWriteSnapshot,enabled='Y'):boolean {
 return boardSnapshotDifferences(read,old,enabled).length===0;
}
