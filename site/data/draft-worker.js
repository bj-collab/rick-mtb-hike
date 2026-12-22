'use strict'
const memo=new Map(),S=262144
const index=(x,y)=>Math.floor((x+108)/18)*12+Math.floor((y+108)/18)
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const heightKey=p=>index(p[0],p[1])
async function load(key){
 if(memo.has(key))return memo.get(key)
 const job=(async()=>{
  const id=Number(key.slice(1)),i=Math.floor(id/12),j=id%12
  if(key[0]==='h'){
   const response=await fetch('../maps/h12_'+i+'_'+j+'.js',{signal:AbortSignal.timeout(18000)})
   if(!response.ok)throw Error('高程图块不可用')
   const raw=await response.text(),url=JSON.parse(raw.trim().split(/,(.*)/s)[1].slice(0,-1))
   const bitmap=await createImageBitmap(await (await fetch(url)).blob(),{colorSpaceConversion:'none'})
   const w=bitmap.width,c=new OffscreenCanvas(w,w).getContext('2d',{willReadFrequently:true})
   c.drawImage(bitmap,0,0);bitmap.close()
   const bytes=c.getImageData(0,0,w,w).data,grid=new Uint16Array(w*w)
   for(let a=0;a<grid.length;a++)grid[a]=bytes[4*a]*256+bytes[4*a+1]
   return p=>{
    const x=(p[0]+108-18*i)*(w-3)/18+1,y=(p[1]+108-18*j)*(w-3)/18+1
    const u=x%1,v=y%1,k=Math.floor(y)*w+Math.floor(x)
    return ((1-v)*((1-u)*grid[k]+u*grid[k+1])+v*((1-u)*grid[k+w]+u*grid[k+w+1]))/4
   }
  }
  const response=await fetch('../net/'+id+'.bin',{signal:AbortSignal.timeout(20000)})
  if(!response.ok)throw Error('该区域路网暂时无法加载')
  const buf=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const n=new Uint32Array(buf,0,1)[0],points=new Uint16Array(buf,4,n*4),areas=new Uint16Array(buf,buf.byteLength-2*n,n),edges=new Int32Array(buf,4+n*8,(buf.byteLength-4-10*n)/4),off=new Uint32Array(n+1)
  for(let a=0;a<n;a++)off[a+1]=off[a]+points[4*a+3]*2
  return {id,n,off,edges,areas,point(k){return [i*18-108+points[4*k]/1000,j*18-108+points[4*k+1]/1000,points[4*k+2]]}}
 })()
 memo.set(key,job)
 if(memo.size>26)memo.delete(memo.keys().next().value)
 try{return await job}catch(e){memo.delete(key);throw e}
}
function nearby(p,r){
 let keys=[]
 for(let i=Math.max(0,Math.floor((p[0]-r+108)/18));i<=Math.min(11,Math.floor((p[0]+r+108)/18));i++)
 for(let j=Math.max(0,Math.floor((p[1]-r+108)/18));j<=Math.min(11,Math.floor((p[1]+r+108)/18));j++)keys.push(i*12+j)
 return keys
}
async function route(a,b){
 if(dist(a,b)>50)throw Error('单段超过 50 km，请增加中间途经点')
 const tiles=new Map(),inside=new Set()
 const get=async k=>tiles.set(k,await load('r'+k))
 for(const p of [a,b])for(const k of nearby(p,.14))inside.add(k)
 await Promise.all([...inside].map(get))
 // Snap to directed road *segments*, including points between junctions.
 const coord=k=>tiles.get(Math.floor(k/S)).point(k%S)
 function indexEdges(t){
  if(t.bins)return
  const bins=t.bins=new Map()
  t.cross=[]
  for(let i=0;i<t.n;i++){
   const start=t.id*S+i,p=t.point(i)
   for(let j=t.off[i];j<t.off[i+1];j+=2){
    const k=t.edges[j]
    if(Math.floor(k/S)!==t.id){t.cross.push([start,j]);continue}
    const q=t.point(k%S)
    const left=Math.floor(Math.min(p[0],q[0])*4),right=Math.floor(Math.max(p[0],q[0])*4)
    const top=Math.floor(Math.min(p[1],q[1])*4),bottom=Math.floor(Math.max(p[1],q[1])*4)
    for(let x=left;x<=right;x++)for(let y=top;y<=bottom;y++){
     const key=x*1024+y
     let bin=bins.get(key)
     if(!bin)bins.set(key,bin=[])
     bin.push(start,j)
    }
   }
  }
 }
 function snap(p,area){
  let best=null,limit=.12
  for(const t of tiles.values()){
   indexEdges(t)
   const test=(u,j)=>{
    const v=t.edges[j]
    if(area!=null&&area!==t.areas[u%S])return
    if(!tiles.has(Math.floor(v/S)))return
    const q=coord(u),r=coord(v),dx=r[0]-q[0],dy=r[1]-q[1]
    const z=Math.max(0,Math.min(1,((p[0]-q[0])*dx+(p[1]-q[1])*dy)/(dx*dx+dy*dy||1)))
    const point=[q[0]+z*dx,q[1]+z*dy,q[2]+z*(r[2]-q[2])]
    const d=dist(point,p)
    if(d>=limit)return
    limit=d;best={area:t.areas[u%S],u,v,z,point,cost:t.edges[j+1]}
   }
   for(let x=Math.floor((p[0]-.12)*4);x<=Math.floor((p[0]+.12)*4);x++)
   for(let y=Math.floor((p[1]-.12)*4);y<=Math.floor((p[1]+.12)*4);y++){
    let bin=t.bins.get(x*1024+y)
    if(bin)for(let m=0;m<bin.length;m+=2)test(bin[m],bin[m+1])
   }
   for(const [u,j] of t.cross)test(u,j)
  }
  if(!best)throw Error(area!=null?'附近道路不连通，请改选路口':'120 米内未找到可骑行道路，请把点移近路网')
  const {u,v,z,point,cost}=best
  const t=tiles.get(Math.floor(v/S)),i=v%S
  let rev=null
  for(let j=t.off[i];j<t.off[i+1];j+=2)if(t.edges[j]===u)rev=t.edges[j+1]
  const from=[[v,(1-z)*cost]],to=[[u,z*cost]]
  if(rev!==null||z===0)from.push([u,z*(rev||0)])
  if(rev!==null||z===1)to.push([v,(1-z)*(rev||0)])
  return {area:best.area,point,u,v,z,from,to,rev}
 }
 const start=-1,goal=-2
 let first=snap(a),lastStop=snap(b)
 if(first.area!==lastStop.area){
  try{lastStop=snap(b,first.area)}
  catch{if(a.length>2)throw Error('前后道路不连通，请另选途经点');first=snap(a,lastStop.area)}
 }
 if(dist(first.point,lastStop.point)<.001)throw Error('两个点吸附到了同一位置，请选远一点')
 const pos=k=>k===start?first.point:k===goal?lastStop.point:coord(k),end=pos(goal)
 const target=new Map(lastStop.to)
 if(first.u===lastStop.u&&first.v===lastStop.v&&(first.z<=lastStop.z||first.rev!==null))return [first.point,lastStop.point]
 const visited=new Map([[start,[0,null]]]),heap=[]
 function push(id,g){
  let j=heap.length,x=[g+dist(pos(id),end)*1000,g,id]
  while(j){let k=(j-1)>>1;if(heap[k][0]<=x[0])break;heap[j]=heap[k];j=k}
  heap[j]=x
 }
 push(start,0)
 while(heap.length){
  let [,g,id]=heap[0],last=heap.pop()
  if(heap.length){
   let k=0
   while(2*k+1<heap.length){
    let j=2*k+1
    if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++
    if(last[0]<=heap[j][0])break
    heap[k]=heap[j];k=j
   }
   heap[k]=last
  }
  if(visited.get(id)[0]<g)continue
  if(id===goal){
   const out=[]
   while(id!=null){out.push(pos(id));id=visited.get(id)[1]}
   return out.reverse().filter((p,i,arr)=>!i||dist(arr[i-1],p)>.000001)
  }
  if(visited.size>240000||g>85000)break
  if(id===start){
   for(const [u,c] of first.from){visited.set(u,[c,start]);push(u,c)}
   continue
  }
  if(target.has(id)){
   const f=g+target.get(id)
   if(!visited.has(goal)||f<visited.get(goal)[0]){visited.set(goal,[f,id]);push(goal,f)}
  }
  let t=tiles.get(Math.floor(id/S)),i=id%S
  for(let j=t.off[i];j<t.off[i+1];j+=2){
   const k=t.edges[j],cost=g+t.edges[j+1]
   if(visited.has(k)&&visited.get(k)[0]<=cost)continue
   const tile=Math.floor(k/S)
   if(!tiles.has(tile))await get(tile)
   visited.set(k,[cost,id]);push(k,cost)
  }
 }
 throw Error('未找到连通的骑行路网，请把点移到同一片路网上')
}
function distance(a,b){
 const rad=Math.PI/180,lat=(40.31-a[1]/111.1)*rad,lat2=(40.31-b[1]/111.1)*rad
 return 12742*Math.asin(Math.sqrt(Math.sin((lat-lat2)/2)**2+Math.cos(lat)*Math.cos(lat2)*Math.sin((b[0]-a[0])/170*rad)**2))
}
async function profile(parts){
 const groups=new Map()
 let count=0
 for(const part of parts)for(const p of part){
  if(++count>120000)throw Error('轨迹超过 12 万点，请分段导入')
  if(!Number.isFinite(p[0])||!Number.isFinite(p[1])||Math.abs(p[0])>=107.99||Math.abs(p[1])>=107.99)throw Error('有轨迹点超出北京及周边地形覆盖范围')
  if(p[2]!=null)continue
  const k=heightKey(p)
  if(!groups.has(k))groups.set(k,[])
  groups.get(k).push(p)
 }
 let jobs=[...groups]
 await Promise.all(Array.from({length:Math.min(4,jobs.length)},async()=>{
  while(jobs.length){const [key,points]=jobs.pop(),get=await load('h'+key);for(const p of points)p[2]=get(p)}
 }))
 let km=0,peak=-Infinity,low=Infinity
 for(const part of parts){

  for(let i=0;i<part.length;i++){
   const p=part[i]
   if(i)km+=distance(part[i-1],p)
   p[3]=km
   peak=Math.max(peak,p[2]);low=Math.min(low,p[2])
  }
 }
 const spans=[]
 for(const part of parts){
  if(!spans.length||dist(spans.at(-1).at(-1),part[0])>.00001)spans.push(part.slice())
  else for(let i=1;i<part.length;i++)spans.at(-1).push(part[i])
 }
 return {parts,km,peak,low,...grades(spans)}
}
const recent=new Map()
async function cached(a,b){
 const key=[a[0],a[1],b[0],b[1]].join('/')
 if(!recent.has(key)){
  if(recent.size>64)recent.delete(recent.keys().next().value)
  recent.set(key,route(a,b).catch(e=>{recent.delete(key);throw e}))
 }
 return recent.get(key)
}
onmessage=async e=>{
 const {id,kind,a,b,parts}=e.data
 try{
  if(kind==='warm'){await Promise.all([load('r'+heightKey(a)),load('h'+heightKey(a))]);return}
  postMessage({id,value:kind==='road'?await cached(a,b):await profile(parts)})
 }catch(err){if(id)postMessage({id,error:err.message||'计算失败'})}
}

