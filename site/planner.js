let occupiedPlan=[],selected=[],worker,ready=false,busy=false,requestId=0,original,planData=null,extra=false
for(const s of segments){
 let xs=s.path.map(p=>p[0]),ys=s.path.map(p=>p[1])
 s.bounds=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]
 s.center=[(s.bounds[0]+s.bounds[2])/2000,(s.bounds[1]+s.bounds[3])/2000]
}
const byID=id=>segments.find(s=>s.id===Number(id))
const eligible=()=>segments.filter(s=>s.stone||extra)
const lengthText=m=>m>=1000?(m/1000).toFixed(2)+' km':Math.round(m)+' m'
function planInfo(msg,warn=false){
 $('planMsg').classList.toggle('warn',warn);$('planMsg').textContent=msg
}
function graphLoaded(packed){worker.postMessage({packed})}
function setupRouter(){
 if(worker)return
 const url=URL.createObjectURL(new Blob(['('+bootRouter.toString()+')()'],{type:'text/javascript'}))
 worker=new Worker(url);URL.revokeObjectURL(url)
 worker.onmessage=event=>{
  const data=event.data
  if(data.ready){ready=true;planInfo('选地图上的橙色碎石路，或从列表加入。可自动寻找顺路的下一段。');controls();return}
  if(data.id!==requestId||!planning)return
  busy=false
  if(data.fail||data.none||data.error){
   if(data.error)planInfo('路网计算异常，请重新打开页面。',true)
   else if(data.none)planInfo('附近没有找到可顺接的路段。可勾选其他土路，或手动选段。',true)
   else planInfo('第 '+data.fail+' 段与下一段未找到可用接驳，可能断路、方向受限或超出搜索范围。已保留上次方案。',true)
   controls();return
  }
  selected=pending.slice()
  if(data.add)selected.push(byID(data.add))
  planData=data
  showDraft()
 }
 worker.onerror=()=>{busy=false;planInfo('浏览器无法运行离线规划，请用新版 Edge 打开。',true)}
 let script=document.createElement('script');script.src='data/graph.js'
 script.onload=()=>script.remove()
 script.onerror=()=>planInfo('缺少离线路网文件 data/graph.js。',true)
 document.head.append(script)
}
let pending=[]
function calculate(list,auto=false){
 if(busy||!ready)return
 if(!list.length){clearDraft();return}
 pending=list;busy=true;controls()
 planInfo(auto?'对比附近路段的方向和接驳距离…':'沿骑行路网计算接驳…')
 worker.postMessage({id:++requestId,list,pool:auto?eligible().filter(s=>!list.includes(s)):null})
}
function pick(s){
 if(selected.includes(s)){jump(s);return}
 if(selected.length>=12){planInfo('本次最多选择 12 段，请先移除一段。',true);return}
 calculate([...selected,s])
}
function jump(s){
 stop();setTilt(0);angle=0;world='segment';fitted=false
 if(mobile())body.classList.add('hide')
 dims();[cx,cy]=s.center;z0=alt(cx,cy)*exag()
 let [x,y,r,b]=s.bounds;zoom=clamp(Math.min((viewW-100)*1000/(r-x),(viewH-105)*1000/(b-y)),10,1300)
 draw()
}
function controls(){
 $('autoNext').disabled=!ready||busy||!selected.length||selected.length>=12
 $('savePlan').disabled=busy||!draft
 $('demo').disabled=!ready||busy
 $('undo').disabled=busy||!selected.length
 $('selection').innerHTML=selected.map((s,i)=>row(s,i)).join('')
 listSegments()
}
function row(s,i){
 let chosen=i!==undefined
 return '<div class="pick"><i class="dot '+(s.stone?'':'earth')+'"></i><button class="jump" data-jump="'+s.id+'">'+(chosen?(i+1)+' · ':'')+s.name+'<small>'+s.kind+' · '+lengthText(s.len)+(s.both?'':' · 单向')+(chosen&&i?(planData.legs[2*i-1].len?'　接驳 '+lengthText(planData.legs[2*i-1].len):'　直接相连'):'')+'</small></button>'+(chosen?link('路段','https://www.openstreetmap.org/way/'+s.id):'')+'<button data-pick="'+s.id+'" '+(busy||!ready?'disabled':'')+'>'+(chosen?'移除':'加入')+'</button></div>'
}
function listSegments(center=false){
 let q=$('segQ').value.trim(),focus=center===true?[cx,cy]:selected.at(-1)?.center||[cx,cy]
 let dist=s=>Math.hypot(focus[0]-s.center[0],focus[1]-s.center[1])
 let rows=eligible().filter(s=>!selected.includes(s)&&[s.name,s.id,s.kind].join(' ').includes(q)).sort((a,b)=>dist(a)-dist(b))
 $('segNum').textContent='可选路段 · '+rows.length
 $('choices').innerHTML=rows.map(s=>row(s)).join('')||'<p>没有匹配的路段，试试附近的村名。</p>'
}
function clearDraft(){
 requestId++;busy=false;stop();selected=[];planData=null;draft=null;current=original||routes[0]
 $('profile').hidden=true;dims();planInfo('选择橙色碎石路。青绿色表示其他土路，蓝色表示路网接驳。')
 controls();fullMap();draw()
}
function togglePlanner(){
 backToList();cancelZoom()
 stop();planning=!planning;body.classList.toggle('planning',planning);$('planner').hidden=!planning
 $('plan').innerHTML=icon('route')+(planning?'退出串联':'碎石串联')
 body.classList.remove('hide','immersive','small');$('styles').hidden=true
 if(!planning){
  requestId++;busy=false;current=original;filter(false)
  if(filtered.length)choose(current);else fullMapEmpty()
  return
 }
 original=current
 if(draft){planInfo('');showDraft()}else{$('profile').hidden=true;fullMap();body.classList.remove('hide');dims();controls()}
 if(ready&&!draft)planInfo('选地图上的橙色碎石路，或从列表加入。');if(!ready)planInfo('首次打开，正在解压本地路网…')
 setupRouter()
}
$('planner').innerHTML='<div class="row"><h3>碎石串联</h3><button id="demo">试用示例</button><button id="exitPlan">退出</button></div><p>橙色为碎石，青绿为其他土路，蓝色为接驳。点名称定位，按加入顺序串联。</p><div class="row"><label><input id="extra" type="checkbox">包含其他土路</label><button id="resetPlan">清空</button><button id="undo">撤销</button></div><div id="selection"></div><div class="row"><button id="autoNext" class="primary">自动加一段</button><button id="savePlan">导出 GPX</button></div><div id="planMsg" role="status"></div><div class="input">'+icon('search')+'<input id="segQ" placeholder="搜路名、附近村名或 OSM 编号" type="search"></div><div class="row"><b id="segNum"></b><button id="nearby">地图中心附近</button></div><div id="choices"></div><p>路网推算，未经实骑。出发前核查开放情况、坡度和路面。'+link('数据说明','https://www.openstreetmap.org/copyright')+'</p>'
$('plan').onclick=$('exitPlan').onclick=togglePlanner
$('extra').onchange=e=>{extra=e.target.checked;listSegments();draw()}
$('demo').onclick=()=>calculate([byID(1071814829),byID(1071814830)])
$('resetPlan').onclick=clearDraft
$('undo').onclick=()=>calculate(selected.slice(0,-1))
$('autoNext').onclick=()=>calculate(selected,true)
$('segQ').oninput=listSegments
$('nearby').onclick=()=>{listSegments(true);$('choices').scrollTop=0}
$('planner').addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(b?.dataset.jump)jump(byID(b.dataset.jump))
 if(b?.dataset.pick){
  let s=byID(b.dataset.pick)
  if(selected.includes(s))calculate(selected.filter(t=>t!==s));else pick(s)
 }
})
function showDraft(){
 let {legs,km}=planData,all=legs.flatMap(l=>l.line)
 let gain=0,down=0,peak=-Infinity
 let xs=all.map(p=>p[0]),ys=all.map(p=>p[1])
 let u=(Math.min(...xs)+Math.max(...xs))/2,v=(Math.min(...ys)+Math.max(...ys))/2
 let size=clamp(Math.round(km*120),350,12000),points=[],i=1
 for(let j=0;j<size;j++){
  let d=km*j/(size-1)
  while(i<all.length-1&&all[i][3]<d)i++
  let a=all[i-1],b=all[i],t=(d-a[3])/Math.max(1e-9,b[3]-a[3])
  let lerp=k=>a[k]+t*(b[k]-a[k])
  points.push([lerp(0)-u,lerp(1)-v,lerp(2),d])
 }
 let z=points.map(p=>p[2]),span=clamp(Math.round(.025*size/km),1,24),lastZ=z[0]
 points.forEach((p,i)=>{
  p[2]=z.slice(Math.max(0,i-span),i+span+1).reduce((a,b)=>a+b,0)/(Math.min(size,i+span+1)-Math.max(0,i-span))
  peak=Math.max(peak,p[2])
  let diff=p[2]-lastZ
  if(Math.abs(diff)>=3||i===size-1){if(diff>0)gain+=diff;else down-=diff;lastZ=p[2]}
 })
 current=draft=prepare({k:'plan',uid:requestId,title:'串联草案 · '+selected.length+' 段',km:+km.toFixed(2),gain:Math.round(gain),down:Math.round(down),peak:Math.round(peak),x:116.5+u/85,y:40.31-v/111.1,points})
 const conn=legs.reduce((sum,l,i)=>sum+(i%2?l.len:0),0)
 const check=Math.max(1,Math.ceil(.1*(size-1)/km))
 let steep=0
 for(let k=check;k<size;k++){
  const d=points[k][3]-points[k-check][3]
  if(d>=.099)steep=Math.max(steep,Math.abs(points[k][2]-points[k-check][2])/(d*10))
 }
 let stone=selected.reduce((sum,s)=>sum+(s.stone?s.len:0),0)
 planInfo('已选碎石 '+lengthText(stone)+' · 路网接驳 '+lengthText(conn)+'。'+(conn>km*500?'接驳超过半程，建议检查绕行。':'')+(steep>=15?'局部约 100 米平均坡度达 '+Math.round(steep)+'%，可能需要推车。':'')+'地形估算，需核查。',steep>=15||conn>km*500)
 controls();$('selection').scrollTop=$('selection').scrollHeight
 body.classList.remove('small');$('profile').hidden=false
 $('routeTitle').textContent=draft.title;$('chart').setAttribute('aria-valuemax',draft.km)
 $('stats').innerHTML=[['总距离',draft.km,'km'],['估算爬升',draft.gain,'m'],['估算下降',draft.down,'m'],['最高海拔',draft.peak,'m']].map(([k,n,u])=>'<div>'+k+'<strong>'+n+'</strong><span>'+u+'</span></div>').join('')
 if(mobile())body.classList.add('hide')
 focusRoute()
}
$('savePlan').onclick=()=>{
 if(!draft)return
 let pts=planData.legs.flatMap((l,i)=>l.line.slice(i?1:0)).map(([x,y,z])=>'<trkpt lat="'+(40.31-y/111.1).toFixed(7)+'" lon="'+(116.5+x/85).toFixed(7)+'"><ele>'+z+'</ele></trkpt>').join('')
 let xml='<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Rick的户外地图" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>碎石串联草案 · 未实骑</name><desc>© OpenStreetMap contributors ODbL · SRTM · OSM ways '+selected.map(s=>s.id).join(',')+' · 请先核实通行</desc><trkseg>'+pts+'</trkseg></trk></gpx>'
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([xml],{type:'application/gpx+xml'}));a.download='碎石串联草案-'+draft.km+'km.gpx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}

