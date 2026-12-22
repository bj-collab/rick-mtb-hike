// Retain the last complete view. A single worker draws ahead of the viewport.
// The input canvas never moves, even when a fast pan leaves the cached rectangle.
let painter=null,queued=false,inFlight=null,displayed=null,frameStats=null,lastRender=0
let terrainView,roadView,labelView,panTimer=0
const underlay=document.createElement('img')
const clip=document.createElement('div')
clip.id='clipMap';viewport.before(clip)
underlay.id='coarse';underlay.alt='';clip.append(underlay,viewport)
const pose=()=>({W,H,D,padX,padY,ox,oy,viewW,viewH,cx,cy,z0,zoom,angle,pitch,mode,focal})
function alignPreview(){
 if(moving){
  const km=[.01,.02,.05,.1,.2,.3,.5,1,2,5,10,20,50,100].filter(k=>k*zoom<130).pop()||.01
  const el=$('scale'),text=km<1?Math.round(km*1000)+' m':km+' km'
  if(el.textContent!==text)el.textContent=text
  el.style.width=Math.max(30,km*zoom)+'px'
 }
 const style=mode==='day'&&layer('relief')?'image':mode
 if(underlay.dataset.style!==style){
  underlay.dataset.style=style;underlay.src=regionTex[style]
  body.style.backgroundColor=mode==='day'&&!layer('relief')?'#e7e9db':mode==='night'?'#182425':'#405641'
 }
 const c=Math.cos(angle),s=Math.sin(angle),p=Math.cos(pitch),z=zoom/16
 const a=-108-cx,b=-108-cy
 const x=ox+zoom*(a*c+b*s),y=oy+zoom*((b*c-a*s)*p+z0*Math.sin(pitch))
 underlay.style.transform='matrix('+[z*c,-z*s*p,z*s,z*c*p,x,y].join(',')+')'
}
function alignView(){
 const last=displayed
 if(!last)return
 const c=Math.cos(angle),s=Math.sin(angle),a=last.cx-cx,b=last.cy-cy
 factor=zoom/last.zoom
 shiftX=ox-factor*last.ox+zoom*(a*c+b*s)
 shiftY=oy-factor*last.oy+zoom*((b*c-a*s)*Math.cos(pitch)+(z0-last.z0)*Math.sin(pitch))
 const transform=previewCamera(last)
 positionSymbols()
 if(labelView){
  const fading=Math.abs(Math.log(factor))
  labelView.style.opacity=String(clamp(1-Math.max(0,fading-.11)*1.6,.12,1))
 }
 viewport.style.transform=transform||'translate3d('+shiftX+'px,'+shiftY+'px,0) scale('+factor+')'
}
function initRenderer(){
 if(!renderer||!window.OffscreenCanvas||!window.Worker||!window.ImageBitmapRenderingContext)return
 const url=URL.createObjectURL(new Blob([renderCode],{type:'text/javascript'}))
 try{
  painter=new Worker(url)
  painter.onmessage=acceptFrame
  painter.onerror=e=>useLocal(e.message)
  painter.postMessage({init:{routes:allMapped,segments,places,amenities,landFiles,vectors,satFiles,regionTex},base:location.protocol==='file:'?'':new URL('maps/',location.href).href})
  terrainView=document.createElement('canvas');roadView=document.createElement('canvas');labelView=document.createElement('canvas');labelView.id='mapNames'
  viewport.insertBefore(terrainView,$('locator'));viewport.insertBefore(roadView,$('locator'));viewport.insertBefore(labelView,$('locator'))
  viewport.after(map);map.classList.add('fixedInput');$('terrain').hidden=true
  for(const el of [terrainView,roadView,labelView])el.className='buffer'
  alignPreview()
 }catch(e){useLocal(e)}
 finally{URL.revokeObjectURL(url)}
}
function useLocal(reason){
 $('boot')?.remove();console.warn('已切回兼容绘制模式',String(reason).slice(0,370))
 painter?.terminate();painter=null;queued=false;inFlight=null;displayed=null
 loading.clear();cache.clear();grids.fill(null)
 updateSymbols([]);terrainView?.remove();roadView?.remove();labelView?.remove()
 viewport.insertBefore(map,$('locator'));map.classList.remove('fixedInput');$('terrain').hidden=false
 resetMotion();resize()
}
function scheduleRender(prefetch=false,forecast=null,quick=false){
 if(!painter)return
 if(inFlight){queued=true;return}
 limitCamera()
 if(!displayed)alignPreview()
 loading.add('frame')
 projection()
 inFlight={...pose(),...forecast,earthOn,earthPick,earthLikely,surfaceID,prefetch,forecast:!!forecast,planning,rotating:quick||rotating||!!drag?.rotate&&drag.moved,active:current.k,
  ids:filtered.map(r=>r.k),selection:selected.map(s=>s.id),extra,draft:planning?draft:null,planData:planning?planData:null,
  layers:{...baseDefaults[mode]}}
 if(inFlight.rotating){
  inFlight.D=Math.min(D,1)
  inFlight.padX=Math.min(padX,120);inFlight.padY=Math.min(padY,90)
 }
 lastRender=performance.now()
 if(window.publicAtlas&&!displayed&&!prefetch){inFlight.coarse=true;queued=true}
 painter.postMessage(inFlight)
}
function scheduleAhead(){
 if(zoomFrame&&performance.now()-zoomInput>28)return
 clearTimeout(panTimer)
 if(!painter||inFlight)return
 const delay=Math.max(0,140-(performance.now()-lastRender))
 if(delay)panTimer=setTimeout(()=>{if(moving&&!inFlight)scheduleRender(true)},delay)
 else scheduleRender(true)
}
function acceptFrame({data:d}){
 if(!painter)return
 if(d.refresh){if(!moving&&!rotating&&!drag?.moved&&!tiltFrame)draw();return}
 if(d.failure){useLocal(d.failure);return}
 if(d.need){tile(d.need);return}
 if(d.missing){missing.add(d.missing);return}
 if(d.height){cache.set(d.height,{n:d.n,grid:d.grid});return}
 const s=inFlight
 inFlight=null
 loading.delete('frame')
 if(d.warmed){
  for(const k of cache.keys())if(!d.heights.includes(k))cache.delete(k)
  if(queued){queued=false;scheduleRender(false,null,!!tiltFrame)}
  return
 }
 // Never install a previous selection or layer on top of newer results.
 const obsolete=s.earthOn!==earthOn||s.earthPick!==earthPick||s.earthLikely!==earthLikely||s.surfaceID!==surfaceID||s.W!==W||s.H!==H||s.mode!==mode||s.active!==current.k||s.planning!==planning||
  (s.draft?.uid!==draft?.uid&&planning)||s.ids.join()!==filtered.map(r=>r.k).join()||
  Object.keys(s.layers).some(k=>s.layers[k]!==layer(k))
 const error=t=>Math.abs(Math.log(t.zoom/zoom))*W+Math.hypot(cx-t.cx,cy-t.cy)*zoom
 if(obsolete||(moving&&displayed&&!s.forecast&&error(s)>error(displayed)+50)){
  d.landBitmap.close();d.roadBitmap.close();d.labelBitmap?.close()
 }else{
  for(const [el,bitmap] of [[terrainView,d.landBitmap],[roadView,d.roadBitmap],[labelView,d.labelBitmap]]){
   if(!bitmap)continue
   if(el.width!==bitmap.width)el.width=bitmap.width
   if(el.height!==bitmap.height)el.height=bitmap.height
   Object.assign(el.style,{left:-s.padX+'px',top:-s.padY+'px',width:s.W+2*s.padX+'px',height:s.H+2*s.padY+'px'})
   el.getContext('bitmaprenderer').transferFromImageBitmap(bitmap)
  }
  stamp++;frameStats={tiles:d.tiles,planes:d.planes,ms:performance.now()-lastRender}
  detail=d.detail;contour=d.contour
  for(const k of cache.keys())if(!d.activeHeights.includes(k))cache.delete(k)
  grids.fill(null)
  for(const [k,o] of cache)if(k.startsWith('h12_')){let [,i,j]=k.split('_').map(Number);grids[i*12+j]=o}
  const unpack=a=>Array.from({length:a.length/2},(_,i)=>[a[2*i],a[2*i+1]])
  const route=k=>k==='plan'?draft:allMapped.find(r=>r.k===k)
  earthHits=(d.earthLines||[]).map(([i,v])=>[i,unpack(v)])
  hitLines=d.hits.map(([k,v])=>({r:route(k),pts:unpack(v)}))
  targets=d.points.map(([x,y,k])=>[x,y,route(k)])
  surfaceHits=d.surfaces.map(([id,v])=>[byID(id),unpack(v)])
  $('credits').textContent=d.credits;$('scale').textContent=d.scale;$('scale').style.width=d.width
  $('north').querySelector('svg').style.transform='rotate('+(-s.angle)+'rad)'
  if(displayed&&!reducedMotion.matches&&Math.abs(Math.log(s.zoom/displayed.zoom))>.1){
   labelView.getAnimations().forEach(a=>a.cancel())
   labelView.animate([{opacity:Math.min(.68,+labelView.style.opacity)},{opacity:1}],{duration:125,easing:'ease-out'})
  }
  updateSymbols(d.symbols)
  $('boot')?.remove();displayed=s
  alignPreview();alignView();syncCursor()
  if(!moving&&!queued&&Math.abs(factor-1)<.0001&&s.forecast)alignView()
 }
 if(queued){queued=false;scheduleRender(false,null,!!tiltFrame)}
 else if(moving&&displayed&&error(displayed)>Math.min(padX,padY)*.8)scheduleAhead()
}
