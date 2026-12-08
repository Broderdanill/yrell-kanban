from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]; css=(root/'library/src/view-components/yrell-kanban/runtime/yrell-kanban.component.scss').read_text().replace(':host','#host')
html='''<div id="host"><div class="yk-root yk-branded" style="--yk-soft:#e7ebef;--yk-muted:#e7ebef;--yk-card-bg:#fff;--yk-card-fg:#253045;--yk-border:#d8dde6"><article class="yk-card yk-colored-labels"><div class="yk-card-label" style="--yk-label-color:#00875a;--yk-label-fg:#ffffff">Main</div><div class="yk-badges"><span class="yk-extra-value" style="--yk-badge-color:#0c66e4;--yk-badge-fg:#ffffff">Badge</span><span class="yk-extra-value yk-extra-tag" style="--yk-badge-color:#ae2e24;--yk-badge-fg:#ffffff">test1</span><span class="yk-extra-value yk-extra-tag" style="--yk-badge-color:#00875a;--yk-badge-fg:#ffffff">test2</span><span class="yk-extra-value yk-extra-tag yk-extra-tag-more">+3</span><span class="yk-extra-value yk-extra-text">plain</span><span class="yk-extra-value yk-extra-named">named</span></div></article></div></div>'''
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']); page=b.new_page();page.set_content(html);page.add_style_tag(content=css)
 card=page.locator('.yk-card'); el=page.locator('.yk-root');
 def bg(selector):return page.locator(selector).evaluate_all('els=>els.map(el=>getComputedStyle(el).backgroundColor)')
 for dark in (False,True):
  el.evaluate('(el,d)=>el.classList.toggle("yk-dark",d)',dark)
  assert bg('.yk-card-label')==['rgb(0, 135, 90)']; assert bg('.yk-extra-value')[:4]==['rgb(12, 102, 228)','rgb(174, 46, 36)','rgb(0, 135, 90)','rgb(231, 235, 239)'],bg('.yk-extra-value'); assert bg('.yk-extra-value')[-2:]==['rgba(0, 0, 0, 0)']*2,bg('.yk-extra-value')
  card.evaluate('el=>el.classList.remove("yk-colored-labels")'); assert bg('.yk-card-label')==['rgb(231, 235, 239)']; assert bg('.yk-extra-value')[:4]==['rgb(231, 235, 239)']*4,bg('.yk-extra-value');card.evaluate('el=>el.classList.add("yk-colored-labels")')
 b.close()
print(root.name,'PASS browser label/badge/tag colors, neutral text and overflow, disabled colors in light and dark')
