#!/usr/bin/env python3
"""Check actual CSS in Chromium with representative runtime markup, no SDK."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1]
css=(root/'library/src/view-components/yrell-kanban/runtime/yrell-kanban.component.scss').read_text().replace(':host','#host')
html='''<div id="host"><div class="yk-root yk-branded" style="--yk-card-bg:#fff;--yk-card-fg:#253045;--yk-border:#d8dde6;--yk-card-color:#bd6d23"><div class="yk-board"><article class="yk-card yk-colored-edge" draggable="true"><div class="yk-card-top"><a class="yk-key" href="#case">ID</a></div><div class="yk-card-title">Description</div></article><article class="yk-card" draggable="false" data-yk-role="parent"><div class="yk-card-title">Other case</div></article></div></div></div>'''
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']); page=b.new_page();page.set_content(html);page.add_style_tag(content=css)
 cards=page.locator('.yk-card'); card=cards.first; board=page.locator('.yk-board'); rootel=page.locator('.yk-root')
 def style(c):return c.evaluate('el=>{const s=getComputedStyle(el);return [s.backgroundColor,s.borderTopColor,s.borderLeftColor,s.backgroundImage,s.boxShadow,s.cursor]}')
 def off():page.mouse.move(1100,650)
 for dark in (False,True):
  off();rootel.evaluate('(el,d)=>{el.classList.toggle("yk-dark",d);el.style.setProperty("--yk-card-bg",d?"#232b37":"#fff");el.style.setProperty("--yk-card-fg",d?"#e4e9f1":"#253045");el.style.setProperty("--yk-border",d?"#475364":"#d8dde6")}',dark)
  for c in (card,cards.nth(1)):
   off();rest=style(c);rect=c.bounding_box();c.hover();hover=style(c)
   assert rest[0]!=hover[0] and rest[1]!=hover[1],(dark,rest,hover)
   assert rest[2:]==hover[2:],(rest,hover)
   assert c.bounding_box()==rect
   off();assert style(c)==rest
  for cl in ('yk-card-pending','yk-card-dragging','yk-drop-before','yk-drop-after','yk-drop-stay'):
   off();card.evaluate('(el,c)=>el.classList.add(c)',cl);rest=style(card);card.hover();assert style(card)==rest,cl;card.evaluate('(el,c)=>el.classList.remove(c)',cl)
  for cl in ('yk-drag-active','yk-order-saving'):
   off();board.evaluate('(el,c)=>el.classList.add(c)',cl);rest=style(card);card.hover();assert style(card)==rest,cl;board.evaluate('(el,c)=>el.classList.remove(c)',cl)
 b.close();print(root.name,'PASS hover light/dark, read-only, unchanged geometry/edge/gradient/cursor, drag and pending exclusions')
