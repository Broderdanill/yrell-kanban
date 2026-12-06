"""Chromium with actual compiled runtime and real DOM; SDK/Angular services mocked.
Test delegated native drag/drop events, varying card heights, sticky scroll owner,
no geometry shift, no pending callbacks after dragend. Not a Helix integration test.
"""
from pathlib import Path
import json, tempfile, subprocess, os
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as tmp:
    src=base/'library/src'
    subprocess.run(['tsc','--strict','--target','ES2022','--module','commonjs','--lib','ES2022,DOM','--experimentalDecorators','--rootDir',str(src),'--outDir',tmp,str(base/'tests/sdk-shape-stubs.d.ts'),*map(str,src.rglob('*.ts'))],check=True)
    modules={p.relative_to(tmp).as_posix()[:-3]:p.read_text() for p in Path(tmp).rglob('*.js')}
css=(src/'view-components/yrell-kanban/runtime/yrell-kanban.component.scss').read_text().replace(':host','#host')
area=json.loads((base/'tests/fixtures/config/area-tasks.json').read_text())
# Keep a sticky column header and native Helix-style ancestor scrollport.
html='''<!doctype html><meta charset="utf-8"><style>html,body{height:100%;margin:0}body{font-family:Arial}.shellhead{height:56px}.shell{height:calc(100% - 56px);overflow:auto;box-sizing:border-box;padding:12px}#host{display:block}</style><header class="shellhead">Helix</header><main class="shell"><div id="host"><section class="yk-root yk-show-board"><div class="yk-board-wrap"><div class="yk-board yk-flat-board yk-single-lane" style="--yk-flat-cols:2"><div class="yk-columns yk-column-heads" style="--yk-cols:2"><div class="yk-column-head">To do</div><div class="yk-column-head">Done</div></div><div class="yk-legacy-lane"><div class="yk-columns" style="--yk-cols:2"><section class="yk-column" data-yk-column="TODO">'''
for i in range(18):
    html+=f'<article class="yk-card" draggable="true" data-yk-card-id="r{i}" style="min-height:{45+(i%3)*36}px"><div class="yk-card-title">Card {i}</div><span class="nested">Details</span></article>'
