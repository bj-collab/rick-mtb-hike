"""Generate gzip-compressed delta geometry for Pages. Keep the JS files as fallbacks."""
import gzip,json,sys,zlib
from pathlib import Path

def encode(key,rows):
 metadata=[[],[]]
 keys={}
 blob=bytearray()
 def number(n):
  while n>=128:blob.append(128|(n&127));n>>=7
  blob.append(n)
 def signed(n):number(n*2 if n>=0 else -1-n*2)
 if key.startswith('h6_'):
  image,rows=rows
  metadata.append(image)
 for item in rows:
  if len(metadata)>2:
   identity,item=item
   number(identity)
  kind,x,y,r,b,*attrs=item
  name=attrs[0] if len(attrs)>1 else None
  pair=(kind,name)
  if pair not in keys:
   keys[pair]=len(keys)
   metadata[0].append(kind);metadata[1].append(name)
  number(keys[pair]);signed(x);signed(y);signed(r-x);signed(b-y)
  pts=attrs[-1]
  assert len(pts)%2==0
  number(len(pts)//2)
  for i in range(0,len(pts),2):
   a,c=pts[i:i+2];signed(a-x);signed(c-y);x,y=a,c
 head=json.dumps(metadata,ensure_ascii=False,separators=(',',':')).encode()
 return gzip.compress(b'R1'+len(head).to_bytes(4,'little')+head+blob,compresslevel=6,mtime=0)

def pack(root):
 output=root/'compact'
 output.mkdir(exist_ok=True)
 count=old=new=0
 for path in (root/'maps').glob('*.js'):
  if not path.name.startswith(('v','u','water','rail','h6_')):continue
  raw=path.read_bytes()
  items=json.loads(raw.split(b',',1)[1][:-1])
  if isinstance(items,str):items=json.loads(items)
  result=encode(path.stem,items)
  (output/(path.stem+'.bin')).write_bytes(result)
  old+=len(zlib.compress(raw));new+=len(result);count+=1
 print('Compact vector tiles:',count,'old compressed:',old,'new:',new)
 assert count>700 and old>new
if __name__=='__main__':pack(Path(sys.argv[1]))
