const $=s=>document.getElementById(s), body=document.body, mobile=()=>innerWidth<=760
const symbols={
 search:'M20 20l-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v6 M12 7v.4',
 pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 bookmark:'M5 4q0-2 2-2h10q2 0 2 2v18l-7-5-7 5z',map:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3z M9 3v15 M15 6v15',
 left:'M15 5 8 12l7 7',down:'M5 9l7 7 7-7',layers:'M2 8l10-5 10 5-10 5z M2 12l10 5 10-5 M2 16l10 5 10-5',
 expand:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',plus:'M4 12h16m-8-8v16',minus:'M4 12h16',
 focus:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0 M12 1v5m0 12v5M1 12h5m12 0h5 M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 rotate:'M5 8c-6 4-3 10 7 10 13 0 13-12 0-12H8 M12 2 8 6l4 4',play:'M6 3l14 9-14 9z',pause:'M6 4h4v16H6zM14 4h4v16h-4z',close:'M5 5l14 14M5 19 19 5',
 route:'M8 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M22 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M8 17h9a3 3 0 0 0 0-6H7a2.5 2.5 0 0 1 0-5h9',
 mountain:'M1 20l7-13 3 5 4-8 8 16z M8 20l3-8',arrow:'M4 12h16m-6-6 6 6-6 6'}
function icon(i){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" aria-hidden="true"><path d="'+symbols[i]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i))
const styles={sat:'卫星',day:'标准',night:'专业'}
let saved=new Set;try{saved=new Set(JSON.parse(localStorage.guaSaved||'[]'))}catch{}
let current=routes[0],filtered=routes,onlySaved=false,mode='day',angle=-.08,pitch=.79,zoom=1,cx=0,cy=0,z0=0,world='a',cursor=null,playing=false,rotating=false,frame=0,last=0
const city={x:116.5,y:40.31},rad=Math.PI/180,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),fmt=x=>x.toLocaleString('en-US')

