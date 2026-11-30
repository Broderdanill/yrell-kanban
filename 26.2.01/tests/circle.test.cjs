const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {circleNodes,selectedCircleGroup}=require(path.join(process.argv[2],'circle-layout.js'));
const {assertPreferences,fromLegacy,effectiveBoard}=require(path.join(process.argv[2],'board-area.js'));
const {parseGroupTargets}=require(path.join(process.argv[2],'native-mapping.js'));
const {projectBoard}=require(path.join(process.argv[2],'board-projection.js'));
const a=JSON.parse(fs.readFileSync(path.join(process.argv[3],'config/area-tasks.json'))),p=fromLegacy(a,a.defaultBoard);
let n=0;function test(name,fn){fn();n++;console.log('PASS',name);}
const groups=n=>Array.from({length:n},(_,i)=>({key:String(i),label:'Group '+i,value:String(i)}));
test('ring positions preserve all keys at 4, 12, 20 and 30 groups',()=>{for(const n of [1,4,8,12,20,30]){const v=circleNodes(groups(n));assert.equal(v.length,n);assert.equal(new Set(v.map(x=>x.x+','+x.y)).size,n);for(const x of v){assert(x.x-x.width/2>=0&&x.x+x.width/2<=100);assert(x.y>=0&&x.y<=100);}}});
test('large group fallback keeps every group',()=>{const v=circleNodes(groups(100));assert.equal(v.length,100);assert.deepEqual(v.map(x=>x.key),groups(100).map(x=>x.key));});
test('selection defaults to nonblank and preserves explicit blank key',()=>{const c=[{key:'',label:'None'},...groups(4)];assert.equal(selectedCircleGroup(c,null).key,'0');assert.equal(selectedCircleGroup(c,'').key,'');assert.equal(selectedCircleGroup(c,'removed').key,'0');assert.equal(selectedCircleGroup([],null),undefined);});
test('saved layout is optional, validated and does not change effective data scope',()=>{assertPreferences(a,p);const c={...p,viewLayout:'circle'};assertPreferences(a,c);assert.deepEqual(effectiveBoard(a,p),effectiveBoard(a,c));assert.throws(()=>assertPreferences(a,{...p,viewLayout:'invalid'}));assert.throws(()=>assertPreferences(a,{...p,column:null,columns:[],move:false,viewLayout:'circle'}));});
test('developer grouping roster supports zero-card targets and display labels',()=>{const v=parseGroupTargets('nisse|Nisse\nrobin|Robin\n|Ej tilldelade');assert.deepEqual(v,[{key:'nisse',label:'Nisse',value:'nisse'},{key:'robin',label:'Robin',value:'robin'},{key:'',label:'Ej tilldelade',value:null}]);assert.throws(()=>parseGroupTargets('a|A\na|B'));assert.throws(()=>parseGroupTargets('x|'));assert.throws(()=>parseGroupTargets(groups(101).map(x=>x.key).join('\n')));});
test('circle groups retain projection visibility and filtered cell membership',()=>{const cfg=effectiveBoard(a,p);const key=cfg.grouping.column.values[0].key,field=cfg.grouping.column.fieldId;const row={379:'id',[field]:key,[cfg.dataset.titleFieldId]:'Alpha'};const out=projectBoard([row],cfg,{...p,viewLayout:'circle'},'missing',new Set(),'en');assert.equal(out.filtered.length,0);assert(out.columns.some(c=>c.key===key));});
console.log(n+' CIRCLE LAYOUT TESTS PASSED');
