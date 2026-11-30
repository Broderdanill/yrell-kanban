const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),cp=require('node:child_process');
const [tsc,root]=process.argv.slice(2);const temp=fs.mkdtempSync(path.join(os.tmpdir(),'yk-sdk-resolver-'));
try{
 const tsRoot=path.resolve(path.dirname(fs.realpathSync(tsc)),'..');const nodeModules=path.join(temp,'node_modules');fs.mkdirSync(nodeModules);fs.symlinkSync(tsRoot,path.join(nodeModules,'typescript'),'dir');
 const shared=path.join(temp,'shared.ts'),record=path.join(temp,'record.ts'),enums=path.join(temp,'enums.ts');
 fs.writeFileSync(shared,'export class RxDefinitionPickerComponent {}\n');fs.writeFileSync(record,'export class RxRecordDefinitionCacheService {}\n');fs.writeFileSync(enums,'export enum RxDefinitionPickerType { RegularRecord }\n');
 fs.writeFileSync(path.join(temp,'tsconfig.base.json'),JSON.stringify({compilerOptions:{baseUrl:'.',module:'commonjs',paths:{'@helix/platform/shared/components':['shared.ts'],'@helix/platform/record/api':['record.ts'],'@helix/platform/shared/api':['enums.ts']}}}));
 const out=path.join(temp,'bridge.ts');const args=[path.join(root,'tools/resolve-metadata-sdk.cjs'),temp,out];
 const r=cp.spawnSync(process.execPath,args,{encoding:'utf8'});assert.equal(r.status,0,r.stderr);const s=fs.readFileSync(out,'utf8');assert.match(s,/RxDefinitionPickerType} from '@helix\/platform\/shared\/api'/);assert.match(s,/RxDefinitionPickerComponent} from '@helix\/platform\/shared\/components'/);assert.match(s,/RxRecordDefinitionCacheService} from '@helix\/platform\/record\/api'/);console.log('PASS SDK resolver checks real TypeScript module exports with split namespaces (fixture)');
 fs.writeFileSync(enums,'export interface RxDefinitionPickerType {}\n');const r2=cp.spawnSync(process.execPath,args,{encoding:'utf8'});assert.notEqual(r2.status,0);assert.match(r2.stderr,/public metadata exports not found: RxDefinitionPickerType/);console.log('PASS SDK resolver rejects missing runtime symbols before build (fixture)');
}finally{fs.rmSync(temp,{recursive:true,force:true})}