function prepare(r){
 r.tile={dx:(r.x-116.5)*85,dy:(40.31-r.y)*111.1,span:2*Math.max(...r.points.map(p=>Math.max(Math.abs(p[0]),Math.abs(p[1]))),.01)}
 r.pts=r.points
 r.keys=[r.access,r.accessNote,r.status,r.caseNo?"新增":"",r.words,r.title,r.place,r.bike,r.level,r.author,r.id,r.via,r.desc,r.note,r.bike==='XC'?'山地 越野 mtb':'砾石',r.level==='轻松'?'入门 新手':'',r.gain>300?'爬坡':''].join(' ').toLowerCase()
 return r
}
routes.forEach(prepare)
surveys.forEach(prepare)
const allMapped=[...routes,...surveys]
const accessBlock=r=>r.access?'<div class="access"><b>'+r.access+'</b><p>'+r.accessNote+'</p>'+link('非赛时核查依据',r.accessURL)+'</div>':r.survey?'<div class="access"><b>'+r.code+' · '+(r.historical?'原始记录待核':'路网推算待核')+'</b><p>'+r.note+'</p></div>':''
const routeType=r=>r.access?'赛事 · 整圈待核':r.survey?r.code:r.bike
let planning=false,draft=null,fitted=true
function thumb(r){
 if(r.photos.length)return '<img loading="lazy" fetchpriority="low" decoding="async" src="photos/photo'+r.k+r.photos[0]+'.jpg" alt="'+r.title+'轨迹示意">'
 return '<svg class="shape" viewBox="-50 -50 100 100"><polyline fill="none" stroke="#2066dd" stroke-width="2.5" points="'+r.pts.filter((p,i)=>i%6===0).map(p=>[p[0]*90/r.tile.span,p[1]*90/r.tile.span].join(',')).join(' ')+'"/></svg>'
}
function findLocal(){
 const box=$('locations'),q=normalize($('query').value)
 box.hidden=true;box.replaceChildren()
 if(filtered.length||q.length<2||onlySaved)return
 const found=new Set()
 for(const [name,x,y] of [...places,...amenities]){
  if(!name.includes(q)||found.has(name))continue
  found.add(name)
  const btn=document.createElement('button');btn.innerHTML=icon('pin')
  btn.append(document.createTextNode(name+' · 地图定位'))
  btn.onclick=()=>{
   stop();if(mobile())body.classList.add('hide')
   $('profile').hidden=true;dims();world='place';fitted=false;angle=0;setTilt(0)
   cx=x*.001;cy=y*.001;zoom=mobile()?235:414;z0=alt(cx,cy)*exag();draw()
  }
  box.append(btn);if(found.size===3)break
 }
 box.hidden=!found.size
}
function filter(reset=true){
 if(reset){backToList();cancelZoom();$('placeTag').hidden=true}
 filtered=searchRoutes()
 findLocal()
 if(reset&&filtered.length){
  const best=filtered[0],changed=!filtered.includes(current)||$('query').value.trim()&&current!==best
  if(changed||filtered.length===1){
   stop();current=best;selectSurface(best);body.classList.remove('small');$('profile').hidden=false;focusRoute()
  }
  $('list').scrollTop=0
 }
 document.querySelectorAll('select').forEach(s=>s.classList.toggle('filtered',!!s.value))
 $('all').classList.toggle('chosen',!onlySaved);$('starred').classList.toggle('chosen',onlySaved)
 $('count').textContent=filtered.length
 $('list').innerHTML=filtered.map(r=>'<div role="button" tabindex="0" class="card '+(r===current?'selected':'')+'" data-k="'+r.k+'">'+thumb(r)+'<div><h3>'+r.title+'</h3><div class="sub"><span class="tag '+(r.survey?'review':r.access?'race':{轻松:'c',进阶:'b',挑战:'a'}[r.level])+'">'+(r.survey?'待核':r.level)+'</span>'+areaTitle(r)+' · '+routeType(r)+'</div><div class="metrics"><i>'+icon('route')+'</i>'+r.km.toFixed(1)+'<small>km</small><i>'+icon('mountain')+'</i>'+fmt(r.gain)+'<small>m</small>'+(r.caseNo?'<small class="newFlag">新</small>':'')+'</div>'+matchHint(r)+'</div><button title="'+(saved.has(r.k)?'取消收藏':'收藏路线')+'" class="fav '+(saved.has(r.k)?'on':'')+'">'+icon('bookmark')+'</button></div>').join('')||'<div class="empty">'+(onlySaved?'当前没有匹配的收藏。':!$('locations').hidden?'找到了地名，尚无同名实骑路线。点上方地名定位。':'试试“林道”“温榆河”或“碎石”。也可在资料库搜索待核线索。')+'<button id="clear">显示全部路线</button></div>'
 if($('clear'))$('clear').onclick=resetFilters
 document.querySelectorAll('.card').forEach(card=>{
  const r=allMapped.find(a=>a.k===card.dataset.k)
  card.onclick=e=>{if(e.target.closest('.matchHint')){openSide(r);$('inspect').querySelector('[data-at]')?.click();return}if(e.target.closest('.fav')){saved.has(r.k)?saved.delete(r.k):saved.add(r.k);try{localStorage.guaSaved=JSON.stringify([...saved])}catch{}filter();return} choose(r)}
  card.onkeydown=e=>{if(e.target===card&&['Enter',' '].includes(e.key)){e.preventDefault();choose(r)}}
 })
 $('note').hidden=!filtered.length
 $('profile').hidden=!filtered.length
 if(!filtered.length){stop();fullMapEmpty()}dims()
 $('note').innerHTML='<div class="row"><h3>'+(current.photos.length?'路线示意图':'路线说明')+'</h3><button class="link" id="detail">路线详情 '+icon('arrow')+'</button></div><p>'+(current.access?'【'+current.access+'】':current.survey?'【仅供核查】':'')+current.desc+'</p>'+gallery()
 $('detail').onclick=()=>details()
 bindGallery($('note'))
 surfaceLegend(current)
 $('routeTitle').textContent=current.title+(current.access?' · 整圈待核':current.survey?' · '+current.code:'')
 $('stats').innerHTML=[['总距离',current.km,'km'],['累计爬升',current.gain,'m'],['累计下降',current.down,'m'],['最高海拔',current.peak,'m']].map(([t,v,u])=>'<div>'+t+'<strong>'+fmt(v)+'</strong><span>'+u+'</span></div>').join('')
 $('chart').setAttribute('aria-valuemax',current.km)
 draw();plot()
}
function resetFilters(){surfaceID='';const empty=!filtered.length;onlySaved=false;$('query').value='';document.querySelectorAll('select').forEach(s=>s.value='');filter();if(empty)focusRoute()}
function gallery(){return '<div class="mini">'+current.photos.map((n,i)=>'<button data-photo="'+i+'"><img alt="查看路线示意图 '+(i+1)+'" src="photos/photo'+current.k+n+'.jpg"></button>').join('')+'</div>'}
function bindGallery(el){el.querySelectorAll('[data-photo]').forEach(e=>e.onclick=()=>details(+e.dataset.photo))}
const modal=$('dialog'),article=modal.querySelector('article')
function show(html){article.innerHTML=html;if(!modal.open)modal.showModal();modal.scrollTop=0}

