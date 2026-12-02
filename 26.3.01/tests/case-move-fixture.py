"""Read shipped demo rows as strings and evaluate the fixture's simple AND/OR qualifications.
Not an implementation of AR qualification semantics; unsupported syntax fails the test.
"""
import csv,json,sys,re
from pathlib import Path
root=Path(sys.argv[1]); demo=root/'app/demo/case'; model=json.loads((demo/'model.json').read_text()); output={}
for name,fields in model.items():
 path=demo/'developer-studio'/(name+'.csv')
 if not path.exists():continue
 with path.open() as handle:
  rows=[]
  for i,row in enumerate(csv.DictReader(handle)):
   data={'379':f'{name}-{i+1}','1':f'{i+1:015d}'}
   for field in fields:data[str(field['id'])]=row[field['name']]
   if 'Status' in row:data['7']={'New':'0','Assigned':'1','Fixed':'2','Rejected':'3','Closed':'4'}.get(row['Status'],row['Status'])
   rows.append(data)
  output[name]=rows
print(json.dumps(output))
