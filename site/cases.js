const escapeText=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function refLink(t,url){
 try{if(new URL(url).protocol==='https:'||new URL(url).protocol==='http:')return link(escapeText(t),escapeText(url))}catch{}
 return ''
}
function caseCard(r){
 const lead=!r.k, photos=r.evidence||[], key=r.k||r.relatedKey||(r.refId?'ref'+r.refId:null)
 const button=(attr,val,name)=>'<button class="link" data-'+attr+'="'+val+'">'+escapeText(name)+'</button>'
 const pics=photos.map(([path,author,url,caption],i)=>'<button data-proof="'+i+'" title="'+escapeText(caption)+'"><img loading="lazy" src="'+escapeText(path)+'" alt="'+escapeText(caption)+'"></button>').join('')
 const refs=r.refs.map(v=>Array.isArray(v)?refLink(...v):refLink(new URL(v).hostname.replace(/^(www\.|club\.m\.)/,''),v)).join('')
 return '<section data-case="'+(r.caseNo||0)+'"><div class="reviewLabel">'+(lead?'核查 '+String(r.caseNo).padStart(2,'0'):r.survey?r.code+' 待核路段':r.caseNo?'新增路线':'主图路线')+'　·　'+escapeText(areaTitle(r,true))+'　·　'+escapeText(lead?r.outcome||r.status:r.status)+'</div><b>'+escapeText(r.title)+'</b>'+
 (!lead?'　'+r.km+' km　↗ '+r.gain+' m':'')+
 '<p>'+escapeText(r.accessNote||r.review||r.desc||r.note)+'</p>'+
 (pics?'<div class="proofs">'+pics+'</div><figure hidden></figure>':'')+
 '<div class="refs">'+(key?button('open',key,lead?'查看关联骑行段':'地图定位'):'')+
 (r.k?refLink(r.survey&&!r.historical?'OSM 原图':window.publicAtlas?'路书与实拍':'原始路书',r.url):r.refId?button('reference',r.refId,'查看轨迹资料'):r.anchor?button('place',leads.indexOf(r),'定位参考地名 · '+r.anchor[0]):'')+refs+'</div></section>'
}
function caseFilters(input){
 let tab=0
 const bar=document.createElement('div');bar.className='caseFilters'
 const groups=[['全部',()=>[...routes,...leads,...supplements,...surveys]],['新增上图',()=>routes.filter(r=>r.caseNo)],['逐条核查',()=>leads],['越野车',()=>[...leads,...supplements].filter(r=>/越野车|汽车|四驱|自驾|autohome|越野穿越|摩托|越野路书|越野驾驶|坦克300|越野实拍/.test([r.refs,r.note,r.review].join(' ')))]]
 groups.push(['补充线索',()=>supplements],['待核路段',()=>surveys],['赛事开放',()=>routes.filter(r=>r.access)])
 if(!window.publicAtlas)groups.push(['有参考图',()=>leads.filter(r=>r.evidence?.length||r.photos?.length)])
 groups.forEach(([name,get],i)=>{
  const b=document.createElement('button')
  b.textContent=name+' '+get().length;b.ariaPressed=i===0
  b.onclick=()=>{bar.children[tab].ariaPressed=false;tab=i;b.ariaPressed=true;input.oninput()}
  bar.append(b)
 })
 $('total').before(bar)
 $('results').onclick=e=>{
  const b=e.target.closest('[data-proof]');if(!b)return
  const row=b.closest('section'),f=row.querySelector('figure')
  if(f.dataset.active===b.dataset.proof&&!f.hidden){f.hidden=true;return}
  const [path,author,url,caption]=leads.find(a=>a.caseNo===+row.dataset.case).evidence[+b.dataset.proof]
  f.dataset.active=b.dataset.proof;f.hidden=false
  f.innerHTML='<img src="'+escapeText(path)+'" alt="'+escapeText(caption)+'"><figcaption>'+escapeText(caption)+'　'+refLink('© '+author,url)+'</figcaption>'
  f.onclick=e=>{if(e.target.tagName==='IMG')f.hidden=true}
  f.scrollIntoView({block:'nearest'})
 }
 return ()=>groups[tab][1]()
}
if(!$('region').querySelector('[value="河北怀来"]'))$('region').add(new Option('河北怀来','河北怀来'))