function link(t,url){return '<a target="_blank" rel="noopener" href="'+url+'">'+t+' ↗</a>'}
function details(i=0){
 const r=current
 if(planning)return
 show('<h2>'+r.title+'</h2><div class="wide"><div>'+(r.photos.length?'<img class="big" src="photos/photo'+r.k+r.photos[i]+'.jpg" alt="路线示意图">'+gallery():thumb(r))+'<p>'+r.status+'　'+r.author+'　'+r.date+'</p><p id="photoOrigin"></p></div><div><b>'+areaTitle(r,true)+'　'+r.bike+'　'+r.level+'</b><h3>'+r.km+' km　↗ '+r.gain+' m　↘ '+r.down+' m</h3>'+accessBlock(r)+surfaceInfo(r)+'<p>'+r.via+'</p><p>'+r.desc+'</p><p>'+r.note+'</p><p>爬升依据 · '+(r.survey?'地形估算':r.caseNo||'opqstuv'.includes(r.k)?'GPX 分段平滑估算':'原记录或截取单圈')+'<br>地形格网估算 '+fmt(r.demRise)+' m，桥梁和陡坡附近可能偏差较大。</p><div class="refs">'+link(r.survey&&!r.historical?'OSM 路段':'原始路书',r.url)+r.refs.map(([title,url])=>link(title,url)).join('')+'</div></div></div>')
 const source=photoCredits[r.k]?.[r.photos[i]],origin=$('photoOrigin')
 origin.textContent='轨迹示意图 · '
 if(r.survey)origin.textContent=r.historical?'历史记录 · 未核实全程': 'OSM 路网轮廓 · 未核实实骑轨迹'
 if(source){
  const credit=document.createElement('a')
  credit.href=source[1];credit.target='_blank';credit.rel='noopener noreferrer'
  credit.textContent=source[0]+' · 查看原帖与实拍 ↗';credit.title=source[2]
  origin.append(credit,document.createElement('br'),document.createTextNode(source[2]))
 }
 bindGallery(article)
}
$('more').onclick=()=>details()
$('library').onclick=()=>{
 show('<h2>路线资料库</h2><div class="input">'+icon('search')+'<input id="lookup" type="search" placeholder="地名、平台、作者、路面或状态"></div><p id="total"></p><div id="results"></div>')
 const input=$('lookup'),pool=caseFilters(input)
 input.value=$('query').value
 input.oninput=()=>{
 const q=terms(input.value).map(v=>v.replace('小红书','xiaohongshu').replace('汽车之家','autohome').replace('b站','bilibili').replace('瓜途','gravelmaps'))
 let found=pool().map(r=>[r,rankRoute(r,q)]).filter(a=>a[1]).sort((a,b)=>b[1].score-a[1].score).map(a=>a[0])
 $('total').textContent='匹配 '+found.length+' 条　·　全库 '+routes.length+' 条上图，'+leads.length+' 条原候选，另有 '+supplements.length+' 条补充线索与 '+surveys.length+' 条路网待核段'
 $('results').innerHTML=found.map(caseCard).join('')
 article.querySelectorAll('[data-place]').forEach(btn=>btn.onclick=()=>focusAnchor(leads[+btn.dataset.place]))
 article.querySelectorAll('[data-reference]').forEach(btn=>btn.onclick=()=>showReference(leads.find(a=>a.refId===btn.dataset.reference),input.value))
 article.querySelectorAll('[data-open]').forEach(btn=>btn.onclick=()=>{modal.close();if(planning)togglePlanner();resetFilters();const r=allMapped.find(r=>r.k===btn.dataset.open);if(r.survey)$('kind').value='survey';openSide(r,[],true)})
 }
 input.oninput();input.focus()
}
$('close').onclick=()=>modal.close();modal.onclick=e=>{if(e.target===modal)modal.close()}
$('info').onclick=$('credits').onclick=()=>show('<h2>Rick的户外地图</h2><a href="routes/">浏览全部骑行路线 ↗</a><p>公开预览 · '+routes.length+' 条骑行记录，另有 '+surveys.length+' 条待核图线（含重叠）。蓝线为骑行轨迹，紫线为赛事记录，橙色虚线为待核路段。赛事不保证平时可骑。滚轮缩放，拖动平移，右键拖动改变朝向与倾角。指向海拔图查看位置，点击锁定，再点解除。按 / 搜索。</p><h3>路况与海拔</h3><p>轨迹和随行照片来自各路书作者，详见每条路线详情。里程和爬升来自原记录或 GPX 分段平滑估算，部分多圈记录截取单圈。地名匹配使用轨迹到地图标记的直线距离，沿线指 500 米内。曲线使用平滑后的 GPX 高程，路线附近采用约 30 米地形，外围按比例尺简化，垂直比例适当放大。路段可能改道或封闭，请勿直接用作通行依据。</p><h3>地图来源</h3><p>© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap contributors</a> · ODbL，Geofabrik 北京路网。地形来自 AWS Terrain Tiles / SRTM。彩色地形按坡度和高程着色。市域地形分级加载，垂直放大 1.55 倍。卫星中心分辨率约 70 / 26 / 10 米，最高级覆盖与离线北京区界相交的全部网格，河北外围按位置降级。卫星、标准、专业均可在图层菜单独立开关等高线。标准图可开启山地设色。专业图赭色为等高线，黄色虚线为小径或未铺装标记，红色虚线为限制路段。碎石串联以路网标签为准，规划结果不代表通行许可。</p><p>Sentinel-2 cloudless - <a href="https://s2maps.eu" target="_blank">https://s2maps.eu</a> by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2020) · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank">CC BY-NC-SA 4.0</a>。仅供非商业预览。</p>')
$('query').oninput=e=>{if(!e.isComposing)filter()};$('query').oncompositionend=()=>filter();document.querySelectorAll('select').forEach(e=>e.onchange=()=>filter())
$('all').onclick=resetFilters;$('starred').onclick=()=>{onlySaved=!onlySaved;filter()}
function choose(r){selectSurface(r);backToList();cancelZoom();if(planning){if(draft)focusRoute();else fullMap();return}current=r;$('side').scrollTop=0;if(mobile())body.classList.add('hide');body.classList.remove('small');$('profile').hidden=false;focusRoute();filter(false)}
document.onkeydown=e=>{if(e.key==='/'&&!planning&&document.activeElement!==$('query')&&!modal.open){e.preventDefault();backToList();body.classList.remove('hide');$('query').focus();resize()}if(e.key==='Escape'&&!modal.open){backToList();$('styles').hidden=true;$('layers').setAttribute('aria-expanded','false');locked=false;cursor=null;draw();plot()}}
const map=$('overlay'),ctx=map.getContext('2d'),pctx=$('plot').getContext('2d')
let padX=0,padY=0,W,H,D,ox,oy,viewW,viewH,renderer,mesh,cam,scene,renderID=0,locked=false
const T=THREE
try{renderer=new T.WebGLRenderer({canvas:$('terrain'),antialias:true});renderer.setClearColor(0x263d46);scene=new T.Scene();cam=new T.OrthographicCamera(-1,1,1,-1,.01,2000)}catch{pitch=0;$('three').disabled=true;$('three').title='当前浏览器未启用 WebGL'}
function dims(){
 W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio,2)
 let l=body.classList.contains('hide')||mobile()?0:$('side').getBoundingClientRect().right
 let h=$('profile').hidden?H:$('profile').offsetTop
 body.style.setProperty('--profileHeight',($('profile').hidden?0:$('profile').offsetHeight)+'px');viewW=W-l;viewH=h;ox=l+viewW*.49;oy=44+(h-44)*.50
}
function sizeCanvas(canvas,w,h){if(canvas.width!==Math.round(w*D)||canvas.height!==Math.round(h*D)){canvas.width=Math.round(w*D);canvas.height=Math.round(h*D)}canvas.getContext('2d').setTransform(D,0,0,D,0,0)}
function resize(){
 dims()
 padX=Math.round(Math.min(355,W*.23,440/D));padY=Math.round(Math.min(235,H*.26,340/D))
 let w=W+2*padX,h=H+2*padY
 for(const el of [map,$('terrain')]){
  Object.assign(el.style,{left:-padX+'px',top:-padY+'px',width:w+'px',height:h+'px'})
 }
 if(painter){map.removeAttribute('style');finishMotion();draw();plot();return}
 sizeCanvas(map,w,h);ctx.translate(padX,padY)
 if(renderer){renderer.setPixelRatio(D);renderer.setSize(w,h,false)}
 finishMotion();draw();plot()
}
let focal=0,eye=600,viewCam
function projection(){
 const blend=clamp((pitch-.82)/.39,0,1)*clamp((zoom-38)/80,0,1)
 focal=blend>.025?Math.max(1.9*zoom,.92*H/blend):0
 eye=focal?focal/zoom:600
}
function project(x,y,z=0){
 let u=x-cx,v=y-cy,s=Math.sin(angle),c=Math.cos(angle)
 const dz=z*exag()-z0,forward=-u*s+v*c,m=focal?zoom/Math.max(.08,1-(forward*Math.sin(pitch)+dz*Math.cos(pitch))/eye):zoom
 return [ox+m*(u*c+v*s),oy+m*(forward*Math.cos(pitch)-dz*Math.sin(pitch))]
}
function moveBy(a,b){b/=Math.cos(pitch);cx+=(a*Math.cos(angle)-b*Math.sin(angle))/zoom;cy+=(a*Math.sin(angle)+b*Math.cos(angle))/zoom}
function camera(){
 let s=Math.sin(angle),c=Math.cos(angle),v=Math.sin(pitch),q=Math.cos(pitch)
 cam.left=(-ox-padX)/zoom;cam.right=(W-ox+padX)/zoom;cam.top=(oy+padY)/zoom;cam.bottom=(oy-H-padY)/zoom
 let lens=cam
 if(focal){
  lens=viewCam??=new T.PerspectiveCamera()
  lens.aspect=(W+2*padX)/(H+2*padY);lens.fov=2*Math.atan((.5*H+padY)/focal)*180/Math.PI
  lens.near=Math.max(.005,eye*.08);lens.far=Math.min(850,eye*5.5)
  lens.setViewOffset(W+2*padX,H+2*padY,W/2-ox,H/2-oy,W+2*padX,H+2*padY)
 }
 renderer.setClearColor(mode==='night'?0x142431:0x90b7d7)
 lens.position.set(cx-s*v*eye,z0+q*eye,cy+c*v*eye);lens.up.set(s*q,v,-c*q);lens.lookAt(cx,z0,cy);lens.updateProjectionMatrix()
 renderer.render(scene,lens)
}
let hitLines=[],targets=[]
function dot(x,y,r,fill,stroke='#fff',width=2){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(width){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}}
function pill(x,y,text,bg='#16273a',fg='white',font='bold 12px Arial',h=23){
 ctx.font=font;let w=ctx.measureText(text).width+14
 ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,7);ctx.fillStyle=bg;ctx.fill();ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle=fg;ctx.fillText(text,x,y+.6)
}

