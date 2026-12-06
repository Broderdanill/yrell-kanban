/** Opt-in aggregate diagnostics. Never record IDs, qualifications, field values or URLs.
 * No retained samples or global references; the disabled path does not time operations. */
export class PerformanceDiagnostics {
 private counters={pageCalls:0,returnedRows:0,pageMs:0,pageErrors:0,activePages:0,peakPages:0,recordReads:0,recordWrites:0,recordMs:0,recordErrors:0,projections:0,projectionMs:0};
 constructor(readonly enabled:boolean,private now:()=>number=()=>performance.now()){}
 async page<T>(work:()=>Promise<T>):Promise<T>{
  if(!this.enabled)return work();
  const c=this.counters,start=this.now();c.pageCalls++;c.activePages++;c.peakPages=Math.max(c.peakPages,c.activePages);
  try{const result=await work();if(Array.isArray(result))c.returnedRows+=result.length;return result;}catch(e){c.pageErrors++;throw e;}finally{c.activePages--;c.pageMs+=this.now()-start;}
 }
 async record<T>(write:boolean,work:()=>Promise<T>):Promise<T>{
  if(!this.enabled)return work();const c=this.counters,start=this.now();if(write)c.recordWrites++;else c.recordReads++;
  try{return await work();}catch(e){c.recordErrors++;throw e;}finally{c.recordMs+=this.now()-start;}
 }
 projection<T>(work:()=>T):T{if(!this.enabled)return work();const start=this.now();try{return work();}finally{this.counters.projections++;this.counters.projectionMs+=this.now()-start;}}
 snapshot(){return {...this.counters};}
 report(event:'load'|'page',cards:number){if(this.enabled)console.info('[YK performance]',{event,cards,...this.snapshot()});}
}
export function diagnosticsEnabled():boolean{try{return typeof sessionStorage!=='undefined'&&sessionStorage.getItem('yk.performance')==='1';}catch{return false;}}
