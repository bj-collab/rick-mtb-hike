// Integrate wheel impulses in log scale. Only the last target is committed at rest.
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let zoomFrame=0,zoomTarget=0,lastStep=0,zoomX=0,zoomY=0,zoomInput=0
function cancelZoom(){
 if(!zoomFrame)return
 cancelAnimationFrame(zoomFrame);zoomFrame=0;finishMotion()
}
// Start the expensive full-quality pass when input goes quiet, while CSS is still easing.
function forecastPose(){
 const ratio=1/zoom-1/zoomTarget,du=(zoomX-ox)*ratio,dv=(zoomY-oy)*ratio/Math.cos(pitch)
 const [x,y]=constrainedCenter(cx+du*Math.cos(angle)-dv*Math.sin(angle),cy+du*Math.sin(angle)+dv*Math.cos(angle),zoomTarget)
 return {zoom:zoomTarget,cx:x,cy:y}
}
function equalForecast(s,a){
 return s?.forecast&&s.active===current.k&&s.mode===mode&&s.angle===angle&&s.pitch===pitch&&s.W===W&&s.H===H&&s.ox===ox&&s.oy===oy&&
 Math.abs(a.zoom-s.zoom)<.00001&&Math.hypot(a.cx-s.cx,a.cy-s.cy)*a.zoom<.02
}
function stepZoom(t){
 const dt=clamp(t-lastStep,2,48),remaining=Math.log(zoomTarget/zoom)
 lastStep=t
 const done=Math.abs(remaining)<.00065||t-zoomInput>360||reducedMotion.matches
 zoomAt(Math.exp(done?remaining:remaining*(1-Math.exp(-dt/58))),zoomX,zoomY)
 if(done){
  zoomFrame=0
  if(painter&&(equalForecast(inFlight,pose())||!inFlight&&equalForecast(displayed,pose()))){
   moving=false;clearTimeout(refreshTimer);clearTimeout(panTimer)
  }else finishMotion()
 }else if(painter&&!inFlight&&!planning&&t-zoomInput>60&&!equalForecast(displayed,forecastPose())){
  clearTimeout(panTimer)
  scheduleRender(false,forecastPose())
  zoomFrame=requestAnimationFrame(stepZoom)
 }
 else zoomFrame=requestAnimationFrame(stepZoom)
}
window.pendingZoom=()=>!!zoomFrame
function smoothZoom(delta,x=ox,y=oy){
 if(!delta)return
 $('placeTag').hidden=true
 if(rotating){rotating=false;$('rotate').classList.remove('active')}
 if(playing)pause()
 zoomInput=performance.now();zoomX=x;zoomY=y
 let base=zoomFrame?zoomTarget:zoom
 if((base-zoom)*delta<0)base=zoom
 zoomTarget=clamp(base*Math.exp(delta),overviewZoom(),2600)
 if(!zoomFrame){lastStep=zoomInput-6;zoomFrame=requestAnimationFrame(stepZoom)}
}
map.onwheel=e=>{
 e.preventDefault()
 const units=e.deltaMode===1?32:e.deltaMode===2?180:1
 smoothZoom(clamp(-e.deltaY*units*(e.ctrlKey?.009:.002),-.26,.26),e.clientX,e.clientY)
}
map.ondblclick=e=>smoothZoom(Math.log(1.55),e.clientX,e.clientY)
$('plus').onclick=()=>smoothZoom(Math.log(1.4));$('minus').onclick=()=>smoothZoom(-Math.log(1.4))
document.addEventListener('pointerdown',cancelZoom,true)
window.addEventListener('resize',cancelZoom)
// Screen-space labels keep a fixed type size while the buffered terrain scales.
const spriteLayer=document.createElement('div'),sprites=new Map()
spriteLayer.id='routeSymbols';spriteLayer.setAttribute('aria-hidden','true');clip.append(spriteLayer)
function updateSymbols(items){
 const live=new Set()
 for(const [key,x,y,title,bg,fg,offset] of items){
  live.add(key)
  let node=sprites.get(key)
  if(!node){
   node=document.createElement('span');sprites.set(key,node);spriteLayer.append(node)
   node.className=title?'routeBadge':'routeDot '+key.split(':')[1]
   node.textContent=title
   if(!reducedMotion.matches)node.animate([{opacity:0,scale:'.82'},{opacity:1,scale:'1'}],{duration:165,easing:'ease-out'})
  }
  node.style.background=bg;node.style.color=fg;node.point={x,y,offset}
 }
 for(const [key,node] of sprites)if(!live.has(key)){
  sprites.delete(key)
  if(reducedMotion.matches)node.remove()
  else node.animate([{opacity:1},{opacity:0}],{duration:105,fill:'forwards'}).onfinish=()=>node.remove()
 }
}
function positionSymbols(){
 const used=[]
 for(const [key,node] of sprites){
  let x=node.point.x*factor+shiftX,y=node.point.y*factor+shiftY+node.point.offset
  if(warp){
   const [a,b,c,d,e,f,h,i,j]=warp,u=node.point.x,v=node.point.y,k=h*u+i*v+j
   if(k<.04){node.style.opacity='0';continue}
   x=(a*u+b*v+c)/k;y=(d*u+e*v+f)/k+node.point.offset
  }
  const w=node.textContent?node.textContent.length*6+8:6
  const clash=factor<1&&node.textContent&&used.some(p=>Math.abs(x-p[0])<p[2]+w&&Math.abs(y-p[1])<25)
  const hidden=clash||x<-90||x>W+90||y<-36||y>H+36
  node.style.opacity=hidden?'0':'1'
  if(!hidden)used.push([x,y,w])
  node.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)'
 }
}
function near(x,y){
 // Same inverse transform as the displayed bitmap. Include complete segments between samples.
 const k=factor||1
 let px=(x-shiftX)/k,py=(y-shiftY)/k
 if(warp){
  const [a,b,c,d,e,f,h,i,j]=warp,A=a-x*h,B=b-x*i,D=d-y*h,E=e-y*i,det=A*E-B*D
  if(Math.abs(det)<1e-6)return null
  px=((x*j-c)*E-(y*j-f)*B)/det;py=((y*j-f)*A-(x*j-c)*D)/det
 }
 const pins=[]
 for(const [key,node] of sprites){
  if(!key.endsWith(':pin')||node.style.opacity==='0')continue
  const d=Math.hypot(px-node.point.x,py-node.point.y)*k
  if(d<13){const r=filtered.find(a=>a.k===key.split(':')[0]);if(r)pins.push([r,d])}
 }
 pins.sort((a,b)=>a[1]-b[1])
 for(const [a,b,r] of targets){
  if(!filtered.includes(r))continue
  const node=sprites.get(r.k+':name')
  if(node?.style.opacity==='0')continue
  const offset=node?.point.offset||0,dist=Math.abs((py-b)*k+offset*(k-1))
  if(Math.abs(px-a)*k<(node?node.textContent.length*6+8:42)&&dist<14)return [r,0,filtered.filter(l=>l===r||Math.hypot(l.tile.dx-r.tile.dx,l.tile.dy-r.tile.dy)*zoom<12)]
 }
 if(pins.length)return [pins[0][0],0,pins.map(p=>p[0])]
 let radius=(mobile()?17:11)/k,hits=[]
 for(const {r,pts} of hitLines){
  if(!r||!filtered.includes(r))continue
  let best=radius*radius,id=-1
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i]
   if((a[0]<px-radius&&b[0]<px-radius)||(a[0]>px+radius&&b[0]>px+radius)||(a[1]<py-radius&&b[1]<py-radius)||(a[1]>py+radius&&b[1]>py+radius)||r.breaks?.includes(i))continue
   const dx=b[0]-a[0],dy=b[1]-a[1]
   const f=clamp(((px-a[0])*dx+(py-a[1])*dy)/(dx*dx+dy*dy||1),0,1)
   const d=(px-a[0]-f*dx)**2+(py-a[1]-f*dy)**2
   if(d<=best){id=i-(f<.5?1:0);best=d}
  }
  if(id>=0)hits.push([r,id,best])
 }
 hits.sort((a,b)=>a[2]-b[2]||Number(b[0]===current)-Number(a[0]===current))
 return hits.length?[hits[0][0],hits[0][1],hits.map(h=>h[0])]:null
}

