const cache=new Map(),loading=new Set(),missing=new Set(),geos=new Map(),planes=[]
let forceCommit=false,drawReq=0,stamp=0,visible,contour=50,detail=false,bg,roadLabels=[],surfaceHits=[]
function draw(only=false){
 if(only){syncCursor();return}
 if(!drawReq)drawReq=requestAnimationFrame(()=>{drawReq=0;limitCamera();if(painter){forceCommit=false;scheduleRender()}else if(!moving||forceCommit){forceCommit=false;resetMotion();paint()}})
}
function tile(key){
 const o=cache.get(key)
 if(o){o.used=stamp;return o}
 if(!loading.has(key)&&!missing.has(key)){
  loading.add(key)
  const tag=document.createElement('script')
  tag.src='maps/'+key+'.js';tag.onload=()=>tag.remove()
  tag.onerror=()=>{missing.add(key);loading.delete(key);painter?.postMessage({key,failed:true});tag.remove();$('status').textContent='缺少地图文件 '+key}
  document.head.append(tag)
 }
}
async function receive(key,data){
 if(painter){loading.delete(key);painter.postMessage({key,chunk:data});return}
 if(typeof data==='string'&&data[0]==='[')data=JSON.parse(data)
 const o={used:stamp}
 if(key[0]==='v'||key[0]==='u'||key==='rail'||key==='water')o.items=data
 else{
  const im=new Image();im.src=data;await im.decode();o.img=im
  if(renderer){
   const tex=o.tex=new T.Texture(im)
   tex.flipY=false;tex.generateMipmaps=false;tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
  }
  if(key[0]==='h'){
   let el=document.createElement('canvas'),c=el.getContext('2d'),n=el.width=el.height=im.width
   c.drawImage(im,0,0);const v=c.getImageData(0,0,n,n).data
   o.grid=new Uint16Array(n*n);o.n=n-3
   for(let i=0;i<n*n;i++)o.grid[i]=256*v[i*4]+v[i*4+1]
   el.width=0
  }
 }
 cache.set(key,o);loading.delete(key);if(!moving)draw()
}
function trim(){
 for(const [pre,max] of [['s',16],['h',30],['v',90],['u',30]]){
  let list=[...cache].filter(([k])=>k.startsWith(pre)).sort((a,b)=>a[1].used-b[1].used)
  for(let [k,o] of list.slice(0,Math.max(0,list.length-max)))if(o.used<stamp&&!['h1_0_0','v0','s1_0_0','hLow','vLow','sLow'].includes(k)){o.tex?.dispose();o.img?.close?.();cache.delete(k)}
 }
}
const grids=[]
function alt(x,y){
 let a=x+108,b=y+108
 if(a<0||b<0||a>=216||b>=216)return 0
 let high=detail&&grids[Math.floor(a/18)*12+Math.floor(b/18)],o=high||cache.get('h1_0_0')||cache.get('hLow')
 if(!o)return 0
 a=high?a%18*o.n/18:a*o.n/216;b=high?b%18*o.n/18:b*o.n/216
 let s=o.n+3,i=(Math.floor(b)+1)*s+Math.floor(a)+1,u=a%1,v=b%1,g=o.grid
 return ((g[i]*(1-u)+g[i+1]*u)*(1-v)+(g[i+s]*(1-u)+g[i+s+1]*u)*v)*.00025
}
let ca=1,sa=0,cp=1,sp=0
function at(x,y){
 const u=x-cx,v=y-cy,z=pitch?alt(x,y):0
 let d=-u*sa+v*ca,e=z*exag()-z0,m=focal?zoom/Math.max(.08,1-(d*sp+e*cp)/eye):zoom
 return [ox+m*(u*ca+v*sa),oy+m*(d*cp-e*sp)]
}
function exag(){return 1.55}
const vs=`
uniform sampler2D dem;
uniform vec4 field;
uniform vec3 cell;
uniform float vertical;
varying vec2 local;
void main(){
 local=position.xz+0.5;
 vec2 coord=field.xy+field.z*local;
 vec2 rg=texture2D(dem,coord).rg;
 float h=dot(rg,vec2(65280.,255.))*.00025;
 vec2 loc=cell.xy+local*cell.z;
 gl_Position=projectionMatrix*viewMatrix*vec4(loc.x,h*vertical,loc.y,1.);
}`
const fs=`
varying vec2 local;
uniform sampler2D dem;
uniform sampler2D sat;
uniform vec4 field;
uniform vec3 aerial;
uniform float sourcePx;
uniform float fogBase;
uniform vec3 cell;
uniform float intervalM;
uniform int showContours;
uniform float stepM;
uniform int styleId;
float heightM(vec2 p){return dot(texture2D(dem,p).rg,vec2(16320.,63.75));}
float iso(float a,float width){
 float fw=max(.0001,fwidth(a));
 return (1.-smoothstep(.0,fw*width,abs(fract(a+.5)-.5)))*(1.-smoothstep(.25,.7,fw));
}
void main(){
 vec2 p=field.xy+local*field.z;
 vec2 d=vec2(field.w,0.);
 float h=heightM(p);
 vec2 slope=vec2(heightM(p+d)-heightM(p-d),heightM(p+d.yx)-heightM(p-d.yx))/(2.*stepM);
 vec2 closeSlope=vec2(heightM(p+.52*d)-heightM(p-.52*d),heightM(p+.52*d.yx)-heightM(p-.52*d.yx))/(1.04*stepM);
 slope=mix(slope,closeSlope,.47);
 vec3 normal=normalize(vec3(slope*1.38,1.));
 float light=dot(normal,vec3(.69,.42,.56))-.56;
 float relief=texture2D(dem,p).b-.502;
 float l=clamp(light+relief*.8,-.75,.88);
 vec2 uv=aerial.xy+local*aerial.z;
 vec3 optic=vec3(0.);
 float textureRelief=0.;
 if(sourcePx>0.){
  vec2 dp=vec2(1./sourcePx,0.);
  vec3 sample0=texture2D(sat,uv).rgb;
  vec3 blur=.25*(texture2D(sat,uv+dp).rgb+texture2D(sat,uv-dp).rgb+texture2D(sat,uv+dp.yx).rgb+texture2D(sat,uv-dp.yx).rgb);
  vec3 wide=.25*(texture2D(sat,uv+3.5*dp).rgb+texture2D(sat,uv-3.5*dp).rgb+texture2D(sat,uv+3.5*dp.yx).rgb+texture2D(sat,uv-3.5*dp.yx).rgb);
  // Luminance-only detail avoids colour fringes. Suppress the filter at the
  // tile edge and keep a single transfer curve across all zoom levels.
  vec2 edge=min(uv,1.-uv)*sourcePx;
  float falloff=smoothstep(0.,3.5,min(edge.x,edge.y));
  vec3 weights=vec3(.26,.62,.12);
  float detailValue=dot(.72*(sample0-blur)+.24*(sample0-wide),weights);
  optic=clamp(sample0+falloff*clamp(detailValue,-.083,.083),0.,1.);
  textureRelief=clamp(dot(optic-wide,vec3(.26,.62,.12)),-.19,.29);
 }
 float m=smoothstep(45.,440.,h);
 float ridge=smoothstep(900.,2100.,h);
 vec3 col=mix(vec3(.39,.45,.36),vec3(.19,.34,.235),m);
 col=mix(col,vec3(.69,.61,.46),ridge);
 if(styleId==0){
  col=col*(1.+.88*l)+vec3(.205,.145,.068)*max(0.,l)+vec3(0.,.034,.087)*max(0.,-l);
  if(sourcePx>0.){
   col=mix(col,optic*1.19,.20)+vec3(.80,.82,.75)*textureRelief;
  }
 }else if(styleId==1){
  col=mix(vec3(.936,.932,.899),vec3(.69,.837,.627),m);
  col=mix(col,vec3(.9,.84,.7),ridge);
  col+=vec3(.31,.265,.26)*l+textureRelief*.38;
 }else if(styleId==2){
  col=mix(vec3(.091,.118,.124),vec3(.097,.149,.141),m)+vec3(.105,.128,.101)*l;
  col+=vec3(.031,.027,.012)*ridge;
 }else{
  col=pow(max(vec3(.0),optic),vec3(.83,.86,.87))*(1.09+.49*l);
 }
 if(showContours==1){
  float q=h/intervalM;
  float minor=iso(q,.91),major=iso(q/5.,1.12);
  float lines=max(.29*minor,.59*major)*smoothstep(.008,.069,length(slope));
  vec3 ink=styleId==1?vec3(.51,.37,.17):styleId==2?vec3(.89,.693,.412):vec3(1.,.86,.59);
  col=mix(col,ink,lines*(styleId==1?.65:styleId==2?1.:.85));
 }
 if(fogBase>0.){
  float fog=smoothstep(1.2,5.4,1./(gl_FragCoord.w*fogBase));
  col=mix(col,styleId==2?vec3(.078,.14,.19):vec3(.565,.718,.843),fog);
 }
 vec2 border=abs(cell.xy+local*cell.z);
 gl_FragColor=vec4(col,1.-smoothstep(84.,108.,max(border.x,border.y)));
}`
function getPlane(i,n){
 if(!geos.has(n))geos.set(n,new T.PlaneGeometry(1,1,n,n).rotateX(-Math.PI/2))
 if(!planes[i]){
  const mat=new T.ShaderMaterial({transparent:true,vertexShader:vs,fragmentShader:fs,uniforms:Object.fromEntries(['dem','sat','sourcePx','fogBase','field','cell','vertical','aerial','intervalM','showContours','stepM','styleId'].map(k=>[k,{value:null}]))})
  const m=planes[i]=new T.Mesh(geos.get(n),mat);scene.add(m);m.frustumCulled=false
 }
 const m=planes[i];m.visible=true;m.geometry=geos.get(n);return m.material.uniforms
}
let regionMode='',outer
function ground(){
 let style=mode==='day'&&layer('relief')?'image':mode
 if(regionMode!==style){
  regionMode=style
  const im=new Image();im.src=regionTex[style];im.onload=()=>draw();outer=im
  if(renderer){
   if(bg){scene.remove(bg);bg.material.map.dispose();bg.material.dispose();bg.geometry.dispose()}
   let tex=new T.Texture(im);tex.colorSpace=T.SRGBColorSpace
   im.onload=()=>{tex.needsUpdate=true;draw()}
   bg=new T.Mesh(new T.PlaneGeometry(660,660).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:tex}))
   bg.position.y=-.04;scene.add(bg)
  }
 }
 const base=tile('h1_0_0'),sat=mode==='sat'&&tile('s1_0_0'),useOptical=mode!=='night'&&(mode==='sat'||zoom>=32&&renderer&&(typeof baseURL==='undefined'||!baseURL||layer('relief')))
 let count=0
 const cells=boxes(12,0)
 detail=zoom>=25&&cells.length<=30;grids.fill(null)
 let use4=zoom>=10&&useOptical&&boxes(4,0).length<=12
 let use12=zoom>=42&&cells.length<=16
 if(!renderer){
  ctx.save();ctx.translate(ox,oy);ctx.rotate(-angle);ctx.scale(zoom,zoom);ctx.translate(-cx,-cy)
  if(outer.complete)ctx.drawImage(outer,-330,-330,660,660)
 }
 let finest=1
 for(let [i,j] of cells){
  const fine=detail&&tile('h12_'+i+'_'+j),h=fine||base
  grids[i*12+j]=fine;let key='s12_'+i+'_'+j,highest=useOptical&&use12&&satFiles.has(key)&&tile(key)
  let mid=!highest&&use4&&tile('s4_'+Math.floor(i/3)+'_'+Math.floor(j/3))
  let img=highest||mid||sat,s=highest?1:mid?3:12,x=i*18-108,y=j*18-108
  if(i===Math.floor((cx+108)/18)&&j===Math.floor((cy+108)/18))finest=12/s
  if(!renderer){if(img)ctx.drawImage(img.img,(i%s)/s*img.img.width,(j%s)/s*img.img.width,img.img.width/s,img.img.width/s,x,y,18,18);continue}
  if(!h)continue
  let f=fine?1:12,t=h.n+3
  const n=!pitch?1:zoom<8?24:zoom<20?48:zoom<50?120:rotating||drag?.moved?120:zoom<110?240:zoom<220?360:720
  const u=getPlane(count++,n)
  u.fogBase.value=focal?eye:0;u.sourcePx.value=img?img.img.width:0;u.dem.value=h.tex;u.sat.value=img?.tex||h.tex
  u.field.value=new T.Vector4(((i%f)*h.n/f+1.5)/t,((j%f)*h.n/f+1.5)/t,h.n/f/t,1/t)
  u.vertical.value=pitch?exag():0;u.cell.value=new T.Vector3(x,y,18)
  u.aerial.value=new T.Vector3(i%s/s,j%s/s,1/s);u.intervalM.value=contour;u.stepM.value=18000*f/h.n
  u.styleId.value=mode==='day'&&layer('relief')?0:({day:1,night:2,sat:3})[mode];u.showContours.value=layer('lines')?1:0
 }
 for(let i=count;i<planes.length;i++){
  let m=planes[i];m.visible=false;m.material.uniforms.sat.value=m.material.uniforms.dem.value=null
 }
 if(renderer)camera();else ctx.restore()
 $('credits').textContent=(mode==='sat'?'Sentinel-2 © EOX 2020 · 约 '+({1:70,4:26,12:10}[finest])+' m':'© OpenStreetMap · SRTM')+(layer('lines')&&renderer?' · 等高距 '+contour+' m':'')
}
function boxes(n,pad){
 let a=visible,s=216/n,arr=[]
 if(focal&&n===12&&eye<12){
  let dist=eye*5.5
  let x=cx+sa*dist,y=cy-ca*dist
  a=[Math.min(a[0],x-dist*.7),Math.min(a[1],y-dist*.7),Math.max(a[2],x+dist*.7),Math.max(a[3],y+dist*.7)]
 }
 for(let i=Math.max(0,Math.floor((a[0]+108-pad)/s));i<Math.min(n,Math.ceil((a[2]+108+pad)/s));i++)
 for(let j=Math.max(0,Math.floor((a[1]+108-pad)/s));j<Math.min(n,Math.ceil((a[3]+108+pad)/s));j++)arr.push([i,j])
 return arr
}
function bounds(){
 let x=[],y=[]
 for(let a of [-ox-padX,W-ox+padX])for(let b of [-oy-padY,H-oy+padY])for(let z of pitch?[0,3.8]:[0]){
  let d=(b/zoom+(z-z0)*Math.sin(pitch))/Math.cos(pitch)
  x.push(cx+a/zoom*Math.cos(angle)-d*Math.sin(angle));y.push(cy+a/zoom*Math.sin(angle)+d*Math.cos(angle))
 }
 return [Math.min(...x)-.15,Math.min(...y)-.15,Math.max(...x)+.15,Math.max(...y)+.15]
}
function inBox(x,y,r=x,b=y){return x<=visible[2]*1000&&r>=visible[0]*1000&&y<=visible[3]*1000&&b>=visible[1]*1000}
function land(){
 if(mode==='sat'&&zoom<260||focal||zoom<35||rotating||drag?.moved)return
 const day=mode==='day'&&!layer('relief'),dark=mode==='night'
 const colors={built:day?'#e9e4e0cb':dark?'#8ea2b022':'#dfd7c032',field:day?'#d7dc9a9e':dark?'#d9be6621':'#f4d66b29',forest:day?'#76ba7770':dark?'#16634840':'#084d321f',green:day?'#9dd888ae':dark?'#43945847':'#91d15e39',rock:day?'#c2b8ab99':dark?'#c6a99340':'#e6bb8461',building:day?'#cfcac5df':dark?'#546169db':'#eee1c0af'}
 let paths={}
 for(let n of [6,24])for(let [i,j] of boxes(n,n===6?15:1)){
  let key='u'+n+'_'+i+'_'+j
  if(!landFiles.has(key))continue
  let data=tile(key)
  if(!data)continue
  for(let [k,x,y,r,b,a] of data.items){
   if(mode==='sat'&&k!=='building'||k==='building'&&zoom<240||!inBox(x,y,r,b)||Math.max(r-x,b-y)*zoom<2900)continue
   let p=paths[k]??=new Path2D()
   for(let j=0;j<a.length;j+=2){
    const [u,v]=at(a[j]/1000,a[j+1]/1000)
    if(j)p.lineTo(u,v);else p.moveTo(u,v)
   }
   p.closePath()
  }
 }
 ctx.save()
 for(let k in colors)if(paths[k]){
  ctx.fillStyle=mode==='sat'?'#f8f4db2e':colors[k];ctx.fill(paths[k])
  if(k==='building'||zoom>=125){ctx.strokeStyle=mode==='sat'?'#fff8ed6e':day?'#615f4e38':'#101c1e4a';ctx.lineWidth=.8;ctx.stroke(paths[k])}
 }
 ctx.restore()
}
// Test the line of sight to the eye against the same elevation grid as the terrain.
function hiddenByRidge(x,y){
 if(!focal)return false
 const tx=cx-sa*sp*eye,ty=cy+ca*sp*eye
 const dx=tx-x,dy=ty-y,dz=z0+cp*eye
 if((x-cx)*sa-(y-cy)*ca>eye*1.85)return true
 const z=alt(x,y)*exag()
 if((x-cx)*-sa*sp+(y-cy)*ca*sp+(z-z0)*cp>eye*.92)return true
 let n=Math.min(rotating||drag?.moved?9:62,Math.ceil(Math.hypot(dx,dy)/.055))
 for(let k=1;k<n;k++){
  let t=k/n
  if(alt(x+dx*t,y+dy*t)*exag()>z+(dz-z)*t+.023)return true
 }
 return false
}
function wantsDepth(k){return k!=='lake'}
function roads(){
 let day=mode==='day'&&!layer('relief'),night=mode==='night',sat=mode==='sat',quick=rotating||drag?.moved
 let ways=[tile('v0')],min=zoom;if(zoom>9)ways.push(tile('water'));if(zoom>=68)ways.push(tile('rail'))
 for(let [l,n,start,pad] of [[1,6,7,5],[2,24,34,1.1],[3,24,125,1.1]]){
  if(min<start||quick&&l===3)continue
  for(let [i,j] of boxes(n,pad)){
   let key='v'+l+'_'+i+'_'+j
   if(vectors.has(key))ways.push(tile(key))
  }
 }
 let stroke=day?'#fff':night?'#b5c3d1':'#fffdec',river=day?'#7dc6ec':'#49a6e3'
 const opt={
 lake:[0,day?'#84caf0':night?'#164060':'#226694',0],stream:[420,river,.85],canal:[110,river,1.3],river:[0,river,1.8],
 tunnel:[68,day?'#9296a5':'#c1c2ce',1.4,[6,7]],rail:[68,day?'#a1a8b9':'#a7abc0',2.2],dist:[5,day?'#897979':'#cfbfc8',1,[4,6]],city:[0,day?'#9b747e':'#f2d9bf',1.8,[7,5]],
 no:[210,'#d6665d',1,[3,3]],steps:[350,'#cd7d54',1,[1,2]],walk:[190,stroke,1,[3,4]],path:[100,night?'#a6c8ad':day?'#398054':'#a4deb8',1.12,[4,4]],
 service:[142,stroke,1.45],home:[52,stroke,1.8],road:[24,stroke,2.1],cycle:[28,day?'#249b88':'#62e4c6',1.9],link:[35,stroke,1.6],
 track:[32,night?'#efbd4b':day?'#bd8e55':'#f1cb7a',1.6,[6,3]],dirt:[19,day?'#b16c20':'#f6bf5a',2.3,[6,3]],
 tertiary:[13,stroke,2.3],secondary:[7,stroke,2.7],primary:[4,day?'#fff5c2':stroke,3.1],trunk:[0,day?'#ffe39c':night?'#f6cf88':'#fff2db',3.1],motor:[0,day?'#f2bc83':night?'#c99467':'#f8d593',3.2]}
 let paths={},factor=clamp(Math.pow(zoom/68,.33),.34,1.86)
 roadLabels=[]
 for(let o of ways)if(o)for(let [k,x,y,r,b,nm,a] of o.items){
  if(focal&&k==='lake')continue
  if(!layer('roads')&&!['river','dist','city','stream','lake','canal'].includes(k))continue
  if((quick&&['home','walk','service','steps','stream','canal'].includes(k))||zoom<opt[k][0]||!inBox(x,y,r,b)||k==='lake'&&Math.max(r-x,b-y)*zoom<3500||sat&&zoom<38&&!['city','river','motor','trunk'].includes(k))continue
  // Keep stroke bounds local. One giant path makes the 2D rasterizer
  // revisit thousands of disconnected road segments for each scanline.
  const group=paths[k]??=new Map()
  const bin=Math.floor((x+r)*zoom/320000)*16384+Math.floor((y+b)*zoom/320000)
  let p=group.get(bin),lastX,lastY,anchor=null,dist=0
  if(!p){p=new Path2D();group.set(bin,p)}
  const showRoad=!quick&&nm&&nm.length<=18&&zoom>18&&['motor','trunk','primary','secondary','tertiary','road','home','track','dirt','cycle','path','river','canal','rail'].includes(k)

  for(let i=0;i<a.length;i+=2){
   let X=a[i],Y=a[i+1]
   if(i&&i<a.length-2&&Math.abs(lastX-X)+Math.abs(lastY-Y)<1250/zoom)continue
   let [u,v]=at(X*.001,Y*.001)
   if(focal&&wantsDepth(k)){
    if(u< -padX-55||u>W+padX+55||v< -padY-55||v>H+padY+55||hiddenByRidge(X*.001,Y*.001)){lastX=lastY=undefined;anchor=null;continue}
   }
   if(i&&lastX!==undefined){
    if(pitch&&Math.abs(X-lastX)+Math.abs(Y-lastY)>78){
     const parts=Math.min(quick?6:75,Math.ceil(Math.hypot(X-lastX,Y-lastY)/45))
     for(let q=1;q<parts;q++){
      const xx=(lastX+(X-lastX)*q/parts)*.001,yy=(lastY+(Y-lastY)*q/parts)*.001
      p.lineTo(...at(xx,yy))
     }
    }
    p.lineTo(u,v)
   }else p.moveTo(u,v)
   if(showRoad){
    if(u< -padX||v< -padY||u>W+padX||v>H+padY||focal&&(Y*.001-cy)*ca-(X*.001-cx)*sa< -1.2*eye){anchor=null;dist=0}
    else if(!anchor)anchor=[u,v]
    else if(Math.hypot(u-anchor[0],v-anchor[1])>=Math.max(56,nm.length*15)){
     let dx=u-anchor[0],dy=v-anchor[1],deg=Math.atan2(dy,dx)
     if(deg>Math.PI/2)deg-=Math.PI
     if(deg< -Math.PI/2)deg+=Math.PI
     roadLabels.push([nm,(u+anchor[0])/2,(v+anchor[1])/2,deg,k]);anchor=[u,v]
    }
   }
   lastX=X;lastY=Y
  }
 }
 ctx.save();ctx.lineCap=ctx.lineJoin='round'
 for(let k of Object.keys(opt)){
  if(!paths[k])continue
  let [,col,w,dashes]=opt[k],batch=paths[k].values()
  const strokeAll=()=>{for(const path of paths[k].values())ctx.stroke(path)}
  if(!w){
   ctx.save()
   if(sat){ctx.globalAlpha=.28;ctx.fillStyle='#38aba7';for(const path of batch)ctx.fill(path)}
   else{ctx.fillStyle=col;for(const path of batch)ctx.fill(path)}
   ctx.restore();continue
  }
  if(k==='city'&&zoom<20){
   ctx.globalAlpha=.89;ctx.setLineDash([]);ctx.strokeStyle=day?'#fffefa':'#13262e';ctx.lineWidth=3.5;strokeAll()
   ctx.strokeStyle=day?'#655c86':'#e9e6fc';ctx.setLineDash([7,3]);ctx.lineWidth=1.7;strokeAll()
   continue
  }
  ctx.setLineDash(dashes||[])
  let lw=Math.max(.65,w*factor);if(sat)lw*=.68;if(focal)lw*=.8;if(zoom>280&&['trunk','primary','secondary','motor'].includes(k))lw*=clamp(zoom/325,1,2.1)
  ctx.globalAlpha=sat?(k==='path'||k==='dirt'?.88:.48):k==='city'||k==='dist'?.75:night?.88:day?1:.86
  ctx.lineCap=lw<2.15?'butt':'round'
  ctx.lineJoin=lw<2.15?'bevel':'round'
  if((lw>=2.15||!day&&lw>=1.5)&&!dashes&&!['stream','river','canal'].includes(k)){
   ctx.lineWidth=lw+(day?1.45:1.6);ctx.strokeStyle=day?'#7f897765':'#0e191d86';strokeAll()
  }
  ctx.strokeStyle=col;ctx.lineWidth=lw;strokeAll()
  if(k==='rail'){ctx.setLineDash([6,5]);ctx.strokeStyle='#fff';ctx.lineWidth=lw*.48;strokeAll()}
 }
 ctx.restore()
}
const peakHeights=new Map(amenities.filter(p=>p[3]==='peak'&&Number(p[4])).map(p=>[p[1]+','+p[2],Number(p[4])]))
places.sort((a,b)=>rank(a[3])-rank(b[3]))
function rank(t){return ({city:0,town:1,peak:2,suburb:3,village:4,hamlet:5})[t]??6}
function labels(free,occupied){
 if(typeof beginLabels==='function')beginLabels()
 const cells=new Set(),stride=Math.ceil((W+2*padX)/16)+20
 for(let line of hitLines){
  let prev
  for(let p of line.pts){
   let x=Math.floor(p[0]/16),y=Math.floor(p[1]/16)
   if(x< -padX/16||y< -padY/16||x>(W+padX)/16||y>(H+padY)/16)continue
   let k=x+y*stride
   if(k!==prev)cells.add(k)
   prev=k
  }
 }
 function overlaps(x,y,w){
  for(let i=Math.floor((x-w/2)/16);i<=Math.floor((x+w/2)/16);i++)
  for(let j=Math.floor((y-7)/16);j<=Math.floor((y+7)/16);j++)if(cells.has(i+j*stride))return true
  return false
 }
 let light=mode==='day'&&!layer('relief'),quick=drag?.moved||rotating
 ctx.lineJoin='round';ctx.textBaseline='middle';ctx.textAlign='center'
 function label(name,u,v,typ){
  if(!inBox(u,v))return
  let peak=typ==='peak',road=typ==='road',large=typ==='district'||typ==='city'||typ==='town'
  if(zoom<(large?typ==='town'?8:0:peak?14:typ==='village'?20:36)||quick&&!(large||peak))return
  let [x,y]=at(u/1000,v/1000)
  if(focal&&hiddenByRidge(u*.001,v*.001))return
  let w=name.length*(large?16:13)+14,h=peak?42:large?31:23
  if(x< -padX+w/2||y< -padY+9||x>W+padX-8||y>H+padY-12)return
  if(overlaps(x,y,w)||!free(x,y,w,h)){
   if(road||quick)return
   let off=[-19,20,-32].find(n=>free(x,y+n,w,h)&&!overlaps(x,y+n,w))
   if(!off)return
   y+=off
  }
  let z=peak&&peakHeights.get(u+','+v)||Math.round(1000*alt(u/1000,v/1000))
  if(peak&&z<95)return
  ctx.font=(large?'bold 15':road?'11':'600 12')+'px "Segoe UI","Microsoft YaHei UI"'
  ctx.strokeStyle=light?'#fffffff9':'#0b1a20e8';ctx.fillStyle=light?road?'#647271':'#344940':road?'#dcd5c8':'#fff';ctx.lineWidth=3.5
  let txt=peak?'▲ '+name:name
  ctx.strokeText(txt,x,y);ctx.fillText(txt,x,y)
  if(peak){ctx.font='12px Segoe UI';ctx.strokeText(z+' m',x,y+14);ctx.fillText(z+' m',x,y+14)}
  occupied.push([x,y,w,h])
 }
 if(layer('names')){
 for(let [nm,x,y] of districts)label(nm,x*1000,y*1000,'district')
 if(!quick&&zoom>=50)for(let [name,xm,ym,kind] of amenities){
  if(!inBox(xm,ym)||focal&&(ym*.001-cy)*ca-(xm*.001-cx)*sa< -1.2*eye||kind==='peak'||kind==='saddle')continue
  if(focal&&hiddenByRidge(xm*.001,ym*.001))continue
  const station=kind==='station'||kind==='halt'
  if(!station&&zoom<320||quick)continue
  let [x,y]=at(xm/1000,ym/1000)
  if(x< -padX+15||x>W+padX-12||y< -padY+20||y>H+padY-28||!free(x,y,35,35)||overlaps(x,y,16))continue
  const text=name||({toilets:'公厕',spring:'泉眼',viewpoint:'观景点',drinking_water:'饮水点',bike:'自行车店',bicycle_repair_station:'修车点',camp_site:'营地',shelter:'避雨处'})[kind]
  if(!text)continue
  ctx.save();ctx.translate(x,y);ctx.fillStyle=station?'#576cd0':'#297265';ctx.strokeStyle='white';ctx.lineWidth=1.4
  ctx.beginPath();ctx.roundRect(-10,-10,20,20,station?6:10);ctx.fill();ctx.stroke()
  if(station){
   ctx.beginPath();ctx.roundRect(-5,-6,10,10,2);ctx.moveTo(-5,0);ctx.lineTo(5,0);ctx.moveTo(-2,4);ctx.lineTo(-4,7);ctx.moveTo(2,4);ctx.lineTo(4,7);ctx.stroke()
  }else {ctx.fillStyle='white';ctx.font='bold 12px Microsoft YaHei UI';ctx.fillText(text.slice(0,1),0,0)}
  let w=text.length*12+12
  if(text.length<12&&free(x,y+20,w,15)){
   ctx.lineWidth=3;ctx.font='bold 12px Microsoft YaHei UI';ctx.strokeStyle=light?'white':'#14222c';ctx.fillStyle=light?'#354872':'#e2efff';ctx.strokeText(text,0,20);ctx.fillText(text,0,20)
   occupied.push([x,y+20,w,15])
  }
  occupied.push([x,y,22,22]);ctx.restore()
 }
 const fixedNames=new Set(districts.map(p=>p[0]))
 for(let p of places)if(!fixedNames.has(p[0]))label(...p)
 }
 if(layer('lines')&&renderer&&zoom>=10&&!quick){
  let inc=contour*5
  for(let a=visible[0];a<visible[2];a+=145/zoom){
   let prev=null
   for(let b=visible[1];b<visible[3];b+=6/zoom){
    let h=alt(a,b)*1000,level=Math.round(h/inc)*inc
    if(prev!==null&&level>0&&h!==prev&&(prev-level)*(h-level)<=0){
     let [x,y]=project(a,b-6/zoom*(h-level)/(h-prev),level*.001)
     if(!(focal&&hiddenByRidge(a,b))&&x>W-viewW+18&&y>15&&x<W&&y<viewH-15&&!overlaps(x,y,42)&&free(x,y,56,38)){
      ctx.font='italic 11px Segoe UI';ctx.strokeStyle=light?'#ffffffe3':'#172021';ctx.lineWidth=3;ctx.fillStyle=light?'#996324':'#e9bd84';ctx.strokeText(level+' m',x,y);ctx.fillText(level+' m',x,y);occupied.push([x,y,76,68]);b+=92/zoom
     }
    }prev=h
   }
  }
 }
 if(!layer('names'))return
 const seen=new Map()
 for(let [name,x,y,theta,k] of roadLabels){
  let w=name.length*13+12,a=Math.abs(Math.cos(theta)),b=Math.abs(Math.sin(theta))
  let lx=a*w+13*b,ly=b*w+13*a
  if(x< -padX+lx/2||y< -padY+ly/2||y>H+padY-ly/2||!free(x,y,lx,ly)||overlaps(x,y,lx))continue
  if(seen.get(name)?.some(([u,v])=>Math.hypot(u-x,v-y)<280))continue
  if(!seen.has(name))seen.set(name,[])
  seen.get(name).push([x,y])
  let river=k==='river'||k==='canal'
  ctx.save();ctx.translate(x,y);ctx.rotate(theta);ctx.lineWidth=3.4
  ctx.font=(river?'600 13':'600 12')+'px "Microsoft YaHei UI"'
  ctx.strokeStyle=light?'#ffffffea':'#0e1825d9'
  ctx.fillStyle=river?(light?'#1778c6':'#94ceff'):light?'#495365':'#f3f5fa'
  ctx.strokeText(name,0,0);ctx.fillText(name,0,0);ctx.restore();occupied.push([x,y,lx,ly])
 }
}
function paint(){
 stamp++;projection();ca=Math.cos(angle);sa=Math.sin(angle);cp=Math.cos(pitch);sp=Math.sin(pitch);visible=bounds();contour=zoom<16?200:zoom<36?100:zoom<85?50:zoom<180?20:10
 ctx.clearRect(-padX,-padY,W+2*padX,H+2*padY);ground();land();roads();gridLines();trim()
 paintEarth();paintTracks();syncCursor()
}



