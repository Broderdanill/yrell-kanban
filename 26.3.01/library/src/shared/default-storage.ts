/** Developer-owned storage choice. Scope is a routing key, not an authorization boundary. */
export const BUILTIN_BOARD='com.yrell.kanban.lib:YK Stored Board';
export const BUILTIN_PERSONAL='com.yrell.kanban.lib:YK Stored Preferences';
export function suggestedAreaKey(record:string,randomHex:string):string {
 if(!/^[a-f0-9]{32}$/.test(randomHex))throw Error('Invalid area identifier entropy');
 const prefix=record.split(':')[0].replace(/[^A-Za-z0-9_.-]/g,'_').slice(0,42)||'area';
 return 'YK.'+prefix+'.'+randomHex;
}
export function builtinBoardQualification(area:string):string {
 if(!/^[-A-Za-z0-9_.:]{1,80}$/.test(area))throw Error('Invalid board area');
 return `'2' = $USER$ AND '536870916' = "area:${area}" AND '536870919' = "Y"`;
}
export function initialStorage(input:any):Record<string,string>{
 // A new instance only: persisted configurations, including explicit blank storage, are never switched implicitly.
 if(input&&Object.keys(input).length)return {};
 return {displayMode:'single',boardKey:'default',boardRecordDefinitionName:'',personalRecordDefinitionName:''};
}
export function mappingProblems(d:{areaKey:string;key:number|null;title:number|null}|null,loading:boolean,storageInvalid:boolean,personalInvalid:boolean,store:string,mode:string,boardKey:string):string[]{
 const errors:string[]=[];
 if(loading)errors.push('Waiting for record metadata');
 if(!d)return [...errors,'Select a record definition'];
 if(!/^[-A-Za-z0-9_.:]{1,80}$/.test(d.areaKey))errors.push('Area key must contain 1–80 letters, digits, dots, colons, hyphens or underscores');
 if(!d.key)errors.push('Select a card ID field');if(!d.title)errors.push('Select a card title field');
 if(storageInvalid)errors.push('Choose a compatible board storage record or use a single board without storage');
 if(personalInvalid)errors.push('Choose a compatible personal preferences record or leave it empty');
 if(!store&&mode==='catalogue')errors.push('Board catalogue requires a board storage record');
 if(store&&mode==='single'&&!boardKey.trim())errors.push('Single board with storage requires a board key');
 return errors;
}
