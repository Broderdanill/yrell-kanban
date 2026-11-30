/** Storage record contract shared by native designer and runtime; no demo-app dependency. */
export const BOARD_FIELDS={id:379,key:536870913,name:536870914,template:536870915,scope:536870916,json:536870917,version:536870918,enabled:536870919} as const;
export function storageIssues(def:any):string[]{
 if(!Array.isArray(def?.fieldDefinitions))return ['Missing fieldDefinitions'];
 const expected:[number,string,string][]=[[379,'ID','CharacterFieldDefinition'],[8,'Description','CharacterFieldDefinition'],[BOARD_FIELDS.key,'Board Key','CharacterFieldDefinition'],[BOARD_FIELDS.name,'Name','CharacterFieldDefinition'],[BOARD_FIELDS.template,'Template Key','CharacterFieldDefinition'],[BOARD_FIELDS.scope,'Area','CharacterFieldDefinition'],[BOARD_FIELDS.json,'Board JSON','CharacterFieldDefinition'],[BOARD_FIELDS.version,'Version','IntegerFieldDefinition'],[BOARD_FIELDS.enabled,'Enabled','CharacterFieldDefinition']];
 return expected.flatMap(([id,name,type])=>{const f=def.fieldDefinitions.find((x:any)=>Number(x?.id)===id);return !f?[`${name} (${id}): missing`]:String(f.resourceType||'').split('.').pop()!==type?[`${name} (${id}): expected ${type}`]:[];});
}