let earthHits=[]
function paintEarth(){
 earthHits=[]
 if(!earthOn||planning||typeof earthData==='undefined')return
 const dots=new Map(),dark=mode!=='day'
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round'
 function line(p,color,width,dash,alpha){
  if(!p.length)return
  ctx.globalAlpha=alpha;ctx.setLineDash(dash)
  ctx.beginPath()
  for(let [x,y] of p)ctx.lineTo(x,y)
  ctx.lineWidth=width+(dark?2:2.6);ctx.strokeStyle=dark?'#10151ed6':'#fffdf9ee';ctx.stroke()
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
 }
 const project=pts=>pts.map(([x,y])=>at(x*.001,y*.001))
 let focus
 for(let r of earthData){
  if(!earthLikely&&r[2]>=7)continue
  let selected=r[0]===earthPick
  if(selected)focus=r
  if(!inBox(...r[9]))continue
  let band=r[2]===9,maybe=r[2]>=7
  let length=r[3]*zoom*.001
  const tint=band?(dark?'#e6a2ff':'#9127bc'):maybe?(dark?'#ffcc68':'#c37b0b'):(dark?'#ff8c3a':'#d74c0e')
  if(!selected&&zoom<32){
   let mid=r[7][r[7].length>>1], [x,y]=at(mid[0]*.001,mid[1]*.001)
   let k=Math.round(x/14)+'/'+Math.round(y/14)
   if(!dots.has(k))dots.set(k,[x,y,tint,0])
   dots.get(k)[3]++
  }
  if(selected||zoom<13||zoom<75&&length<(maybe?9:4))continue
  const pts=project(r[7])
  let alpha=Math.min(1,(zoom-12)/18)
  const size=Math.min(4,1.9+zoom/110)
  line(pts,tint,band?size+2:size,maybe?[6,5]:[],alpha)
  if(alpha>.25)earthHits.push([r[0],pts])
 }
 for(const [x,y,tint,count] of dots.values()){
  const size=2.9+Math.min(4,Math.sqrt(count)*.85)
  ctx.fillStyle=tint
  for(const [a,r] of [[.22,2],[.9,1]]){
   ctx.globalAlpha=a*Math.min(1,(32-zoom)/17);ctx.beginPath();ctx.arc(x,y,size*r,0,Math.PI*2);ctx.fill()
  }
 }
 if(focus){
  let pts=project(focus[7])
  line(pts,focus[2]===9?'#b644ed':'#f55617',5.6,focus[2]>=7?[9,6]:[],1)
  earthHits.push([focus[0],pts])
  let link=project(focus[8])
  if(link.length){
   line(link,'#136bf3',4,[5,4],1)
   ctx.fillStyle='#136bf3';ctx.strokeStyle='#fff';ctx.setLineDash([]);ctx.lineWidth=2
   ctx.beginPath();ctx.arc(...link.at(-1),5.5,0,Math.PI*2);ctx.fill();ctx.stroke()
  }
 }
 ctx.restore()
}
