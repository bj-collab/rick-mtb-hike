let surfaceID=''
const colors=['#667890','#f06413','#1264ff']
const materials=['未标注','非铺装','铺装']
function selectSurface(r){
 surfaceID=r.surface?.length?r.k:''
 chartKey=''
}
function surfaceLegend(r){
 const el=$('surfaceLegend')
 el.hidden=!!r.survey||planning||!filtered.length
 if(el.hidden)return
 const enabled=surfaceID===r.k
 el.ariaPressed=enabled
 el.title=r.surface?.length?'切换路面分色，橙色包含土路、碎石与其他未铺装路面':'暂未匹配到有明确路面标签的连续路段'
 el.disabled=!r.surface?.length
 el.innerHTML=enabled?[1,2,0].map(k=>'<span><i style="background:'+colors[k]+'"></i>'+materials[k]+'</span>').join(''):el.disabled?'路面未标注':'路面分色'
}
$('surfaceLegend').onclick=()=>{
 surfaceID=surfaceID===current.k?'':current.k;chartKey='';surfaceLegend(current);plot();draw()
}
function surfaceInfo(r){
 if(!r.surface?.length)return ''
 const list=r.surface
 const km=t=>list.reduce((total,[a,b,v])=>total+(t===v?r.pts[b][3]-r.pts[a][3]:0),0)
 return '<details class="sources"><summary>路面依据 · 非铺装 '+km(1).toFixed(2)+' km　铺装 '+km(2).toFixed(2)+' km</summary><p>按轨迹与 OSM 路面标签匹配。灰色部分缺乏依据，未计入两类。路面可能已变化。</p>'+
 list.map(([a,b,t,ids])=>'<div><i style="background:'+colors[t]+'"></i>'+r.pts[a][3].toFixed(2)+'–'+r.pts[b][3].toFixed(2)+' km　'+materials[t]+'　'+ids.map(id=>link('OSM '+id,'https://www.openstreetmap.org/way/'+id)).join(' ')+'</div>').join('')+'</details>'
}
function surfaceAt(r,i){
 if(surfaceID!==r.k)return ''
 const s=r.surface.find(([a,b])=>a<=i&&i<=b)
 return '　'+materials[s?.[2]||0]
}

