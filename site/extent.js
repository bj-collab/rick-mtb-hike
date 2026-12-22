// Map units are kilometres. The outer elevation mosaic spans ±330 km.
// The OSM city boundary occupies [-92.07,85.69] × [-83.24,96.48].
function overviewZoom(){
 const fit=Math.min((viewW-22)/188,(viewH-52)/187)
 return Math.max(fit,Math.hypot(Math.max(W-ox,ox),Math.max(H-oy,oy))/304,1)
}
function maxTiltAt(z){
 const dx=Math.max(W-ox,ox),dy=Math.max(H-oy,oy)
 const spare=Math.sqrt(Math.max(1,(z*310)**2-dx*dx))
 return Math.min(1.30,Math.acos(clamp(dy/spare,0,1)))
}
function constrainedCenter(x,y,z){
 const k=clamp((z/overviewZoom()-1)*1.28,0,1)
 const a=Math.abs(Math.cos(angle)),b=Math.abs(Math.sin(angle))
 const u=Math.max(W-ox,ox)/z,v=Math.max(H-oy,oy)/(z*Math.cos(Math.min(pitch,maxTiltAt(z))))
 const maxX=Math.max(0,Math.min(99,321-a*u-b*v)),maxY=Math.max(0,Math.min(99,321-a*v-b*u))
 return [clamp(x,Math.max(-maxX,-3.2-96*k),Math.min(maxX,-3.2+103*k)),
  clamp(y,Math.max(-maxY,6.6-106*k),Math.min(maxY,6.6+93*k))]
}
function limitCamera(){
 zoom=clamp(zoom,overviewZoom(),2600)
 const cap=maxTiltAt(zoom)
 if(pitch>cap)setTilt(cap)
 ;[cx,cy]=constrainedCenter(cx,cy,zoom)
}
function overview(){
 angle=0;setTilt(0);zoom=overviewZoom();cx=-3.2;cy=6.6;z0=.3
}