// Distance is not proportional to sample index across a recording gap.
function sampleAt(r,km){
 if(!r.breaks?.length)return Math.round(km/r.km*(r.pts.length-1))
 let l=0,h=r.pts.length-1
 while(l<h){let m=(l+h)>>1;if(r.pts[m][3]<km)l=m+1;else h=m}
 return l&&km-r.pts[l-1][3]<r.pts[l][3]-km?l-1:l
}
function paintTracks(){
 let cityMode=zoom<12&&!planning
 $('north').querySelector('svg').style.transform='rotate('+(-angle)+'rad)'
 let scale=[.01,.02,.05,.1,.2,.3,.5,1,2,5,10,20,50,100].filter(k=>k*zoom<130).pop()||.01
 $('scale').style.width=Math.max(30,scale*zoom)+'px';$('scale').textContent=scale<1?Math.round(scale*1000)+' m':scale+' km'
 hitLines=[];targets=[]

 if(planning){paintSegments();labels((x,y,w,h)=>!occupiedPlan.some(a=>Math.abs(x-a[0])<w/2+22&&Math.abs(y-a[1])<h/2+16),occupiedPlan);return}
 for(let r of [...filtered].sort((l,r)=>2*((l===current)-(r===current))+Number(r.survey||false)-Number(l.survey||false))){
  if(earthOn&&r.survey&&r!==current)continue
  if(!inBox((r.tile.dx-r.tile.span)*1000,(r.tile.dy-r.tile.span)*1000,(r.tile.dx+r.tile.span)*1000,(r.tile.dy+r.tile.span)*1000)&&r!==current)continue
  let path=new Path2D(),pts=[],prev
  for(let i=0;i<r.pts.length;i++){
   const p=r.pts[i],x=p[0]+r.tile.dx,y=p[1]+r.tile.dy,a=at(x,y)
   pts.push(a);if(r.breaks?.includes(i)){path.moveTo(...a);prev=a;continue}if(!prev||Math.hypot(a[0]-prev[0],a[1]-prev[1])>.9){path.lineTo(...a);prev=a}
  }
  hitLines.push({r,pts})
  ctx.lineJoin=ctx.lineCap='round'
  if(r.survey)ctx.setLineDash([9,6]);else ctx.setLineDash([])
  let colored=typeof surfaceID!=='undefined'&&surfaceID===r.k&&r===current&&r.surface?.length
  let width=cityMode?3.4:r===current?5:r.survey?2.7:3.5
  for(let [color,w] of [['#102e5266',width+4.5],['#fff',width+2.6],[colored?'#667890':r.survey?'#d5690b':r.access?'#9052dd':r===current?'#1264ff':'#0caee8',width]]){
   ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke(path)
  }
  if(colored)for(const [a,b,type]of r.surface){
   ctx.beginPath();ctx.moveTo(...pts[a])
   for(let n=a+1;n<=b;n++)ctx.lineTo(...pts[n])
   ctx.strokeStyle=type===1?'#f06413':'#1264ff';ctx.lineWidth=width;ctx.stroke()
  }
 }
 ctx.setLineDash([])
 const occupied=[],free=(x,y,w,h)=>!occupied.some(a=>Math.abs(a[0]-x)<(a[2]+w)/2+7&&Math.abs(a[1]-y)<(a[3]+h)/2+5)
 const sprite=(...args)=>{if(typeof uiSymbols==='undefined')return false;uiSymbols.push(args);return true}
 for(let {r,pts} of hitLines.slice().reverse()){
  const mark=(x,y,w,h)=>occupied.push([x,y,w,h])
  if(cityMode){
   let [x,y]=pts[Math.floor(pts.length/2)],name=r.survey?r.code:r.title.split(' · ')[0],b=y+(r.k==='a'?-25:25)
   if(zoom*r.tile.span<125&&free(x,y,10,10)&&!sprite(r.k+':pin',x,y,'','#1469f6','',0))dot(x,y,5,'#1469f6')
   const w=name.length*12+16
   if(zoom*r.tile.span<125)mark(x,y,10,10)
   if(free(x,b,w,22)){
    const bg=r===current?'#1763ed':'white',fg=r===current?'white':'#1d3753'
    if(!sprite(r.k+':name',x,y,name,bg,fg,b-y))pill(x,b,name,bg,fg)
    mark(x,b,w,22);targets.push([x,b,r])
   }
   continue
  }
  if(r!==current)continue
  let [x,y]=pts[0],end=pts.at(-1)
  if(Math.hypot(x-end[0],y-end[1])>28){if(!sprite(r.k+':end',...end,'','#f05248','',0))dot(...end,7,'#f05248');mark(...end,25,25)}
  if(!sprite(r.k+':start',x,y,'','#12bd77','',0))dot(x,y,9,'#12bd77','#fff',3);mark(x,y,30,30)
  let step=steps(r.km)
  for(let km=step;km<r.km-.5;km+=step){
   let i=sampleAt(r,km),[a,b]=pts[i]
   if(free(a,b,30,24)){if(!sprite(r.k+':km'+km,a,b,''+km,'#16273a','white',0))pill(a,b,''+km);mark(a,b,30,24)}
  }
  for(let i=36;i<pts.length-6;i+=Math.max(18,Math.round(130/(zoom*.012)))){
   let [a,b]=pts[i],p=pts[i+4],q=pts[i-4]
   if(!free(a,b,14,14))continue
   ctx.save();ctx.translate(a,b);ctx.rotate(Math.atan2(p[1]-q[1],p[0]-q[0]));ctx.beginPath();ctx.moveTo(-3,-3);ctx.lineTo(2,0);ctx.lineTo(-3,3);ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke();ctx.restore()
  }
 }

 labels(free,occupied)
}
const districts=[['北京市',116.395,39.904],['怀柔区',116.63,40.32],['密云区',116.84,40.38],['平谷区',117.12,40.14],['昌平区',116.23,40.23],['延庆区',115.97,40.46],['门头沟区',116.1,39.94],['顺义区',116.65,40.13],['房山区',115.99,39.7],['大兴区',116.34,39.72],['通州区',116.66,39.9],['海淀区',116.29,39.97],['丰台区',116.29,39.86],['朝阳区',116.46,39.93],['石景山区',116.22,39.91],['西城区',116.37,39.92],['东城区',116.42,39.93]].map(([s,x,y])=>[s,(x-city.x)*85,(city.y-y)*111.1,0,'district'])

