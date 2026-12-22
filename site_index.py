"""Prepare public metadata in the Pages build, leaving the local preview unchanged."""
import html,json,os,re
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlsplit
root=Path(__file__).resolve().parent/'site'
base=os.environ['SITE_URL'].rstrip('/')
target=urlsplit(base)
assert target.scheme=='https' and target.hostname and not (target.query or target.fragment or target.username)
doc=ET.Element('urlset',xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')
seen=set()
for page in sorted(root.rglob('*.html')):
 path=page.relative_to(root).as_posix().removesuffix('index.html')
 url=base+'/'+path
 assert url not in seen
 seen.add(url)
 ET.SubElement(ET.SubElement(doc,'url'),'loc').text=url
 src=page.read_text('utf-8-sig')
 title=re.search(r'<title>(.*?)</title>',src).group(1)
 info=['<link rel="canonical" href="'+html.escape(url)+'">',
       '<meta property="og:url" content="'+html.escape(url)+'">',
       '<meta property="og:title" content="'+title+'">',
       '<meta property="og:site_name" content="Rick的户外地图">']
 if not path:
  for env,name in [('GOOGLE_SITE_VERIFICATION','google-site-verification'),('BAIDU_SITE_VERIFICATION','baidu-site-verification')]:
   value=os.environ.get(env,'').strip()
   if value:
    assert re.fullmatch('[A-Za-z0-9_=.-]{4,200}',value)
    info.append(f'<meta name="{name}" content="{value}">')
  site={'@context':'https://schema.org','@type':'WebSite','name':'Rick的户外地图','alternateName':"Rick's Outdoor Maps",'url':url,'inLanguage':'zh-CN'}
  info.append('<script type="application/ld+json">'+json.dumps(site,ensure_ascii=False)+'</script>')
  src=src.replace('浏览全部骑行路线 ↗</a>','浏览全部骑行路线 ↗</a>　<a href="walks/">徒步目录 ↗</a>')
 if path.startswith('routes/'):
  paras=re.findall(r'<p>([^<]+)</p>',src)
  desc='。'.join(paras[:2])[:150] or '探索北京周边碎石和越野骑行路线，查看爬升和沿途地标。'
  info.append('<meta name="description" content="'+html.escape(html.unescape(desc))+'">')
 # Some older static ride pages omit the optional closing head tag.
 src=src.replace('</title>','</title>'+''.join(info),1)
 page.write_text(src,'utf8')
assert len(seen)>100 and {base+s for s in ['/','/hk/','/hike/','/routes/','/walks/']}<=seen
ET.ElementTree(doc).write(root/'sitemap.xml',encoding='utf-8',xml_declaration=True)
(root/'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: '+base+'/sitemap.xml\n','utf8')
print('Sitemap entries:',len(doc))

