// GIS overlay. Road tags, inferred surfaces and reported search areas stay separate.
let earthOn=false,earthPick=0,earthLikely=true,earthData=[],earthLoading=false
const soilKey=document.createElement('details')
soilKey.id='soilKey';soilKey.className='panel';soilKey.hidden=true
soilKey.innerHTML='<summary>土路显示</summary><div id="soilInfo" aria-live="polite"></div><div class="soilLegend"><span>路面标签</span><span>待核</span><span>接驳</span></div><label><input type="checkbox" id="soilMaybe" checked> 显示待核线索</label><div id="soilPlaces"></div><div class="soilActions"><button id="soilNext">下一段</button><button id="soilKM">导出 KML</button><button id="soilOff">关闭图层</button></div>'
body.append(soilKey)
const soilKinds=['','碎石','泥土','自然地面','未铺装','压实路','卵石','田间道 · 路面待核','影像线索 · 路面待核','位置参照 · 不可导航']
const soilSpots=[
 ['机场沿线',116.505,40.007,105,'紫色虚线仅标出部分辅路。高速、铁路与林带交错，未证实有连续土路。'],
 ['顺义',116.58467,40.189,295,'白庙村南侧田间有窄线，无法确认能穿出，已排除。'],
 ['昌平',116.38505,40.1,295,'北清路南侧农田与林地交界，未确认入口与路权。'],
 ['通州',116.7644,39.933,295,'高速南侧有棚区及田块，内部便道不作骑行推荐。'],
 ['大兴',116.58205,39.669,295,'南侧密集大棚，已排除棚间作业通道。']
]
function loadEarth(items){
 for(const r of items){
  let b=[Infinity,Infinity,-Infinity,-Infinity]
  for(const [x,y] of r[7]){b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}
  r[9]=b
 }
 earthData=items.sort((a,b)=>Number(b[8].length>1)-Number(a[8].length>1)||b[3]-a[3])
 painter?.postMessage({earthData})
 earthLoading=false
 soilIntro();draw()
}
function soilIntro(){
 const n=earthData.filter(a=>a[2]<7).length
 $('soilInfo').textContent=earthData.length?n+' 段有路面标签'+(earthLikely?' · '+earthData.filter(a=>a[2]===7||a[2]===8).length+' 段待核':'')+'。放大点选，蓝色接驳仅代表图上连通。':'正在读取本地路网…'
}
function soilToggle(on){
 if(on&&planning)togglePlanner()
 earthOn=on;earthPick=0;soilKey.open=on;soilKey.hidden=!on
 $('styles').hidden=true;$('layers').setAttribute('aria-expanded','false')
 $('layers').classList.toggle('soilActive',on)
 if(on){
  if(mobile()){body.classList.add('hide');resize()}
  soilIntro()
  if(!earthData.length&&!earthLoading){
   earthLoading=true
   const s=document.createElement('script');s.src='data/dirt.js'
   s.onerror=()=>{earthLoading=false;$('soilInfo').textContent='路网加载失败，关闭图层后可重试。'}
   document.head.append(s)
  }
 }
 draw()
}
function soilFocus(lon,lat,z){
 if(planning)togglePlanner()
 stop();cancelZoom();backToList();if(mobile())body.classList.add('hide')
 $('profile').hidden=true;dims();world='place';fitted=false;angle=0;setTilt(0)
 cx=(lon-116.5)*85;cy=(40.31-lat)*111.1;zoom=z;z0=0
 $('placeTag').hidden=true;draw()
}
function soilShow(r,fly){
 earthPick=r[0];soilKey.open=true
 let el=$('soilInfo'),a=r[7][r[7].length>>1],b=r[8],m=0
 for(let i=1;i<b.length;i++)m+=Math.hypot(b[i][0]-b[i-1][0],b[i][1]-b[i-1][1])
 const ref=r[2]===9
 const pos=[116.5+a[0]/85000,40.31-a[1]/111100]
 el.replaceChildren()
 let title=document.createElement('strong');title.textContent=r[1];el.append(title)
 if(ref)el.append('紫虚线仅沿辅路定位。铁路、围栏与高速出入口需要避让，未确认土路。')
 else{
  el.append(soilKinds[r[2]]+' · '+r[3]+' m · 估算爬升 '+r[6]+' m')
  const a=document.createElement('a');a.href='https://www.openstreetmap.org/way/'+r[0];a.target='_blank';a.rel='noopener noreferrer';a.textContent=' 查 OSM ↗'
  el.append(a,document.createElement('br'),b.length?(m?'沿路网约 '+Math.round(m)+' m 接铺装路':'端点与铺装路相接')+'，实际通行待核。':'无可靠铺装接驳，通行待核。')
 }
 title.title=pos.map(x=>x.toFixed(6)).join(', ')
 if(fly){
  const [x,y,u,v]=r[9]
  soilFocus(116.5+(x+u)/170000,40.31-(y+v)/222200,Math.max(36,Math.min(250,(mobile()?235:490)*1000/Math.max(u-x,v-y,1))))
 }else draw()
}
function earthClick(x,y){
 if(!earthOn||planning)return false
 x=(x-shiftX)/factor;y=(y-shiftY)/factor
 let best=(mobile()?14:8)/factor,id
 for(const [k,p] of earthHits.slice().reverse())for(let i=1;i<p.length;i++){
  let [a,b]=p[i-1],dx=p[i][0]-a,dy=p[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)))
  let d=Math.hypot(a+t*dx-x,b+t*dy-y)
  if(d<best){best=d;id=k}
 }
 const r=id&&earthData.find(t=>t[0]===id)
 if(!r||!earthLikely&&r[2]>=7)return false
 soilShow(r,false);return true
}
$('soilNext').onclick=()=>{
 let options=earthData.filter(r=>r[2]<7||earthLikely&&r[2]<9)
 if(options.length)soilShow(options[(options.findIndex(r=>r[0]===earthPick)+1)%options.length],true)
}
$('soilOff').onclick=()=>soilToggle(false)
$('soilMaybe').onchange=e=>{earthLikely=e.target.checked;earthPick=0;soilIntro();draw()}
soilSpots.forEach(([name,x,y,z,tip],i)=>{
 let btn=document.createElement('button');btn.textContent=name
 btn.onclick=()=>{
  earthLikely=$('soilMaybe').checked=true;earthPick=0
  soilFocus(x,y,i?z:mobile()?100:385);showTag(i?name+' · 白庙村南':'机场辅路 · 草场地附近')
  $('soilInfo').textContent=tip
 }
 if(i===1)$('soilPlaces').append('白庙村南')
 $('soilPlaces').append(btn)
})
function earthFile(){
 const list=earthData.filter(r=>r[2]<9&&(earthPick?r[0]===earthPick:(earthLikely||r[2]<7)&&inBox(...r[9])))
 const coord=p=>p.map(([x,y])=>(116.5+x/85000).toFixed(6)+','+(40.31-y/111100).toFixed(6)+',0').join(' ')
 const path=(title,p,color)=>'<Placemark><name>'+title.replace(/[&<>]/g,' ')+'</name><Style><LineStyle><color>ff'+color+'</color><width>4</width></LineStyle></Style><LineString><tessellate>1</tessellate><altitudeMode>clampToGround</altitudeMode><coordinates>'+coord(p)+'</coordinates></LineString></Placemark>'
 let lines=list.map(r=>path(r[1]+' · '+soilKinds[r[2]]+' · OSM '+r[0],r[7],r[2]<7?'1471f3':'58c8fc')+(r[8].length>1?path('路网接驳 · 通行待核',r[8],'ff7419'):'')).join('')
 if(!lines){$('soilInfo').textContent='当前范围没有可导出的路段，点「下一段」选一条土路。';return}
 const kml='<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Rick的户外地图 · 路面核查</name><description>© OpenStreetMap contributors · ODbL · 仅供对照，不作导航</description><LookAt><longitude>'+(116.5+cx/85)+'</longitude><latitude>'+(40.31-cy/111.1)+'</latitude><range>'+Math.round(H/zoom*1150)+'</range></LookAt>'+lines+'</Document></kml>'
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([kml],{type:'application/vnd.google-earth.kml+xml'}));a.download='Rick的户外地图-影像对照.kml';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
$('soilKM').onclick=earthFile;$('soilKM').title='在 Google Earth Pro 查看选中路段或当前视野'
function addSoilButton(box){
 const btn=document.createElement('button');btn.id='earthToggle';btn.type='button';btn.className=earthOn?'selectedStyle':''
 btn.setAttribute('aria-pressed',String(earthOn))
 btn.innerHTML='<span class="sample"><svg viewBox="0 0 64 48"><path d="M-8 34Q23 -4 37 25T68 9M4 40Q24 5 34 33T68 18" fill="none" stroke="#dce1aa" stroke-width="1"/><path d="M4 43C3 20 44 39 29 20S61 16 61 -5" stroke="#ffb548" stroke-width="4" fill="none" stroke-linecap="round"/></svg></span>土路显示'
 btn.onclick=()=>soilToggle(!earthOn)
 box.querySelector('.baseSelector').append(btn)
 const hd=document.createElement('button');hd.textContent='高清卫星 · 在线查看当前区域';hd.id='highView';hd.onclick=openOptics
 box.querySelector('.baseSelector').after(hd)
 let gl=document.createElement('a');gl.className='online';gl.textContent='Google 卫星对照 ↗';gl.target='_blank';gl.rel='noopener noreferrer'
 const update=()=>gl.href='https://www.google.com/maps/@?api=1&map_action=map&basemap=satellite&zoom='+clamp(Math.round(Math.log2(zoom*120)),8,19)+'&center='+(40.31-cy/111.1).toFixed(6)+'%2C'+(116.5+cx/85).toFixed(6)
 gl.onclick=gl.onpointerdown=update;update();box.append(gl)
}

