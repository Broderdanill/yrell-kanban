/** Native audit fields are optional in catalogue responses (field ACLs may omit them). */
export function boardModifiedLabel(value:unknown,locale:string):string{
 if(value===null||value===undefined||value==='')return '—';
 let millis:number;if(typeof value==='number'||(typeof value==='string'&&/^\d+$/.test(value))){const n=Number(value);millis=n<1e12?n*1000:n;}else if(typeof value==='string'){millis=Date.parse(value);}else return '—';
 if(!Number.isFinite(millis)||millis<=0||millis>8.64e15)return '—';
 return new Intl.DateTimeFormat(locale,{dateStyle:'short',timeStyle:'short'}).format(new Date(millis));
}
