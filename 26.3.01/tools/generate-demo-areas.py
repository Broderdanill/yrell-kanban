#!/usr/bin/env python3
"""Synchronize trusted area configuration into existing demo views, preserving every GUID.
0.4+ deliberately does not recreate shell, record definitions or seeds.
"""
from pathlib import Path
import json,re
ROOT=Path(__file__).resolve().parents[1]
for name,filename,key in [('YK Boards','tasks','DEMO.TASKS'),('YK Service Boards','service','DEMO.SERVICE'),('YK Integration Boards','integrations','DEMO.INTEGRATIONS')]:
 p=ROOT/'app/definitions/db/view'/(name+'.def');a=json.loads((ROOT/'config'/('area-'+filename+'.json')).read_text());assert a['areaKey']==key
 data=json.loads('\n'.join(re.findall(r'^   definition     : (.*)$',p.read_text(),re.M)))
 def walk(d):
  for c in d.get('componentDefinitions',[]):yield c;yield from walk(c)
 nodes=[c for c in walk(data) if c.get('type')=='com-yrell-kanban-board'];assert len(nodes)==1
 props=nodes[0]['propertiesByName'];assert json.loads(props['areaJson'])['areaKey']==key
 props['areaJson']=json.dumps(a,ensure_ascii=False,separators=(',',':'))
 p.write_text('begin view definition\n   name           : '+data['name']+'\n'+''.join('   definition     : '+line+'\n' for line in json.dumps(data,ensure_ascii=False,indent=2).splitlines())+'end\n')
print('Synchronized 3 area configurations without regenerating GUIDs, shell, records or seed data.')
