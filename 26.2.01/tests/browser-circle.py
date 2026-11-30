from pathlib import Path
from playwright.sync_api import sync_playwright
import math,html
r=Path(__file__).resolve().parents[1]/'library/src/view-components/yrell-kanban/runtime'
css=(r/'yrell-kanban.component.scss').read_text()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox']);page=b.new_page(viewport={'width':1650,'height':1000})
 for w,n in [(1650,4),(1650,20),(1650,30),(1650,31),(850,30),(390,30)]:
  page.set_viewport_size({'width':w,'height':1000});nodes=[];outer=n if n<=12 else math.ceil(n*2/3);inner=n-outer
  for i in range(n):
   o=i<outer;num=outer if o else inner;j=i if o else i-outer;radius=32 if n<=4 else 36 if n<=8 else 40 if n<=12 else 43 if o else 24;angle=-math.pi/2+2*math.pi*j/num+(0 if o else math.pi/num);width=24 if n<=4 else 18 if n<=8 else 15 if n<=12 else 12
   nodes.append(f'<button class="yk-circle-node" style="--yk-node-x:{50+radius*math.cos(angle)}%;--yk-node-y:{50+radius*math.sin(angle)}%;--yk-node-width:{width}%"><strong>Long group name {i}</strong><span>{i} kort</span></button>')
  page.set_content('<style>body{margin:0}'+css+'</style><section class="yk-root yk-show-board"><div class="yk-board-wrap"><div class="yk-board yk-circle-board"><section class="yk-circle-layout"><div class="yk-circle-workspace"><div class="yk-circle-canvas"><div class="yk-circle-wheel '+('yk-circle-grid' if n>30 else 'yk-circle-small' if n<=8 else '')+'"><div class="yk-circle-center"><strong>Ej grupperade</strong><span>3 kort</span></div>'+''.join(nodes)+'</div></div><aside class="yk-circle-details"><section class="yk-circle-cell"><header>Selected group</header><div class="yk-circle-card-list"><article class="yk-card">Issue 1</article></div></section></aside></div></section></div></div></section>')
  res=page.evaluate('''() => {const wheel=document.querySelector('.yk-circle-wheel'),ns=[...wheel.querySelectorAll('button,.yk-circle-center')].map(e=>e.getBoundingClientRect());let overlap=0;for(let i=0;i<ns.length;i++)for(let j=i+1;j<ns.length;j++){let a=ns[i],b=ns[j];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)overlap++;}return {layout:getComputedStyle(wheel).display,nodes:ns.length-1,overlap,overflow:document.documentElement.scrollWidth>innerWidth}}''')
  print(w,n,res);assert res['nodes']==n and res['overlap']==0 and not res['overflow']
 page.set_viewport_size({'width':900,'height':700});page.set_content('<style>body{margin:0}'+css+'</style><section class="yk-root yk-show-board"><div class="yk-board-wrap"><div id="track" class="yk-horizontal-track"><div style="--yk-cols:12"></div></div><div id="board" class="yk-board"><div class="yk-columns" style="--yk-cols:12;height:1800px">'+''.join('<div>col</div>' for _ in range(12))+'</div></div></div></section>');page.evaluate('window.scrollTo(0,600)');a=page.evaluate('''()=>({top:document.querySelector('#track').getBoundingClientRect().top,overflow:track.scrollWidth>track.clientWidth,bodyOverflow:document.documentElement.scrollWidth>innerWidth})''');print('sticky scroll',a);assert a['top']==0 and a['overflow'] and not a['bodyOverflow'];b.close()
