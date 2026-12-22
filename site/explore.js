// Search only the places intersecting each recorded corridor. Distances are to label points.
const regionNames=districts.slice(1).map(d=>d[0])
for(const name of regionNames)if(!Array.from($('region').options).some(o=>o.value===name))$('region').add(new Option(name,name))
const normalize=v=>v.normalize('NFKC').toLowerCase().replace(/北京市?|自行车|骑行|路线|单车|周边|附近|途经|经过|公路车|[的，,。·—-]/g,' ').replace(/山地穿越/g,'穿越').replace(/瓜车/g,'gravel').trim()
const shortName=v=>v.length>2?v.replace(/(?:村|镇|乡|街道)$/,''):v
function terms(v){
 let s=normalize(v)
 for(const region of regionNames){
  const n=region.slice(0,-1)
  if(s.includes(n))s=s.replace(new RegExp(n+'(?!村|镇|乡|街道|河|山|公园|水库)区?','g'),' '+n+' ')
 }
 const chunks=[]
 const latin=t=>t&&/^[a-z]+$/.test(t)&&!['xc','gravel','mtb','strava','bilibili','wikiloc'].includes(t)
 for(const t of s.trim().split(/\s+/).filter(Boolean)){
  if(latin(t)&&latin(chunks.at(-1)))chunks[chunks.length-1]+=t
  else chunks.push(t)
 }
 return chunks
}
function areaTitle(r,full=false){
 const names=[r.place,...(r.areas||[]).filter(n=>n!==r.place)]
 return names.length===1?r.place:full?names.join('、'):names.length===2?names.join(' / '):r.place+' 等 '+names.length+' 区'
}
const districtMatch=(r,a)=>!a||r.place.includes(a)||r.areas?.some(n=>n.includes(a))
const localityText=p=>p[3]==='admin'?'途经 · '+p[0]:p[3]==='river'&&p[1]<20?'沿线 · '+p[0]:(p[1]<=500?'沿线 · ':'附近 · ')+p[0]+'　约 '+(p[1]<1000?Math.max(10,Math.round(p[1]/10)*10)+' m':(p[1]/1000).toFixed(1)+' km')
const resultsByRoute=new Map()
function rankRoute(r,q){
 const names=[...(r.nearby||[]),...(r.corridors||[])],main=[r.title,r.via].join(' ').toLowerCase()
 let score=0,place=null
 for(let word of q){
  if(regionNames.includes(word+'区')){if(!districtMatch(r,word+'区')&&!r.place.includes(word))return null;score+=20;continue}
  const w=shortName(word)
  let best=-1,match=null,placeRank=-Infinity
  if(main.includes(word)||main.includes(w))best=100
  else if([r.keys,r.place,r.desc,r.review,r.evidence,r.note,r.refs,r.author,r.status,r.url].join(' ').toLowerCase().includes(word))best=22
  if(w.length>=2)for(const point of names){
   let [n,meters,py]=point
   const full=n===word||py===word,exact=full||shortName(n)===w
   if(!exact&&!n.includes(w)&&!(w.length>=3&&py.includes(w)))continue
   const rank=(full?115:exact?90:60)-meters*.004+(point[3]==='admin'?1:0)
   if(rank>placeRank){match=point;placeRank=rank}
   if(rank>best)best=rank
  }
  if(best<0){
   let rest=word
   for(const t of ['碎石','非铺装','土路','河堤','环线','轻松','入门','穿越','爬坡','新手','山地','林道','gravel','xc']){
    if(rest.includes(t)&&r.keys?.includes(t))rest=rest.replaceAll(t,'')
   }
   if(rest===word)return null
   const sub=rankRoute(r,rest?[rest]:[])
   if(!sub)return null
   match=sub.place;best=sub.score
  }
  if(match)place=match
  score+=best
 }
 return {score,place}
}
function searchRoutes(){
 resultsByRoute.clear()
 const q=terms($('query').value)
 const kind=$('kind').value
 const pool=(kind==='survey'?surveys:kind?routes:allMapped).filter(r=>{
  if(r.km<1||kind==='added'&&!r.caseNo||kind==='regular'&&r.access||kind==='race'&&!r.access)return false
  if(onlySaved&&!saved.has(r.k)||!districtMatch(r,$('region').value)||['XC','Gravel'].includes(kind)&&r.bike!==kind||$('level').value&&r.level!==$('level').value)return false
  const hit=rankRoute(r,q)
  if(hit)resultsByRoute.set(r,hit)
  return !!hit
 })
 return pool.sort((a,b)=>Number(!!a.survey)-Number(!!b.survey)||resultsByRoute.get(b).score-resultsByRoute.get(a).score)
}
function matchHint(r){
 const point=resultsByRoute.get(r)?.place
 if(point)return '<button class="matchHint" title="定位到路线上的对应点">'+icon('pin')+localityText(point)+'</button>'
 return ''
}
let restoreScroll=0,related=[]
function backToList(){
 if(!body.classList.contains('inspecting'))return
 body.classList.remove('inspecting')
 $('inspect').replaceChildren()
 $('list').scrollTop=restoreScroll
 if(onlySaved&&!saved.has(current.k))filter()
}
function openSide(r,others=[],fit=false){
 selectSurface(r)
 if(planning)return
 cancelZoom()
 const refit=fit||world==='city'||world==='place'||zoom<12||body.classList.contains('small')
 if(!body.classList.contains('inspecting'))restoreScroll=$('list').scrollTop
 stop()
 body.classList.remove('hide','small','immersive')
 body.classList.add('inspecting')
 current=r;related=others
 filter(false)
 if(refit)focusRoute()
 else {world=r.k;fitted=false;draw()}
 const box=$('inspect')
 const locs=[...(r.corridors||[]).filter(p=>p[3]==='admin').slice(0,4),...r.nearby.filter(p=>p[1]<1800&&p[3]!=='peak').slice(0,6)]
 const match=resultsByRoute.get(r)?.place
 locs.sort((a,b)=>a[4]-b[4])
 if(match){if(locs.includes(match))locs.splice(locs.indexOf(match),1);locs.unshift(match)}
 const same=others.filter(x=>x!==r)
 box.innerHTML='<div class="inspectNav"><button id="backList">'+icon('left')+'路线列表</button><button id="sideFav" aria-label="收藏路线">'+icon('bookmark')+'</button></div>'+
 '<div class="inspectBody"><div class="eyebrow">'+areaTitle(r,true)+'　·　'+r.bike+'　·　'+r.level+'</div><h2>'+r.title+'</h2>'+
 '<div class="hero"><button id="zoomPhoto"><img id="scene" alt="'+r.title+'路线示意图"></button><button id="previous" aria-label="上一张">'+icon('left')+'</button><button id="next" aria-label="下一张">'+icon('left')+'</button><span id="photoCount"></span></div>'+
 '<div id="film">'+gallery()+'</div><div id="caption"></div>'+
 '<div class="summaryStats">'+[['里程',r.km.toFixed(1),'km'],['爬升',fmt(r.gain),'m'],['下降',fmt(r.down),'m']].map(([n,v,u])=>'<div>'+n+'<strong>'+v+' <small>'+u+'</small></strong></div>').join('')+'</div>'+
 (same.length?'<div class="also"><b>此处还有 '+same.length+' 条路线</b>'+same.map(a=>'<button data-other="'+a.k+'">'+a.title+icon('arrow')+'</button>').join('')+'</div>':'')+
 accessBlock(r)+surfaceInfo(r)+'<h3>路线概览</h3><p>'+r.desc+'</p><p class="via">'+r.via+'</p>'+(r.survey?'':'<p>'+r.note+'</p>')+
 (locs.length?'<h3>沿途与附近</h3><div class="stops">'+locs.map((a,i)=>'<button data-at="'+i+'">'+localityText(a)+'</button>').join('')+'</div><small>途经按乡镇街道边界判断，距离为轨迹到地名标记或河道的直线距离。点击可定位。</small>':'')+
 '<p>'+r.status+' · '+r.author+'<br>'+link(r.survey&&!r.historical?'OSM 路段':'查看路书',r.url)+r.refs.filter(v=>r.survey).map(v=>'　'+link(...v)).join('')+'</p><button class="fullDetail">展开完整详情 '+icon('expand')+'</button></div>'
 box.scrollTop=0
 $('backList').onclick=backToList
 const star=()=>{const on=saved.has(r.k);$('sideFav').setAttribute('aria-pressed',on);$('sideFav').title=on?'取消收藏':'收藏路线';document.querySelector('[data-k="'+r.k+'"] .fav')?.classList.toggle('on',on)}
 $('sideFav').onclick=()=>{saved.has(r.k)?saved.delete(r.k):saved.add(r.k);try{localStorage.guaSaved=JSON.stringify([...saved])}catch{}star()}
 star()
 let index=0
 function display(i){
  index=(i+r.photos.length)%r.photos.length
  const n=r.photos[index],source=photoCredits[r.k][n]
  $('scene').src='photos/photo'+r.k+n+'.jpg'
  $('photoCount').textContent=(index+1)+' / '+r.photos.length
  $('caption').innerHTML=link('查看路书与实拍 · '+source[0],source[1])
  $('caption').title=source[2]
  box.querySelectorAll('[data-photo]').forEach(btn=>{btn.ariaPressed=+btn.dataset.photo===index;if(+btn.dataset.photo===index){const strip=btn.parentNode;strip.scrollLeft=btn.offsetLeft-strip.offsetLeft-(strip.clientWidth-btn.offsetWidth)/2}btn.onclick=()=>display(+btn.dataset.photo)})
 }
 function selectPlacePhoto(point){
  if(window.publicAtlas||r.k!=='s'||!point)return
  const key=point[0].replace(/[村镇乡]$/,'')
  const ix=r.photos.findIndex(n=>photoCredits[r.k][n][2].includes(key))
  if(ix>=0)display(ix)
  else if(point[4]>11800)display(r.photos.length-1)
 }
 if(r.photos.length){display(0);selectPlacePhoto(match)}
 else{box.querySelector('.hero').hidden=true;$('film').hidden=true;$('caption').textContent='地形推算 · 暂无对应的骑行实拍'}
 
 $('previous').onclick=()=>display(index-1);$('next').onclick=()=>display(index+1)
 if(r.photos.length===1)$('previous').hidden=$('next').hidden=$('film').hidden=true
 $('zoomPhoto').onclick=box.querySelector('.fullDetail').onclick=()=>details(index)
 box.querySelectorAll('[data-other]').forEach(btn=>btn.onclick=()=>openSide(allMapped.find(a=>a.k===btn.dataset.other),others))
 box.querySelectorAll('[data-at]').forEach(btn=>btn.onclick=()=>{
  selectPlacePhoto(locs[+btn.dataset.at]);stop();cancelZoom();cursor=locs[+btn.dataset.at][4];locked=true
  if(mobile())body.classList.add('hide')
  const p=r.pts[cursor];cx=r.tile.dx+p[0];cy=r.tile.dy+p[1];fitted=false
  zoom=clamp(zoom,240,700);z0=alt(cx,cy)*exag();draw();plot();showTag(localityText(locs[+btn.dataset.at]))
 })
}