// ArcGIS's published map stays in its own interactive viewer. No tile caching,
// re-projection or mixing imagery from different providers.
const opticView=document.createElement('dialog')
opticView.id='opticView'
opticView.innerHTML='<header><strong>高清卫星</strong><small>Esri · World Imagery (Clarity)　首次载入可能较慢，拖动查看周边</small><a target="_blank" rel="noopener noreferrer">新窗口 ↗</a><button type="button">返回路线</button></header><div>正在连接在线影像…</div>'
body.append(opticView)
opticView.querySelector('button').onclick=()=>opticView.close()
opticView.onclose=()=>opticView.querySelector('iframe')?.remove()
function openOptics(){
 $('styles').hidden=true;$('layers').setAttribute('aria-expanded','false')
 const x=116.5+cx/85,y=40.31-cy/111.1
 const d=clamp(W/(2*zoom),.32,2.6)
 const h=d*(H-60)/W
 const extent=[x-d/85,y-h/111.1,x+d/85,y+h/111.1].map(a=>a.toFixed(6)).join(',')
 const url='https://www.arcgis.com/apps/Embed/index.html?webmap=da10cf4ba254469caf8016cd66369157&extent='+extent+'&zoom=true&scale=true&theme=light'
 opticView.querySelector('a').href=url
 const viewer=document.createElement('iframe')
 viewer.title='高清卫星对照 · 单独缩放和拖动，不改变路线视角';viewer.src=url
 opticView.append(viewer);opticView.showModal()
}
const narrowView=matchMedia('(max-width:760px)')
narrowView.addEventListener('change',e=>{
 if(e.matches&&!planning){body.classList.add('hide');$('sideToggle').innerHTML=icon('search');resize()}
})

