# Optional browser regression: compile all library TypeScript against tests/sdk-shape-stubs.d.ts first,
# then run: python3 tests/board-scroll-browser.py /path/to/compiled/library
# Requires Python playwright and Chromium (CHROMIUM_BIN defaults to /usr/bin/chromium).
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys, os
base=Path(__file__).resolve().parents[1]
sdk=base.name
build=Path(sys.argv[1]).resolve()
css=(base/'library/src/view-components/yrell-kanban/runtime/yrell-kanban.component.scss').read_text().replace(':host','#host')
js=(build/'view-components/yrell-kanban/runtime/yrell-kanban.component.js').read_text(); methods=js[js.index('    disposeBoardSizing()'):js.index('    get sortFields()')]
# Synthetic shell intentionally retains its normal overflow behavior.
html='''<!doctype html><meta charset="utf-8"><style>html,body{height:100%;margin:0}body{font-family:Arial}.shellhead{height:56px}.shell{height:calc(100% - 56px);overflow:auto;box-sizing:border-box;padding:16px}#host{display:block}</style><header class="shellhead">Helix</header><main class="shell"><div id="host"><section class="yk-root yk-show-board"><header class="yk-header"><h2>Ekonomi</h2></header><div class="yk-toolbar"><input placeholder="Sök kort"> Mina</div><p class="yk-info">9 brädor anpassades.</p><div class="yk-board-wrap"><div class="yk-board" tabindex="0">'''
for i in range(2):
    html+=f'<section class="yk-board-section" style="--yk-section-cols:7;--yk-cols:7"><div class="yk-section-sticky"><button class="yk-section-title">Section {i}</button><div class="yk-columns yk-column-heads">'+''.join(f'<div class="yk-column-head">Status {j}</div>' for j in range(7))+'</div></div><div class="yk-columns">'+''.join('<div class="yk-column">'+''.join('<article class="yk-card" style="height:62px">Test card</article>' for k in range(14 if j==0 else 1))+'</div>' for j in range(7))+'</div></section>'
html+='</div></div></section></div></main>'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']); page=browser.new_page(viewport={'width':1450,'height':900});page.set_content(html);page.add_style_tag(content=css);page.evaluate('''methods=>{window.controller=Function('return ({boardElement:document.querySelector(".yk-board"),boardFrame:0,destroyed:false,'+methods.replace('    setupBoardSizing()',',setupBoardSizing()')+'})')(); controller.setupBoardSizing();}''',methods)
    page.wait_for_timeout(350)
    def measure(): return page.evaluate('''()=>{const shell=document.querySelector('.shell'),board=document.querySelector('.yk-board'),r=board.getBoundingClientRect();return {outer:shell.scrollHeight-shell.clientHeight,inner:board.scrollHeight-board.clientHeight,horizontal:board.scrollWidth-board.clientWidth,height:r.height,top:r.top,bottom:r.bottom,scrollbar:board.style.getPropertyValue('--yk-board-available')}}''')
    m=measure();print(sdk,'initial',m,flush=True);assert m['outer']<=1 and m['inner']>100 and m['horizontal']>0,m
    page.evaluate("document.querySelector('.yk-board').scrollTop=220");page.wait_for_timeout(80);assert page.evaluate("Math.abs(document.querySelector('.yk-section-sticky').getBoundingClientRect().top-document.querySelector('.yk-board').getBoundingClientRect().top)<2")
    page.set_viewport_size({'width':1200,'height':730});page.wait_for_timeout(350);n=measure();print(sdk,'resized',n,flush=True);assert n['outer']<=1 and n['height']<m['height'],n
    page.evaluate("document.querySelector('.yk-toolbar').style.height='100px'");page.wait_for_timeout(350);z=measure();print(sdk,'toolbar expanded',z,flush=True);assert z['outer']<=1 and z['height']<n['height'],z
    # Short content in an unconstrained auto-sized ancestor must not shrink on every measurement.
    page.evaluate("document.querySelectorAll('.yk-board-section').forEach(e=>e.remove());document.querySelector('.yk-board').innerHTML='<div style=\"height:160px\">empty board</div>'");page.wait_for_timeout(350);m=measure();page.wait_for_timeout(250);n=measure();assert n['height']==m['height'] and n['outer']<=1 and n['inner']==0,(m,n)
    page.evaluate('controller.disposeBoardSizing()');browser.close();print(sdk,'PASS viewport, sticky header, one scrollport, responsive resize, short content',flush=True)
