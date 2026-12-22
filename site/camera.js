// Reproject the last complete frame around the focus plane between terrain renders.
// The worker still renders real depth and replaces the approximation at rest.
let tiltFrame=0,tiltEnd=0,warp=null
function previewCamera(last){
 warp=null
 if(!last||last.active!==current.k||last.mode!==mode||last.W!==W||last.H!==H)return
 if(last.pitch===pitch&&last.angle===angle)return
 const delta=angle-last.angle,c=Math.cos(delta),s=Math.sin(delta),cp=Math.cos(pitch),prev=Math.cos(last.pitch)
 const u=zoom*((last.cx-cx)*Math.cos(angle)+(last.cy-cy)*Math.sin(angle))
 const v=zoom*((last.cy-cy)*Math.cos(angle)-(last.cx-cx)*Math.sin(angle))
 if(Math.hypot(u,v)>W||Math.abs(delta)>1.3)return
 projection()
 const lens=last.focal?Math.tan(last.pitch)/last.focal:0
 const depth=focal?Math.sin(pitch)/focal:0
 const f=factor,a=c*f,b=s*f/prev+u*lens,d=-s*f,e=c*f/prev+v*lens
 const h=-depth*d,i=lens-depth*e,j=1-depth*v
 const A=a+ox*h,B=b+ox*i,C=u+ox*j-A*last.ox-B*last.oy
 const D=d*cp+oy*h,E=e*cp+oy*i,F=v*cp+oy*j-D*last.ox-E*last.oy
 const J=j-h*last.ox-i*last.oy
 warp=[A,B,C,D,E,F,h,i,J]
 return 'matrix3d('+[A,D,0,h,B,E,0,i,0,0,1,0,C,F,0,J].join(',')+')'
}
function orientPreview(){
 limitCamera()
 if(!painter||!displayed)return
 alignPreview();alignView()
 $('north').querySelector('svg').style.transform='rotate('+(-angle)+'rad)'
}
function stopTilt(){
 if(!tiltFrame)return
 cancelAnimationFrame(tiltFrame);tiltFrame=0;draw()
}
function easeTilt(target){
 stopTilt();cancelZoom()
 if(!painter||!displayed||reducedMotion.matches||Math.abs(target-pitch)<.01){toggleView(target);return}
 const start=performance.now(),from=pitch
 tiltEnd=target
 if(world==='place'||world==='segment'||target>1)z0=alt(cx,cy)*exag()
 if(target>1)fitted=false
 function step(t){
  const u=clamp((t-start)/350,0,1)
  setTilt(from+(target-from)*u*u*(3-2*u))
  orientPreview()
  if(u<1){
   if(!inFlight&&t-lastRender>28)scheduleRender(false,null,true)
   tiltFrame=requestAnimationFrame(step)
  }else{
   tiltFrame=0
   toggleView(target)
  }
 }
 tiltFrame=requestAnimationFrame(step)
}
$('two').onclick=()=>easeTilt(0)
$('three').onclick=()=>easeTilt(pitch>.65&&pitch<1.05&&zoom>=110?1.24:.79)
document.addEventListener('pointerdown',stopTilt,true)
window.addEventListener('wheel',stopTilt,{passive:true,capture:true})
window.addEventListener('resize',stopTilt)