function showTag(text){
 const tag=$('placeTag')
 tag.textContent=text;tag.hidden=false
 tag.style.left=ox+'px';tag.style.top=(oy-28)+'px'
}
function focusAnchor(l){
 modal.close()
 if(planning)togglePlanner()
 backToList();stop();cancelZoom()
 if(mobile())body.classList.add('hide')
 $('query').value=l.anchor[0];filter()
 $('profile').hidden=true;dims();world='place';fitted=false;angle=0;setTilt(0)
 cx=l.anchor[1];cy=l.anchor[2];zoom=mobile()?105:185;z0=0
 showTag(l.anchor[0]+' · 仅定位地名，轨迹待核')
 draw()
}
function showReference(r,query){
 const photos=r.photos.map((n,i)=>'<button data-refphoto="'+i+'"><img alt="作者实拍 '+(i+1)+'" src="photos/photo'+r.refId+n+'.jpg"></button>').join('')
 show('<button id="toLibrary" class="link">‹ 返回资料库</button><h2>'+r.title+'</h2><p>'+r.status+' · '+r.km+' km · 仅供核查</p><img id="refMap" alt="卫星底图上的原始轨迹" src="thumbs/trace-'+r.refId+'.jpg"><p>橙线为记录轨迹，未核实通行条件。影像 © EOX · Sentinel-2 2020</p>'+(r.survey?'':'<p>'+r.note+'</p>')+(photos?'<img id="refPhoto" class="big" alt="作者实拍"><div class="mini">'+photos+'</div>':'')+'<p>'+link('原记录 · '+r.author,r.refs[0])+'</p>')
 if(photos){
  const select=i=>$('refPhoto').src='photos/photo'+r.refId+r.photos[i]+'.jpg'
  article.querySelectorAll('[data-refphoto]').forEach(btn=>btn.onclick=()=>select(+btn.dataset.refphoto))
  select(0)
 }
 $('toLibrary').onclick=()=>{$('library').click();$('lookup').value=query;$('lookup').oninput()}
}