function updateTile(k){world=k}
function steps(km){return [.05,.1,.2,.5,1,2,5,10,20,50,100].find(v=>km/v<=7)||100}
function focusRoute(){
 $('placeTag').hidden=true;cancelZoom();
 stop();dims();fitted=true;if(pitch>.82)setTilt(.79);angle=pitch?-.08:0;projection()
 let t=current.tile;updateTile(current.k);cx=t.dx;cy=t.dy;z0=(current.pts.reduce((sum,p)=>sum+p[2],0)/current.pts.length/1000)*exag()
 zoom=1
 let ps=current.pts.map(p=>project(cx+p[0],cy+p[1],p[2]/1000)),xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1])
 let w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys)
 zoom=Math.min((viewW-(mobile()?86:150))/w,(viewH-130)/h)
 zoom=clamp(zoom,overviewZoom(),1700)
 moveBy(zoom*((Math.max(...xs)+Math.min(...xs))/2-ox),zoom*((Math.max(...ys)+Math.min(...ys))/2-oy))
 draw();plot()
}
function fullMapEmpty(){updateTile('city');dims();overview()}
function fullMap(){
 $('placeTag').hidden=true;cancelZoom();backToList();
 stop();if(mobile())body.classList.add('hide')
 body.classList.add('small');dims();updateTile('city');overview();draw()
}

