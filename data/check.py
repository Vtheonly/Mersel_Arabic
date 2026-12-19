import json,sys,pathlib
from jsonschema import Draft202012Validator
def unique(items):
 result={}
 for k,v in items:
  if k in result:raise ValueError('Repeated JSON property '+k)
  result[k]=v
 return result
def read(p):return json.loads(pathlib.Path(p).read_text(encoding='utf8'),object_pairs_hook=unique)
schema=read('schema.json')
Draft202012Validator.check_schema(schema)
v=Draft202012Validator(schema)
bykind={k:Draft202012Validator(s) for k,s in schema['$defs'].items()}
for file in sys.argv[1:] or ['arabic-dz.json','example.json',*pathlib.Path('parts').glob('*.json')]:
 p=read(file)
 v.validate(dict(p,records={}))
 for k,r in p['records'].items():
  Draft202012Validator(schema['properties']['records']['propertyNames']).validate(k)
  bykind[r['kind']].validate(r)
 print('OK',file,len(p['records']))