// Sample in distance space so the shape and cumulative gain are not tied to GPS logging frequency.
function grades(parts){
 let up=0,down=0
 const plotted=[]
 for(const part of parts){
  if(part.length<2)continue
  let idx=1
  const a=part[0][3],b=part.at(-1)[3],n=Math.min(20000,Math.max(2,Math.ceil((b-a)/.015)))
  const series=[]
  for(let i=0;i<=n;i++){
   const d=a+(b-a)*i/n
   while(idx<part.length-1&&part[idx][3]<d)idx++
   const p=part[idx-1],q=part[idx],t=Math.max(0,Math.min(1,(d-p[3])/(q[3]-p[3]||1)))
   series.push(p[2]+(q[2]-p[2])*t)
  }
  const blur=(i,r)=>{
   let sum=0,w=0
   for(let j=Math.max(0,i-r);j<=Math.min(n,i+r);j++){
    const k=r+1-Math.abs(i-j);sum+=series[j]*k;w+=k
   }
   return sum/w
  }
  let base=series[0],high=base,low=base,trend=0
  for(let i=0;i<=n;i++){
   const v=i===0||i===n?series[i]:blur(i,1)
   high=Math.max(high,v);low=Math.min(low,v)
   if(trend>=0&&v<=high-3.5){
    up+=Math.max(0,high-base);base=high;low=v;trend=-1
   }else if(trend<=0&&v>=low+3.5){
    down+=Math.max(0,base-low);base=low;high=v;trend=1
   }
   const slope=Math.abs(series[Math.min(n,i+5)]-series[Math.max(0,i-5)])
   const f=Math.min(1,slope/9)
   plotted.push([a+(b-a)*i/n,blur(i,6)*(1-f)+v*f,i===0])
  }
  const end=series[n]
  if(trend>0){up+=Math.max(0,high-base);down+=Math.max(0,high-end)}
  else if(trend<0){down+=Math.max(0,base-low);up+=Math.max(0,end-low)}
  else{up+=Math.max(0,end-base);down+=Math.max(0,base-end)}
 }
 return {up,down,plotted}
}