function autoTile(){fitted=false}
// A rendered viewport extends beyond the screen. Reuse its compositor layer
// between camera commits. Coalesce tile arrivals and wheel events until idle.
const viewport=$('map')
let shiftX=0,shiftY=0,factor=1,moving=false,refreshTimer=0
function resetMotion(){
 moving=false;shiftX=shiftY=0;factor=1
 clearTimeout(refreshTimer);viewport.style.transform='translateZ(0)'
}
function finishMotion(){
 if(!moving)return
 moving=false;clearTimeout(refreshTimer);clearTimeout(panTimer);forceCommit=true;draw()
}
function shift(dx,dy,k=1){
 moving=true
 if(painter){
  alignView();alignPreview()
  clearTimeout(refreshTimer)
  const margin=Math.min(padX*factor-shiftX,padY*factor-shiftY,(W+padX)*factor+shiftX-W,(H+padY)*factor+shiftY-H)
  if((margin<0||factor>1.85)&&!inFlight&&performance.now()-lastRender>175&&(!zoomFrame||performance.now()-zoomInput<32))scheduleRender(false,null,true)
  else if(margin<Math.min(padX,padY)*.62||factor>1.55)scheduleAhead()
  refreshTimer=setTimeout(finishMotion,drag&&touches.size===1?145:105)
  return
 }
 shiftX=shiftX*k+dx;shiftY=shiftY*k+dy;factor*=k
 viewport.style.transform='translate3d('+shiftX+'px,'+shiftY+'px,0) scale('+factor+')'
 const left=padX*factor-shiftX,top=padY*factor-shiftY
 const right=(W+padX)*factor+shiftX-W,bottom=(H+padY)*factor+shiftY-H
 clearTimeout(refreshTimer)
 if(Math.min(left,right,top,bottom)<46||factor>1.95){
  finishMotion()
 }else if(!drag||touches.size>1){
  refreshTimer=setTimeout(finishMotion,105)
 }
}
function zoomAt(mult,x=ox,y=oy){
 let prev=zoom;zoom=clamp(zoom*mult,overviewZoom(),2600)
 let k=zoom/prev
 if(Math.abs(k-1)<1e-10)return
 moveBy((x-ox)*(k-1),(y-oy)*(k-1));limits();autoTile()
 shift(x*(1-k),y*(1-k),k)
}
function limits(){limitCamera()}
function setTilt(value){pitch=renderer?value:0;$('two').classList.toggle('active',!pitch);$('three').classList.toggle('active',!!pitch)}

function toggleView(v){const keep=cursor,run=playing,lock=locked
 if(world==="place"||world==="segment")z0=alt(cx,cy)*exag();setTilt(v);if(fitted&&world!=='city'){
  focusRoute();cursor=keep;locked=lock
  if(run)$('play').click()
 }else draw()}
