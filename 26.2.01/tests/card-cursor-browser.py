"""Computed styles in Chromium with representative card markup (no SDK)."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1]
css=(root/'library/src/view-components/yrell-kanban/runtime/yrell-kanban.component.scss').read_text().replace(':host','#host')
html='''<div id="host"><div class="yk-root yk-branded"><div class="yk-board"><article class="yk-card" draggable="true"><div class="yk-card-top"><a class="yk-key" href="#case" draggable="false">ID</a><span class="yk-priority">!</span><button class="yk-card-menu">Menu</button></div><div class="yk-card-title">Description</div><div class="yk-card-label">Label</div><details class="yk-relation-list" open><summary>Relations</summary><div class="yk-relation-item"><a class="yk-relation-key" href="#related" draggable="false">Related</a><span class="yk-relation-title">Title</span></div></details><div class="yk-badges"><span>Tag</span></div><div class="yk-card-actions"><a href="#action" draggable="false">Action</a><button disabled>Disabled</button></div></article></div></div></div>'''
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']); page=b.new_page();page.set_content(html);page.add_style_tag(content=css)
 def val(sel,prop='cursor'):return page.locator(sel).first.evaluate('(el,p)=>getComputedStyle(el)[p]',prop)
 for sel in ['.yk-card','.yk-card-title','.yk-card-label','.yk-priority','.yk-badges span','.yk-relation-title']:
  assert val(sel)=='move',(sel,val(sel))
 for sel in ['a.yk-key','.yk-card-menu','.yk-relation-list summary','a.yk-relation-key','.yk-card-actions a']:
  assert val(sel)=='pointer',(sel,val(sel))
 assert val('.yk-card-actions button')=='not-allowed'
 page.locator('.yk-card-title').hover();assert val('.yk-card-title','textDecorationLine')=='none'
 page.locator('a.yk-relation-key').hover();assert val('a.yk-relation-key','textDecorationLine')=='underline'
 page.locator('.yk-card').evaluate('el=>el.setAttribute("draggable","false")')
 assert val('.yk-card-title')=='default' and val('.yk-card-label')=='default'
 page.locator('.yk-card').evaluate('el=>el.classList.add("yk-card-pending")')
 assert val('.yk-card-title')=='wait'
 page.locator('.yk-card').evaluate('el=>{el.classList.remove("yk-card-pending");el.setAttribute("draggable","true");el.querySelector("a.yk-key").outerHTML=\'<span class="yk-key">ID</span>\';}')
 assert val('span.yk-key')=='move'
 b.close();print(root.name,'PASS card title hover, move/default/wait, pointer and disabled controls')
