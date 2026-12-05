# Real Chromium CSS/layout regression, synthetic Helix shell (not an Angular or native SDK test).
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
base=Path(__file__).resolve().parents[1]
css=(base/'library/src/view-components/yrell-kanban/runtime/yrell-kanban.component.scss').read_text().replace(':host','#host')
html='''<!doctype html><meta charset="utf-8"><style>html,body{height:100%;margin:0}body{font-family:Arial}.shellhead{height:56px}.shell{height:calc(100% - 56px);overflow:auto;box-sizing:border-box;padding:16px}#host{display:block}</style><header class="shellhead">Helix</header><main class="shell"><div id="host"><section class="yk-root yk-show-board"><header class="yk-header"><h2>Ekonomi</h2></header><div class="yk-toolbar"><input placeholder="Sök kort"> Mina</div><div class="yk-board-wrap"><div class="yk-board" tabindex="0">'''
for i in range(2):
    html+=f'<section class="yk-board-section" style="--yk-section-cols:7;--yk-cols:7"><div class="yk-section-sticky"><button class="yk-section-title">Section {i}</button><div class="yk-columns yk-column-heads">'+''.join(f'<div class="yk-column-head">Status {j}</div>' for j in range(7))+'</div></div><div class="yk-columns">'+''.join('<div class="yk-column">'+''.join(f'<article class="yk-card" data-yk-card-id="{i}-{j}-{k}"><div class="yk-card-title">Test card {k}</div><div>Details</div></article>' for k in range(32 if j==0 else 1))+'</div>' for j in range(7))+'</div></section>'
html+='</div></div></section></div></main>'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']); page=browser.new_page(viewport={'width':1200,'height':750});page.set_content(html);page.add_style_tag(content=css)
    measure='''()=>{const shell=document.querySelector('.shell'),board=document.querySelector('.yk-board'),r=board.getBoundingClientRect();return {outerY:shell.scrollHeight-shell.clientHeight,outerX:shell.scrollWidth-shell.clientWidth,innerY:board.scrollTop,innerX:board.scrollLeft,overflow:getComputedStyle(board).overflow,top:shell.scrollTop,left:shell.scrollLeft,height:r.height}}'''
    m=page.evaluate(measure);print(base.name,'initial',m,flush=True);assert m['outerY']>100 and m['outerX']>100 and m['overflow']=='visible',m
    page.evaluate("document.querySelector('.shell').scrollTo(130,300);document.querySelector('.yk-board').scrollTo(100,100)");m=page.evaluate(measure);assert m['top']==300 and m['left']==130 and m['innerY']==m['innerX']==0,m
    assert page.evaluate("Math.abs(document.querySelector('.yk-section-sticky').getBoundingClientRect().top-(document.querySelector('.shell').getBoundingClientRect().top+16))<2")
    # Add/remove marker and pending status to real CSS. No geometry change or scroll jump.
    geometry='''()=>{const card=document.querySelector('[data-yk-card-id="0-0-7"]'),r=card.getBoundingClientRect(),shell=document.querySelector('.shell');return [r.top,r.height,shell.scrollTop,shell.scrollLeft,document.querySelector('.yk-board').offsetHeight]}'''
    before=page.evaluate(geometry);page.evaluate('''()=>{const c=document.querySelector('[data-yk-card-id="0-0-7"]');c.classList.add('yk-drop-before','yk-card-pending');const e=document.createElement('div');e.className='yk-card-pending-status';e.textContent='Sparar…';c.append(e);}''');after=page.evaluate(geometry);assert before==after,(before,after)
    page.evaluate('''()=>{const c=document.querySelector('[data-yk-card-id="0-0-7"]');c.classList.remove('yk-drop-before','yk-card-pending');c.querySelector('.yk-card-pending-status').remove();const moved=document.querySelector('[data-yk-card-id="0-0-8"]');c.before(moved);}''');n=page.evaluate(measure);assert n['top']==m['top'] and n['left']==m['left'] and n['height']==m['height'],(m,n)
    page.set_viewport_size({'width':950,'height':600});n=page.evaluate(measure);assert n['outerX']>m['outerX'] and n['outerY']>m['outerY'] and n['overflow']=='visible',n
    page.evaluate("document.querySelector('.shell').style.cssText='height:auto;overflow:visible';document.querySelector('.shell').scrollTo(0,0)");assert page.evaluate('document.scrollingElement.scrollHeight>innerHeight && document.scrollingElement.scrollWidth>innerWidth')
    page.evaluate('window.scrollTo(120,250)');assert page.evaluate('scrollX===120 && scrollY===250')
    browser.close();print(base.name,'PASS native Helix-shell and document scrolling, sticky headers, stable marker/save/reorder geometry, responsive resize',flush=True)
