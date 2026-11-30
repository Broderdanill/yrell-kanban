// Verify public SDK symbol exports with the actual locally installed TypeScript compiler.
// Only the generated build tree is changed; source, SDK installation and Git are untouched.
const fs=require('node:fs'),path=require('node:path');
const [web,output]=process.argv.slice(2);if(!web||!output)throw Error('Usage: resolve-metadata-sdk.cjs <webapp> <generated sdk-metadata.ts>');
const ts=require(require.resolve('typescript',{paths:[web]}));
const config=['tsconfig.base.json','tsconfig.json'].map(x=>path.join(web,x)).find(x=>fs.existsSync(x));if(!config)throw Error('SDK TypeScript configuration missing: '+web);
const raw=ts.readConfigFile(config,ts.sys.readFile);if(raw.error)throw Error(ts.flattenDiagnosticMessageText(raw.error.messageText,'\n'));
const parsed=ts.parseJsonConfigFileContent(raw.config,ts.sys,path.dirname(config));
const options={...parsed.options,noEmit:true,skipLibCheck:true};
const candidates=[...new Set(['@helix/platform/shared/components','@helix/platform/record/api','@helix/platform/shared/api','@helix/platform/view/designer','@helix/platform/view/api','@helix/platform/record/designer','@helix/platform/definition/api','@helix/platform/definition/components','@helix/platform/ui-kit',...Object.keys(options.paths||{}).filter(x=>x.startsWith('@helix/platform/')&&!x.includes('*'))])];
const modules=candidates.map(name=>({name,file:ts.resolveModuleName(name,output,options,ts.sys).resolvedModule?.resolvedFileName})).filter(x=>x.file);
if(!modules.length)throw Error('Unable to resolve public Helix SDK modules. Inspect '+config);
const program=ts.createProgram([...new Set(modules.map(x=>x.file))],options);const checker=program.getTypeChecker();
const required=['RxDefinitionPickerComponent','RxDefinitionPickerType','RxRecordDefinitionCacheService'];const found=new Map();
for(const m of modules){const source=program.getSourceFile(m.file);const symbol=source&&checker.getSymbolAtLocation(source);if(!symbol)continue;const exports=checker.getExportsOfModule(symbol);for(const name of required){if(found.has(name))continue;const e=exports.find(x=>x.getName()===name);if(!e)continue;const real=e.flags&ts.SymbolFlags.Alias?checker.getAliasedSymbol(e):e;if(real.flags&ts.SymbolFlags.Value)found.set(name,m.name);}}
const missing=required.filter(x=>!found.has(x));if(missing.length)throw Error('SDK public metadata exports not found: '+missing.join(', ')+'. Checked '+modules.map(m=>m.name).join(', '));
const out=required.map(x=>`export {${x}} from '${found.get(x)}';`).join('\n')+'\n';fs.writeFileSync(output,out);console.log('[YK] Native metadata SDK exports verified:\n'+out);
