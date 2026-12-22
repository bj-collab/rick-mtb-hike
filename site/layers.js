const baseDefaults={
 day:{lines:false,roads:true,names:true,grid:false,relief:false},
 sat:{lines:false,roads:true,names:true,grid:false,relief:false},
 night:{lines:true,roads:true,names:true,grid:false,relief:false}
}
try{
 let stored=JSON.parse(localStorage.getItem('bj-layers-v3')||'{}')
 for(let k in baseDefaults)for(let f in baseDefaults[k])if(typeof stored[k]?.[f]==='boolean')baseDefaults[k][f]=stored[k][f]
}catch{}
function layer(key){return baseDefaults[mode][key]}
function saveLayers(){try{localStorage.setItem('bj-layers-v3',JSON.stringify(baseDefaults))}catch{}}
function setBase(k){
 mode=k;$('layers').querySelector('span').textContent=styles[k]
 $('layers').setAttribute('aria-expanded','false');$('styles').hidden=true
 draw()
}
function layerBox(){
 let box=$('styles')
 const opts=[['lines','等高线','高程标注随缩放调整'],['roads','道路与山径',''],['names','地名与车站',''],['grid','经纬网','WGS84']]
 if(mode==='day')opts.push(['relief','山地设色','强化山体阴影'])
 box.innerHTML='<div class="baseSelector">'+Object.entries(styles).map(([k,name])=>'<button type="button" data-mode="'+k+'" aria-pressed="'+(k===mode)+'" class="'+(k===mode?'selectedStyle':'')+'"><span class="sample"><img alt="" src="thumbs/'+k+'.jpg"></span>'+name+'</button>').join('')+'</div><div class="toggles">'+opts.map(([k,name,note])=>'<label><b>'+name+'</b><small>'+note+'</small><input type="checkbox" role="switch" id="opt-'+k+'" data-opt="'+k+'" '+(layer(k)?'checked':'')+' '+(k==='lines'&&!renderer?'disabled':'')+'></label>').join('')+'</div><p>'+(renderer?'右键拖动调整俯仰与方向。近景再点一次 3D 可进入低视角。':'当前浏览器未启用 WebGL，3D 和等高线暂不可用。')+'</p>'
 
 addSoilButton(box)
 box.querySelectorAll('[data-mode]').forEach(btn=>btn.onclick=()=>setBase(btn.dataset.mode))
 box.querySelectorAll('input').forEach(btn=>btn.onchange=()=>{
  baseDefaults[mode][btn.dataset.opt]=btn.checked;saveLayers();draw()
 })
}
$('layers').onclick=()=>{
 const box=$('styles');box.hidden=!box.hidden;$('layers').setAttribute('aria-expanded',String(!box.hidden))
 if(!box.hidden)layerBox()
}
function gridLines(){
 if(!layer('grid')||focal)return
 let step=[.001,.002,.005,.01,.02,.05,.1,.2,.5,1].find(v=>v*85*zoom>=112)||1
 let digits=step>=1?0:step>=.1?1:step>=.01?2:3
 let startX=Math.ceil((116.5+visible[0]/85)/step),endX=Math.floor((116.5+visible[2]/85)/step)
 let startY=Math.ceil((40.31-visible[3]/111.1)/step),endY=Math.floor((40.31-visible[1]/111.1)/step)
 ctx.save();ctx.strokeStyle=mode==='day'?'#293f4b66':'#c2e8e457';ctx.lineWidth=.8;ctx.setLineDash([4,4])
 const originX=W-viewW+5,originY=84
 function line(x1,y1,x2,y2,caption,vertical){
  let prev,place,d=Infinity
  ctx.beginPath()
  for(let i=0;i<=100;i++){
   let [x,y]=at(x1+(x2-x1)*i/100,y1+(y2-y1)*i/100)
   if(prev)ctx.lineTo(x,y);else ctx.moveTo(x,y)
   prev=true
   let cost=vertical?Math.abs(y-originY):Math.abs(x-originX-32)
   if(x>=originX&&x<W-15&&y>60&&y<viewH-20&&cost<d){d=cost;place=[x,y]}
  }
  ctx.stroke()
  if(place)pill(...place,caption,'#172c37cf','#eefafa','11px Consolas',19)
 }
 for(let i=startX;i<=endX;i++){let x=(i*step-116.5)*85;line(x,visible[1],x,visible[3],(i*step).toFixed(digits)+'°E',true)}
 for(let i=startY;i<=endY;i++){let y=(40.31-i*step)*111.1;line(visible[0],y,visible[2],y,(i*step).toFixed(digits)+'°N',false)}
 ctx.restore()
}