$('two').onclick=()=>toggleView(0);$('three').title='切换 3D · 放大后再点一次进入低视角'
$('three').onclick=()=>{
 if((pitch>.65&&pitch<1.05)&&zoom>=110){
  fitted=false;z0=alt(cx,cy)*exag();setTilt(1.24);draw()
 }else toggleView(.79)
}
$('city').onclick=()=>{resetFilters();fullMap()}
$('north').onclick=()=>{rotating=false;$('rotate').classList.remove('active');angle=0;draw()}
$('fit').onclick=()=>{if(!planning&&!filtered.length)resetFilters();choose(current)}
$('sideToggle').onclick=()=>{body.classList.toggle('hide');resize()}
$('collapse').onclick=()=>{body.classList.toggle('small');resize()}
$('expand').onclick=()=>{let on=body.classList.toggle('immersive');body.classList.toggle('hide',on);body.classList.toggle('small',on);resize()}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#styles,#layers')){$('styles').hidden=true;$('layers').setAttribute('aria-expanded',false)}})
let drag=null,touches=new Map(),pinch=0
map.oncontextmenu=e=>e.preventDefault()
map.onpointerdown=e=>{
 $('placeTag').hidden=true
 if(!touches.size)finishMotion();map.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);drag={x:e.clientX,y:e.clientY,rotate:e.button===2||e.ctrlKey||e.shiftKey,moved:false};rotating=false;$('rotate').classList.remove('active')
}
map.onpointermove=e=>{
 let x=e.clientX,y=e.clientY
 if(drag){
  touches.set(e.pointerId,[x,y])
  if(touches.size>1){let [p,q]=[...touches.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);drag.moved=true;if(pinch)zoomAt(d/pinch,(p[0]+q[0])/2,(p[1]+q[1])/2);pinch=d;drag.moved=true;return}
  let dx=x-drag.x,dy=y-drag.y
  if(!drag.moved&&Math.hypot(dx,dy)<3)return
  drag.moved=true;drag.x=x;drag.y=y
  if(drag.rotate){finishMotion();fitted=false;angle+=dx*.007;setTilt(clamp(pitch+dy*.005,0,1.30));orientPreview();draw()}else{
   let oldX=cx,oldY=cy;moveBy(-dx,-dy);limits();autoTile()
   let u=oldX-cx,v=oldY-cy
   shift(zoom*(u*Math.cos(angle)+v*Math.sin(angle)),zoom*(-u*Math.sin(angle)+v*Math.cos(angle))*Math.cos(pitch))
  }
  return
 }
 if(touches.size||moving)return;if(planning){map.style.cursor=segmentNear(x,y)?'pointer':'grab';return}let h=near(x,y);map.style.cursor=h?'pointer':'grab'
 if(!locked&&!playing){let i=h&&h[0]===current?h[1]:null;if(cursor!==i){cursor=i;syncCursor()}}
}
map.onpointerup=e=>{
 touches.delete(e.pointerId);pinch=0
 if(drag&&!drag.moved&&!drag.rotate&&!moving){
  if(planning){let s=segmentNear(e.clientX,e.clientY);if(s)pick(s);drag=null;return}if(earthClick(e.clientX,e.clientY)){drag=null;return}let h=near(e.clientX,e.clientY)
     if(h)openSide(h[0],h[2])
   else {locked=false;cursor=null;draw(true);plot()}
 }
 if(drag?.moved){finishMotion();if(drag.rotate||!painter)draw()}drag=null
}
map.onpointerleave=()=>{if(!locked&&!playing&&!drag&&!moving){cursor=null;draw(true);plot()}}
map.onpointercancel=()=>{drag=null;touches.clear();pinch=0;finishMotion();draw()}
function pointInfo(){
 let n=current.pts,i=cursor||0,p=n[i],a=n[Math.max(0,i-6,current.breaks?.findLast(v=>v<=i)??0)],b=n[Math.min(i+6,n.length-1,(current.breaks?.find(v=>v>i)??n.length)-1)],g=100*(b[2]-a[2])/((Math.max(.00001,b[3]-a[3]))*1000)
 return {km:(current.breaks?.length?p[3]:i*current.km/(n.length-1)).toFixed(2),h:Math.round(p[2]),slope:Math.abs(g)<.05?'0.0':(g>0?'+':'')+g.toFixed(1)}
}

