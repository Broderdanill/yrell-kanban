"""Chromium computed styles on synthetic markup; not native Helix."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,subprocess,tempfile,json
root=Path(__file__).resolve().parents[1]; base=root/'library/src/view-components/yrell-kanban'
with tempfile.TemporaryDirectory() as tmp:
 subprocess.run(['tsc','--strict','--target','ES2022','--module','commonjs','--lib','ES2022,DOM','--outDir',tmp,str(root/'library/src/shared/area-theme.ts')],check=True)
 themes=json.loads(subprocess.check_output(['node','-e',f'const t=require({json.dumps(tmp+"/area-theme.js")});console.log(JSON.stringify([t.appearanceTheme(undefined,"light"),t.appearanceTheme(undefined,"dark"),t.appearanceTheme({{themePrimary:"#145878",themeBoard:"#f0f3f5",themeCard:"#fafafa"}},"light")]))'],text=True))
css=(base/'runtime/yrell-kanban.component.scss').read_text().replace(':host','#host')
html='''<div id="host"><div class="yk-root yk-show-board yk-branded"><div class="yk-header"><button>...</button></div><div class="yk-board-section" style="--yk-section-cols:2;--yk-cols:2"><div class="yk-section-sticky"><button class="yk-section-title">IT <span class="yk-lane-count">2</span></button><div class="yk-columns yk-column-heads"><div class="yk-column-head"><strong>Registrerad</strong><span>1</span></div></div></div><div class="yk-columns"><div class="yk-column"><article class="yk-card" draggable="true" data-yk-role="parent"><div class="yk-card-top"><button class="yk-key">IT-1017</button></div><button class="yk-card-title">VPN fungerar inte</button><div class="yk-card-bottom"><div class="yk-badges"><span>Support</span></div><span class="yk-avatar">AH</span></div></article></div><div class="yk-column"><article class="yk-card">Vanligt ärende</article></div></div></div><button class="yk-case-tab yk-current-tab">IT</button><div class="yk-settings"><header>Settings</header><nav><button class="yk-active">Filter</button></nav><div class="yk-settings-body"><div class="yk-filter-editor yk-assigned-groups"><label class="yk-checkbox"><input type="checkbox">Groups</label></div></div><footer><button class="yk-primary">Save</button></footer></div><div class="yk-view-options-panel">Menu</div></div></div>'''
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']); page=b.new_page(viewport={'width':1200,'height':800});page.set_content(html);page.add_style_tag(content=css)
 def val(sel,prop):return page.locator(sel).first.evaluate('(el,p)=>getComputedStyle(el)[p]',prop)
 for i,t in enumerate(themes):
  page.evaluate('([t,d])=>{const el=document.querySelector(".yk-root");el.classList.toggle("yk-dark",d);el.removeAttribute("style");for(const [k,v] of Object.entries(t))el.style.setProperty(k,v)}',[t,i==1])
  for selector,rad in [('.yk-root','0px'),('.yk-card','4px'),('.yk-badges span','2px'),('.yk-avatar','50%'),('.yk-case-tab','0px'),('.yk-settings','6px'),('.yk-view-options-panel','6px')]:assert val(selector,'borderRadius')==rad,(i,selector,val(selector,'borderRadius'))
  assert val('.yk-card','boxShadow')=='none'
  assert val('.yk-column-head span','backgroundColor')=='rgba(0, 0, 0, 0)'
  assert val('.yk-filter-editor','borderTopWidth')=='1px' and val('.yk-filter-editor','borderLeftWidth')=='0px'
  assert val('.yk-card[data-yk-role]','backgroundImage')!='none' and val('.yk-card:not([data-yk-role])','backgroundImage')=='none'
  assert val('.yk-settings footer','position')=='static'
  page.locator('.yk-card').first.hover();assert val('.yk-card','boxShadow')=='none'
  before=page.locator('.yk-card').first.bounding_box();page.locator('.yk-card').first.evaluate('el=>el.classList.add("yk-drop-before","yk-card-pending")');assert page.locator('.yk-card').first.bounding_box()==before;page.locator('.yk-card').first.evaluate('el=>el.classList.remove("yk-drop-before","yk-card-pending")')
 page.set_content('<div id="host"><div class="yk-map"><div class="guided-panel"><details class="area-options" open><summary>Options</summary><input value="Test"><span class="mapped-chip">Mapped</span></details></div><div class="theme-preview"><div class="theme-track"><div class="theme-card">Example</div></div></div></div></div>');page.add_style_tag(content=(base/'design/yrell-kanban-design.component.scss').read_text().replace(':host','#host'))
 for selector,rad in [('.yk-map','0px'),('.yk-map input','4px'),('.mapped-chip','2px'),('.theme-card','4px'),('.theme-track','4px')]:assert val(selector,'borderRadius')==rad,(selector,val(selector,'borderRadius'))
 b.close();print(root.name,'PASS design tokens, light/dark/custom branding, rest/hover, relation edges, drag geometry, settings and designer CSS')
