"""Build a static Render mirror from the same tracked files as GitHub Pages."""
import os, re, hashlib, runpy
from pathlib import Path
from urllib.parse import urlsplit
from pack_map import pack

root=Path(__file__).resolve().parent
site=root/'site'
base=os.getenv('RENDER_EXTERNAL_URL') or ('https://'+os.environ['RENDER_EXTERNAL_HOSTNAME'])
host=urlsplit(base)
assert host.scheme=='https' and host.hostname.endswith('.onrender.com') and not host.path.rstrip('/')
os.environ['SITE_URL']=base.rstrip('/')
pack(site)
runpy.run_path(str(root/'site_index.py'))
page=site/'index.html'
html=page.read_text('utf8')
old=re.search(r'data-release="([a-f0-9]{10})"',html)[1]
app=site/f'app-{old}.js'
script=app.read_text('utf8')
assert script.count('location.hostname.endsWith(".github.io")')==1
script=script.replace('location.hostname.endsWith(".github.io")','location.hostname.endsWith(".onrender.com")')
new=hashlib.sha256(script.encode()).hexdigest()[:10]
(site/f'app-{new}.js').write_bytes(script.encode())
page.write_bytes(html.replace(old,new).encode())
worker=site/'map-cache.js'
worker.write_bytes(worker.read_text('utf8').replace(old,new).encode())
for region in ['hk','hike']:
 assert all((site/region/f).is_file() for f in ['pack.bin','pack.json','index.html','catalog.json','route-worker.js'])
print('Ready for',base,new)