function paintSegments(){
 occupiedPlan=[];surfaceHits=[]
 ctx.save();ctx.lineCap=ctx.lineJoin='round'
 function line(pts,col,w,strong=false){
  let path=new Path2D()
  for(let p of pts)path.lineTo(...p)
  ctx.strokeStyle=strong?'#fff':'#172227aa';ctx.lineWidth=w+(strong?3:1.7);ctx.stroke(path)
  ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke(path)
 }
 for(let s of eligible()){
  if(selected.includes(s)||!inBox(...s.bounds))continue
  let pts=s.path.map(([x,y])=>at(x*.001,y*.001)),color=s.stone?'#ffa01f':'#1abda9'
  surfaceHits.push([s,pts])
  ctx.globalAlpha=draft?.62:1
  if(zoom*s.len<14000){dot(...pts[Math.floor(pts.length/2)],s.stone?5.5:4,color,'#fff',1.5)}
  else line(pts,color,s.stone?4.7:3.5)
 }
 ctx.globalAlpha=1
 if(draft){
  hitLines.push({r:draft,pts:draft.pts.map(p=>at(p[0]+draft.tile.dx,p[1]+draft.tile.dy))})
  let markers=[]
  planData.legs.forEach((l,i)=>{
   const pts=l.line.map(p=>at(p[0],p[1])),s=selected[i/2]
   line(pts,i%2?'#115dff':s.stone?'#f88408':'#00ad91',i%2?5.4:6.2,true)
   if(s){let p=pts[Math.floor(pts.length/2)];markers.push([...p,(i/2+1)+' · '+lengthText(l.len)])}
   else if(l.len>70&&zoom*l.len>40000)markers.push([...pts[Math.floor(pts.length/2)],'接驳 '+lengthText(l.len)])
   let last=pts[0]
   for(let j=1;j<pts.length;j++){
    let [x,y]=pts[j],q=pts[j-1]
    if(Math.hypot(x-last[0],y-last[1])<89)continue
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(y-q[1],x-q[0]));ctx.beginPath();ctx.moveTo(-3,-3);ctx.lineTo(1,0);ctx.lineTo(-3,3);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();ctx.restore();last=pts[j]
   }
  })
  for(let [x,y,name] of markers){
   let n=[-24,24,-48].find(off=>occupiedPlan.every(p=>Math.abs(x-p[0])>95||Math.abs(y+off-p[1])>24))
   if(n){pill(x,y+n,name,name.startsWith('接驳')?'#115dff':'#132539');occupiedPlan.push([x,y+n,110,30])}
  }
  dot(...hitLines[0].pts[0],7,'#15b07c');dot(...hitLines[0].pts.at(-1),7,'#ea5043')
 }
 ctx.restore()
}
function segmentNear(x,y){
 let best,d=13
 for(let [s,pts] of surfaceHits){
  for(let i=1;i<pts.length;i++){
   let [a,b]=pts[i-1],u=pts[i][0]-a,v=pts[i][1]-b
   let t=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v||1),0,1)
   let r=Math.hypot(x-a-t*u,y-b-t*v)
   if(r<d){d=r;best=s}
  }
 }
 return best
}