html+='''<button class="yk-load-more">Ladda fler</button></section><section class="yk-column" data-yk-column="DONE"></section></div></div></div></div></section></div></main>'''
loader='''({modules,area})=>{
 class Base {notifyPropertyChanged(){}}
 const mocks={'@angular/core':{Component:()=>x=>x,Input:()=>()=>{},ViewChild:()=>()=>{},ChangeDetectionStrategy:{OnPush:1}},'@angular/common':{CommonModule:class{}},'@angular/forms':{FormsModule:class{}},'@helix/platform/record/api':{},'@helix/platform/shared/components':{},'@helix/platform/shared/api':{},'@helix/platform/view/api':{RxViewComponent:()=>x=>x},'@helix/platform/view/runtime':{BaseViewComponent:Base},'rxjs':{firstValueFrom:x=>x.promise},'rxjs/operators':{timeout:()=>{},takeUntil:()=>{}}};
 const cache={};function load(id,from=''){if(mocks[id])return mocks[id];if(id.startsWith('.')){const parts=from.split('/').slice(0,-1);for(const x of id.split('/')){if(x==='..')parts.pop();else if(x!=='.')parts.push(x)}id=parts.join('/')}if(cache[id])return cache[id].exports;if(!(id in modules))throw Error('Missing '+id);const m=cache[id]={exports:{}};new Function('require','exports','module',modules[id])(key=>load(key,id),m.exports,m);return m.exports;}
 const {YrellKanbanComponent}=load('view-components/yrell-kanban/runtime/yrell-kanban.component'),{fromLegacy,effectiveBoard}=load('shared/board-area');
 const pref=fromLegacy(area,area.defaultBoard),board=effectiveBoard(area,pref);let marks=0,api=0;const bad=()=>{api++;throw Error('unexpected API')};
 let c;c=window.component=new YrellKanbanComponent({post:bad},{get:bad,save:bad},{markForCheck(){marks++;document.querySelector('.yk-board').classList.toggle('yk-drag-active',!!c?.dragged);}});c.settings={areaJson:JSON.stringify(area),boardRecordDefinitionName:'App:Board',preferredLanguage:'sv'};c.area=area;c.setBoard({key:pref.boardKey,name:pref.name,pref,config:board,id:'board-id',raw:JSON.stringify(pref),version:1,storageTemplate:'CUSTOM'});
 c.rows=Array.from({length:18},(_,i)=>({379:'r'+i,[board.dataset.idFieldId]:'YK-'+i,[board.dataset.titleFieldId]:'Card '+i,[pref.column]:'TODO',[pref.lane]:'A'}));
 const lane=c.laneGroups[0].key,root=document.querySelector('.yk-board'),cell=root.querySelector('[data-yk-column=TODO]'),other=root.querySelector('[data-yk-column=DONE]');cell.dataset.ykLane=other.dataset.ykLane=lane;
 c.boardScroll={nativeElement:root};window.commits=[];c.reorder=(...args)=>commits.push(args);c.move=(...args)=>commits.push(['move',...args]);
 for(const a of cell.querySelectorAll('.yk-card')){a.addEventListener('dragstart',e=>c.onDragStart(e,c.rows.find(r=>r[379]===a.dataset.ykCardId),lane));a.addEventListener('dragend',()=>c.endDrag());}
 // Deliberately swallow descendant bubbling; the board capture listener owns internal drops.
 for(const a of cell.querySelectorAll('.nested'))for(const event of ['dragover','drop'])a.addEventListener(event,e=>e.stopPropagation());
 window.test={c,lane,cell,other,root,marks:()=>marks,api:()=>api,card:i=>cell.querySelector('[data-yk-card-id=r'+i+']')};
 window.eventAt=(kind,target,y,x)=>{const r=target.getBoundingClientRect();const e=new DragEvent(kind,{bubbles:true,cancelable:true,clientX:x??r.left+r.width/2,clientY:y??r.top+r.height/2,dataTransfer:new DataTransfer()});target.dispatchEvent(e);return e.defaultPrevented;};
}'''
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']);page=browser.new_page(viewport={'width':1000,'height':650});page.set_content(html);page.add_style_tag(content=css);page.evaluate(loader,{'modules':modules,'area':area})
    page.evaluate('''()=>{const {card}=test;eventAt('dragstart',card(0));const r=card(2).getBoundingClientRect();eventAt('dragover',card(2).querySelector('.nested'),r.top+4);}''');page.wait_for_timeout(40)
    assert page.evaluate('test.c.dropMarker.id')=='r2'
    assert page.evaluate('test.c.dropMarker.after') is False
    assert page.evaluate("test.card(2).classList.contains('yk-drop-before')")
    assert page.evaluate("getComputedStyle(test.card(2),'::before').height==='4px' && getComputedStyle(test.card(2),'::after').content.includes('Släpp här')")
    assert page.evaluate("getComputedStyle(test.card(2).querySelector('.nested')).pointerEvents==='none'")
    # The marker is painted outside the box without shifting any card.
    geometry=page.evaluate('Array.from(test.cell.querySelectorAll(".yk-card"),a=>[a.offsetTop,a.offsetHeight])')
    page.evaluate('''()=>{const r=test.card(2).getBoundingClientRect();eventAt('dragover',test.cell,r.top-3)}''');page.wait_for_timeout(35)
    assert page.evaluate('test.c.dropMarker.id')=='r2'
    assert page.evaluate('Array.from(test.cell.querySelectorAll(".yk-card"),a=>[a.offsetTop,a.offsetHeight])')==geometry
    # Drop on nested target is captured by the board, committing the marker even if the pointer
    # is slightly different from the last preview. There is no separate per-card drop.
    page.evaluate('''()=>{const r=test.card(2).getBoundingClientRect();eventAt('drop',test.card(2).querySelector('.nested'),r.bottom-2)}''')
    assert page.evaluate('commits[0].slice(2)')==['r0','r2',False]
    assert page.evaluate('test.c.dragged===null && !test.cell.querySelector(".yk-drop-before,.yk-drop-after")')
    assert page.evaluate("getComputedStyle(test.card(2).querySelector('.nested')).pointerEvents==='auto'")
    # Real scroll owner, stationary pointer at viewport edge. Stop on dragend.
    page.evaluate('''()=>{eventAt('dragstart',test.card(0));const r=test.cell.getBoundingClientRect();eventAt('dragover',test.cell,innerHeight-8,r.left+30)}''')
    page.wait_for_timeout(250);scroll=page.evaluate('document.querySelector(".shell").scrollTop');assert scroll>30,scroll
    page.evaluate("eventAt('dragend',test.card(0))");scroll=page.evaluate('document.querySelector(".shell").scrollTop');page.wait_for_timeout(150)
    assert page.evaluate('document.querySelector(".shell").scrollTop')==scroll
    assert page.evaluate('test.c.reorderFrame===undefined && test.c.reorderPointer===undefined && test.c.dropMarker===null && commits.length===1 && test.api()===0')
    # Upward scroll starts below the sticky header.
    page.evaluate('''()=>{const shell=document.querySelector('.shell');shell.scrollTop=500;eventAt('dragstart',test.card(6));const head=test.root.querySelector('.yk-column-heads').getBoundingClientRect(),r=test.cell.getBoundingClientRect();eventAt('dragover',test.cell,head.bottom+8,r.left+30)}''');page.wait_for_timeout(240)
    assert page.evaluate('document.querySelector(".shell").scrollTop')<470
    page.evaluate("eventAt('dragend',test.card(6))")
    # Returning to the original slot, and unmounting, must not write or retain a frame.
    page.evaluate('''()=>{document.querySelector('.shell').scrollTop=0;eventAt('dragstart',test.card(0));eventAt('dragover',test.card(0));eventAt('drop',test.card(0));test.c.boardScroll=undefined}''');assert page.evaluate('commits.length===1 && test.api()===0 && test.c.reorderFrame===undefined')
    # Real pointer-driven native HTML drag and drop (not dispatchEvent).
    page.evaluate('test.c.boardScroll={nativeElement:test.root}')
    page.locator('[data-yk-card-id=r0]').drag_to(page.locator('[data-yk-card-id=r3]'),source_position={'x':25,'y':20},target_position={'x':25,'y':5})
    assert page.evaluate('commits[1].slice(2)')==['r0','r3',False]
    assert page.evaluate('test.c.dragged===null && test.api()===0')
    # Two positions in one JS task, no animation frame between dragover and drop.
    page.evaluate('''()=>{const {card}=test;eventAt('dragstart',card(0));eventAt('dragover',card(1).querySelector('.nested'),card(1).getBoundingClientRect().top+4);eventAt('dragover',card(3).querySelector('.nested'),card(3).getBoundingClientRect().top+4);if(test.c.dropMarker.id!=='r3')throw Error('stale preview');if(card(3).dataset.ykDropLabel!=='Släpp här')throw Error('missing drop label');eventAt('drop',card(3).querySelector('.nested'),card(3).getBoundingClientRect().top+4);}''')
    assert page.evaluate('commits[2].slice(2)')==['r0','r3',False]
    # Actual source position is an explicit no-op, and the label is not a hit target.
    page.evaluate('''()=>{eventAt('dragstart',test.card(0));eventAt('dragover',test.card(0));if(test.card(0).dataset.ykDropLabel!=='Oförändrad placering')throw Error('missing stay label');eventAt('drop',test.card(0));}''')
    assert page.evaluate('commits.length===3 && !test.cell.querySelector(".yk-drop-stay,.yk-drop-before,.yk-drop-after")')
    # Footer/empty cell and cross-column drops still use the correct lane/column.
    page.evaluate('''()=>{eventAt('dragstart',test.card(0));const button=test.cell.querySelector('button');eventAt('dragover',button);eventAt('drop',button);}''')
    assert page.evaluate('commits[3].slice(2)')==['r0','r17',True]
    page.evaluate('''()=>{eventAt('dragstart',test.card(0));eventAt('dragover',test.other);eventAt('drop',test.other);}''')
    assert page.evaluate('commits[4][0]')=='move'
    assert page.evaluate('test.c.dragged===null && test.api()===0')
    # Repeat real mouse gestures in both directions. The fixture records commits
    # instead of re-rendering; persistence is covered by the runtime tests.
    for source,target in [(3,0),(1,3),(3,1),(2,0),(0,3)]:
        page.locator(f'[data-yk-card-id=r{source}]').drag_to(page.locator(f'[data-yk-card-id=r{target}]'),source_position={'x':25,'y':20},target_position={'x':25,'y':5})
        assert page.evaluate('commits.at(-1).slice(2)')==[f'r{source}',f'r{target}',False],page.evaluate('commits')
    assert page.evaluate('commits.length===10 && test.c.dragged===null && test.api()===0')
    browser.close();print('PASS Chromium delegated capture, rapid reorder, repeated native mouse drags, marker and pointer styles, nested/footer targets, unchanged position, stable geometry, cross-column dispatch, auto-scroll, cancellation, zero API calls')