let chartKey='',chartInfo
function syncCursor(){
 let pos=hitLines.find(l=>l.r===current)?.pts[cursor],el=$('locator'),tip=$('tooltip'),cross=$('cross')
 el.hidden=tip.hidden=cross.hidden=!pos||!current.pts[cursor]
 if(el.hidden)return
 const p=pointInfo(),f=playing&&!current.breaks?.length?Math.min(1,progress)*(current.pts.length-1):cursor
 let points=hitLines.find(l=>l.r===current).pts
 let a=points[Math.floor(f)]||pos,b=points[Math.ceil(f)]||pos
 el.style.transform='translate3d('+(a[0]+(b[0]-a[0])*(f%1))+'px,'+(a[1]+(b[1]-a[1])*(f%1))+'px,0)'
 if(!chartInfo)return
 let {X,Y,w}=chartInfo,x=X(f),y=Y(current.pts[cursor][2])
 cross.style.transform='translate3d('+x+'px,0,0)';cross.firstChild.style.transform='translateY('+y+'px)'
 tip.textContent=p.km+' km　'+p.h+' m　'+p.slope+'%'+surfaceAt(current,cursor)
 tip.style.transform='translate3d('+clamp(x>w-260?x-255:x+12,0,Math.max(0,w-253))+'px,0,0)'
 $('chart').setAttribute('aria-valuenow',p.km);$('chart').setAttribute('aria-valuetext',tip.textContent)
}
function plot(){
 let el=$('plot'),w=el.clientWidth,h=el.clientHeight
 if(!h||!w||!W)return

 let key=[w,h,D,current.k,current.km,current.uid,surfaceID].join()
 if(key===chartKey)return
 chartKey=key
 sizeCanvas(el,w,h)

 let c=pctx,r=current,pts=r.pts,L=46,R=w-19,B=h-21,A=12
 let heights=pts.map(p=>p[2]),low=Math.min(...heights),high=Math.max(...heights),stepH=high-low>600?100:high-low>90?25:high-low>30?5:2,min=Math.floor(low/stepH)*stepH,max=Math.max(min+stepH,Math.ceil(high/stepH)*stepH)
 let X=i=>L+(R-L)*(r.breaks?.length?pts[i][3]/r.km:i/(pts.length-1)),Y=v=>B-(B-A)*(v-min)/(max-min)
 c.clearRect(0,0,w,h);c.font='11px Arial';c.fillStyle='#667789';c.textBaseline='middle';c.textAlign='right'
 const rows=h>115?3:2
 for(let i=0;i<=rows;i++){
  let v=min+(max-min)*i/rows,y=Y(v)
  c.fillText(Math.round(v)+' m',L-7,y);c.strokeStyle='#dce4eb';c.setLineDash([3,4]);c.lineWidth=1;c.beginPath();c.moveTo(L,y);c.lineTo(R,y);c.stroke()
 }
 c.setLineDash([]);c.textAlign='center'
 let step=steps(r.km)
 if(w<500)step*=2
 for(let d=0;d<r.km;d+=step){let a=L+d/r.km*(R-L);if(R-a>55)c.fillText(d+' km',a,B+14)}
 c.fillText(r.km.toFixed(1)+' km',R-3,B+14)
 let fill=c.createLinearGradient(0,A,0,B);fill.addColorStop(0,'#267cf57a');fill.addColorStop(1,'#2b86ff14')
 let start=0
 for(const end of [...(r.breaks||[]),pts.length]){
  const path=new Path2D()
  for(let i=start;i<end;i++)path.lineTo(X(i),Y(pts[i][2]))
  c.strokeStyle='#1768f5';c.lineWidth=2.35;c.lineJoin='round';c.stroke(path)
  path.lineTo(X(end-1),B);path.lineTo(X(start),B);path.closePath();c.fillStyle=fill;c.fill(path);start=end
 }
 if(surfaceID===r.k&&r.surface?.length){
  c.fillStyle='#76869a'
  let start=0
  for(const end of [...(r.breaks||[]),pts.length]){c.fillRect(X(start),B-3,X(end-1)-X(start),4);start=end}
  for(const [a,b,type] of r.surface){
   c.fillStyle=colors[type];c.fillRect(X(a),B-3,Math.max(1,X(b)-X(a)),4)
  }
 }
 chartInfo={X,Y,w};syncCursor()
}
function seek(e){
 if(playing)pause()
 let rect=$('chart').getBoundingClientRect()
 cursor=sampleAt(current,clamp((e.clientX-rect.left-46)/(rect.width-65),0,1)*current.km)
 follow();plot()
}
function follow(){
 if(painter&&inFlight){draw(true);return}
 let p=hitLines.find(o=>o.r===current)?.pts[cursor]
 if(p&&(p[0]<W-viewW+32||p[0]>W-38||p[1]<56||p[1]>viewH-30)){moveBy(p[0]-ox,p[1]-oy);draw()}else draw(true)
}
$('chart').onpointermove=e=>{if(!locked||e.buttons)seek(e)}
$('chart').onclick=e=>{locked=!locked;seek(e)}
$('chart').onpointerleave=()=>{if(!locked&&!playing){cursor=null;draw(true);plot()}}
$('chart').onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();locked=true;cursor=clamp((cursor||0)+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?50:5),0,current.pts.length-1);follow();plot()}}
function pause(){playing=false;$('play').innerHTML=icon('play')+'<span>轨迹回放</span>'}
function stop(){if($('placeTag'))$('placeTag').hidden=true;pause();locked=false;rotating=false;cursor=null;$('rotate').classList.remove('active')}
let progress=0
function tick(ms){
 frame=0;let delta=Math.min((ms-last)/1000,.1);last=ms
 if(rotating){fitted=false;angle+=.19*delta;orientPreview();draw()}
 if(playing){progress+=delta/36;cursor=sampleAt(current,Math.min(progress,1)*current.km);follow();if(progress>=1)pause()}
 if(playing||rotating)frame=requestAnimationFrame(tick)
}
function animate(){if(!frame)frame=requestAnimationFrame(tick)}
$('play').onclick=()=>{
 if(playing){pause();syncCursor();return}
 if(world==='city'||body.classList.contains('small'))choose(current)
 playing=true;locked=true;progress=current.breaks?.length?current.pts[cursor||0][3]/current.km:(cursor||0)/(current.pts.length-1);if(progress>=.999)progress=0
 $('play').innerHTML=icon('pause')+'<span>暂停回放</span>';animate()
}
$('rotate').onclick=()=>{rotating=!rotating;$('rotate').classList.toggle('active',rotating);if(rotating){if(!pitch)setTilt(.8);animate()}else draw()}
