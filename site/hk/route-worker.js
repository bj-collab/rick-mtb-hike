'use strict'
// WGS84 array input/output. OSM IDs define connectivity, including overpasses.
// Data © OpenStreetMap contributors (ODbL); build with tools/hk/osm-build.py.
let graph,poi
const dist=(p,q)=>Math.hypot((p[0]-q[0])*103000,(p[1]-q[1])*111000)
function network({n,x,y,area,tiny,stops,fords,off,to,cost,missing}){
 
 const point=k=>[114+x[k]/1e6,22+y[k]/1e6]
 const score=new Float64Array(n),prev=new Int32Array(n)
 // Cap hit distance. Project onto a mapped segment only; never create
 // geometry in the gap between the clicked position and the real path.
 function match(p,group){
  if(!Array.isArray(p)||!Number.isFinite(p[0])||!Number.isFinite(p[1]))throw Error('坐标无效')
  if(dist(p,[114.1871656,22.3530064])<85||dist(p,[114.376233,22.430628])<250)throw Error('高危山顶不参与规划，请选择正式山径')
  const a=(p[0]-114)*1e6,b=(p[1]-22)*1e6
  let best=null
  for(let u=0;u<n;u++){
   if(Math.abs(x[u]-a)>15000||Math.abs(y[u]-b)>15000||group!=null&&area[u]!==group)continue
   for(let j=off[u];j<off[u+1];j++){
    const v=to[j]
    if(Math.min(x[u],x[v])>a+1200||Math.max(x[u],x[v])<a-1200||Math.min(y[u],y[v])>b+1100||Math.max(y[u],y[v])<b-1100)continue
    const dx=(x[v]-x[u])*.103,dy=(y[v]-y[u])*.111,l2=dx*dx+dy*dy
    if(!l2)continue
    const ax=(a-x[u])*.103,ay=(b-y[u])*.111
    const t=Math.max(0,Math.min(1,(ax*dx+ay*dy)/l2))
    const d=Math.hypot(ax-t*dx,ay-t*dy)
    if(d>110)continue
    const bias=group==null&&tiny[u]?35:0
    const rank=d+bias+Math.min(1,d/6)*Math.max(0,cost[j]/Math.sqrt(l2)-11)
    if(best&&best.rank<=rank+1e-6)continue
    let rev=null
    for(let i=off[v];i<off[v+1];i++)if(to[i]===u){rev=cost[i];break}
    const pos=[114+(x[u]+t*(x[v]-x[u]))/1e6,22+(y[u]+t*(y[v]-y[u]))/1e6]
    best={u,v,t,rank,pos,group:area[u],rev,c:cost[j],d}
   }
  }
  if(!best)throw Error(group==null?'110 米内没有可用步行道，请靠近正式山径选点':'终点附近没有连通的步行道，请检查封路或水域')
  return best
 }
 function solve(a,b,exit){
  const start=match(a)
  if(!exit&&!b)return {line:[start.pos],km:0}
  const dest=exit?null:match(b,start.group)
  if(dist(a,start.pos)<.01&&b&&dist(a,b)<.1)throw Error('两点太近，请重新选点')
  const heap=[],target=new Map(),frontier=new Map()
  let winner=Infinity,finish=-1,direct=false
  score.fill(Infinity)
  function push(u,g,from){
   if(g>=score[u]||g>=winner)return
   score[u]=g;prev[u]=from
   const f=g+(dest?dist(point(u),dest.pos)*9.8:0)
   let i=heap.length
   while(i){const parent=(i-1)>>1;if(heap[parent].f<=f)break;heap[i]=heap[parent];i=parent}
   heap[i]={u,g,f}
  }
  if(dest){
   target.set(dest.u,dest.t*dest.c)
   if(dest.rev!=null||dest.t>=1-1e-7)target.set(dest.v,(1-dest.t)*(dest.rev||0))
   if(start.u===dest.u&&start.v===dest.v||start.u===dest.v&&start.v===dest.u){
    const t=(start.u===dest.u?dest.t:1-dest.t)-start.t
    if(t>=0||start.rev!=null){direct=true;winner=Math.abs(t)*(t>=0?start.c:start.rev)}
   }
  }
  push(start.v,(1-start.t)*start.c,-1)
  if(start.rev!=null||start.t<1e-7)push(start.u,start.t*(start.rev||0),-1)
  while(heap.length){
   const {u,g,f}=heap[0],last=heap.pop()
   if(f>=winner)break
   if(heap.length){
    let i=0
    while(i*2+1<heap.length){
     let j=i*2+1
     if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++
     if(last.f<=heap[j].f)break
     heap[i]=heap[j];i=j
    }
    heap[i]=last
   }
   if(g>score[u])continue
   if(exit&&stops.has(u)){finish=u;break}
   if(target.has(u)&&g+target.get(u)<winner){
    winner=g+target.get(u);finish=u;direct=false
   }
   if(missing.has(u)){
    const tile=missing.get(u)
    frontier.set(tile,Math.min(frontier.get(tile)??Infinity,f))
   }
   for(let j=off[u];j<off[u+1];j++)push(to[j],g+cost[j],u)
  }
  // Fetch adjacent cells only if an incomplete node could improve the result.
  const bound=exit&&finish>=0?score[finish]:winner
  const more=[...frontier].filter(([,f])=>f<bound).sort((a,b)=>a[1]-b[1]).map(([id])=>id)
  if(more.length)return {more}
  if(finish<0&&!direct)throw Error(exit?'同一片路网未找到可达车站，请查看其他接驳':'没有可通行的步道连接，请更换选点')
  const line=dest?[dest.pos]:[]
  let warning
  for(let i=finish;i!==-1;i=prev[i]){
   line.push(point(i))
   if(fords.has(i))warning='沿途有过溪点，雨后或水涨请折返，切勿涉险。'
  }
  line.push(start.pos);line.reverse()
  const clean=line.filter((p,i)=>i===0||dist(p,line[i-1])>.001)
  const km=clean.reduce((n,p,i)=>i?n+dist(p,clean[i-1])/1000:n,0)
  if(clean.length<2&&!exit)throw Error('两点吸附到同一位置，请重新选点')
  return {line:clean,km,warning,stopIndex:exit?stops.get(finish):undefined}
 }
 return solve
}

// Load by position. Keep the original node order, global component IDs, direction,
// restrictions and stop labels even on the edges of a tile.
const {origin,step,tiles}={"step":36000,"origin":[114,22],"tiles":{"-4495":"6f457f6d6e357f25","-4494":"29de14162d3627d0","-4493":"2fd93d5647022208","-3495":"504ce03351161b98","-3494":"8d1ab82a2a435b76","-3493":"a0a699f482a7aaf3","-3491":"b799e434f44e1afd","-3490":"ca8dcb5bdd6a20c2","-2496":"9ad06add78178536","-2495":"568e32aa58c305f6","-2494":"6f31922eb25c7184","-2493":"c676b6663e55884d","-2492":"aa31154d212043b7","-2491":"e8e38a3462ada9d5","-2490":"9920584027fc515a","-2489":"84a72beb7b923f6e","-1494":"3022df97656e677e","-1493":"a1baf5aaeade0d4a","-1492":"75c40bf982312e2d","-1491":"6b5f7be8ce02dda7","-1490":"2078ecc8018333a3","-1489":"eff295554964c2d0","-1488":"26f7564b7be3775c","-1487":"7cd7cf27679e276a","-1486":"e9a1d9faa36d71f8","-495":"915a8d328c4af87f","-494":"3b9b269397c7d6f4","-493":"c8d4d3bd20174e08","-492":"bcfa545cce5bc71c","-491":"0c3b2b669a527e14","-490":"2544206a5fc2bf2c","-489":"0b8f9ec3ff11fe9b","-488":"073d1b09d8750e5f","-487":"df7bb33ef18d53d8","505":"d197d3793d0568e2","506":"6299431baa88c049","507":"ef53cf87f7b47e7f","508":"92a5375690165b78","509":"b8e58d269f3c0169","510":"7b2ab18bfa0a4015","511":"b4c58f095aabbbfa","512":"a153be8102706bec","513":"c31eace92c752781","1505":"bd3a9a628645e3dc","1506":"c8ab99c758634975","1507":"b494b51418e80093","1508":"7de388905a078934","1509":"32b9e1b11cdf0a64","1510":"3b40983103cb92e1","1511":"e7e996083e25ebfa","1512":"ef2aef86a8214386","1513":"1fbd200a812c37bd","1514":"e49f3870de8003a7","2505":"74242525372ec7a8","2506":"c1e89a13f8bd85a8","2507":"d27212bbd4a31f5a","2509":"8a6a11ad9258a530","2510":"075a3a26c0db4121","2511":"5ecd8bbbc698f44d","2512":"f9ff5f801757017b","2513":"052d8b36cf3a7daa","2514":"ab7f73349f02fb3f","3505":"1e8a9987112f5b06","3506":"606bf59e6f54732f","3507":"32022c62a7f492d8","3508":"55e63d7e31810bd1","3509":"8cf2a90e200ae1a3","3510":"4dadf32fe110d5d2","3511":"d38bcc3cb885034b","3512":"1a7f8f2d32706e08","3513":"9919d8ef73f0e7b6","3514":"f8a910543210a136","3515":"10a239c6aed09168","4505":"718b3a70c2ebfd7d","4506":"b2097a451a52c0a7","4507":"b4574b4de9c531e1","4508":"0905be7d05ed1def","4509":"24bbb727242c7b76","4510":"1838b89cc79a539d","4511":"d4a2168530f6450b","4512":"3a2f88c0e7de8f8d","4513":"59eea101dd3dbc79","4514":"d98b1efe23f03420","4515":"bdf84cc16bc10b7d","5505":"80398e49058853fd","5506":"59acc269fe1293d0","5507":"8edc7d43df924f17","5508":"2bcf39ea42afb1c3","5509":"c890a1dc324b4fec","5510":"9eeeb875dd9d2b2c","5511":"94d01821a04d16e4","5512":"d9fe9ebd06b5a015","5513":"fab5e7f5c5dda23c","5514":"0e6a4651e00940c9","5515":"076b7a12777d6207","6504":"42790cdfc8b77c5b","6505":"d7a3dfb414e1d7cb","6506":"e85e8aa17f9a9496","6507":"394923f5c02292bf","6508":"d42507eba9ca5cf9","6509":"d96afe736939765d","6510":"aaba6c8838387976","6511":"a26faf48668fcb8a","6512":"00e5817e8463a45e","6513":"a002f9116f3d9141","6514":"b892900ee8eb2dea","6515":"db687814be4878ab","7504":"a80e572d7a06fdda","7505":"11992a102ce1260d","7506":"ff7969b9a6cda662","7507":"ceef67b8aae805b5","7508":"e74461889ea694ca","7509":"390b03025446626c","7510":"084486e535d5b30a","7511":"c23078bce6c42bf5","7512":"08bb24561a48a0d7","7513":"ff1f7a687ba74093","7514":"0ceae3b972e8ea21","7515":"79d57572adef8c59","8505":"429d8ad2426476a1","8506":"ed2e6a126fcff5cf","8507":"39095fa41ac9c5b1","8508":"a18b83fa689b8b33","8509":"d4ad2aacc66f3980","8510":"87bd1bc7a540e957","8511":"26e5d63e369828c9","8512":"be0ea4565c157399","8513":"cb469bb664586aad","8515":"4fc5619d55f35768","9507":"075dd3213d42c877","9509":"ff656db1bb214831","9510":"553c4827225759ff","9511":"728b908c3cb73698","9512":"4881ce282131d86f","9513":"4e8b8b4ab4e6019e","10509":"10f79384c2f7b34d","10510":"20e529d48aa296de","10511":"0ccbaea429d73311","10512":"1cc128dfc22a24a6","10513":"57c9e30a795a5479","11511":"79460afe2aa4134d","11514":"c7d77fb481cbe93d","11515":"5c9004b5c92c2551","12514":"0632fae6159d8b80","12515":"e7f7259ea31e046e"}}
const key=(x,y)=>Math.floor(x/step)*1000+Math.floor(y/step)+500
const cell=([x,y])=>key((x-origin[0])*1e6,(y-origin[1])*1e6)
const cache=new Map()
function decode(data){
 const bytes=new Uint8Array(data),[n,m,k]=new Uint32Array(data,0,3)
 if(!n||n>2e6||m>6e6||12+k>bytes.length)throw Error('步行分区数据损坏')
 const stops=JSON.parse(new TextDecoder().decode(bytes.subarray(12,12+k)))
 let ptr=12+k
 function column(len,delta=false){
  const a=new Int32Array(len)
  for(let i=0,prev=0;i<len;i++){
   let num=0,shift=0,v
   do{v=bytes[ptr++];num|=(v&127)<<shift;shift+=7}while(v>=128)
   a[i]=delta?(prev+=(num>>>1)^-(num&1)):num
  }
  return a
 }
 const ids=column(n,true),x=column(n,true),y=column(n,true),area=column(n),flags=column(n),degree=column(n),rows=column(n),to=column(m,true),cost=column(m)
 if(ptr!==bytes.length)throw Error('步行分区不完整')
 return {ids,x,y,area,flags,degree,rows,to,cost,stops}
}
async function download(id){
 for(let attempt=0;attempt<3;attempt++){
  const ctl=new AbortController()
  let timer
  const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>ctl.abort(),25000+attempt*5000)}
  try{
   arm()
   const r=await fetch('walk/'+tiles[id]+'.bin',{signal:ctl.signal,priority:'high'})
   if(!r.ok)throw Error()
   const reader=r.body.pipeThrough(new DecompressionStream('gzip')).getReader()
   const parts=[]
   for(;;){
    const {done,value}=await reader.read()
    if(done)break
    arm();parts.push(value)
   }
   return decode(await new Blob(parts).arrayBuffer())
  }catch{
   if(attempt===2)throw Error('附近步行路网未加载，点地图可重试')
  }finally{clearTimeout(timer)}
 }
}
function load(id){
 if(!cache.has(id))cache.set(id,download(id).catch(e=>{cache.delete(id);throw e}))
 const hit=cache.get(id)
 cache.delete(id);cache.set(id,hit)
 if(cache.size>36)cache.delete(cache.keys().next().value)
 return hit
}
function join(parts){
 const entries=[...parts.values()]
 const ids=Int32Array.from(new Set(entries.flatMap(t=>Array.from(t.ids)))).sort()
 const n=ids.length,idx=new Map()
 ids.forEach((id,i)=>idx.set(id,i))
 const x=new Int32Array(n),y=new Int32Array(n),area=new Int32Array(n),tiny=new Uint8Array(n),degree=new Int32Array(n)
 const stops=new Map(),fords=new Set(),edges=new Array(n)
 for(const t of entries){
  let ptr=0
  const index=t.ids.map(v=>idx.get(v))
  for(let i=0;i<index.length;i++){
   const u=index[i]
   x[u]=t.x[i];y[u]=t.y[i];area[u]=t.area[i];tiny[u]=t.flags[i]&1
   degree[u]=t.degree[i]
   if(t.flags[i]&2)fords.add(u)
   const name=t.stops[t.ids[i]]
   if(name)stops.set(u,name)
   const row=edges[u]??=[]
   for(let j=0;j<t.rows[i];j++,ptr++){
    const v=index[t.to[ptr]]
    let at=0
    while(at<row.length&&row[at]<v)at+=2
    if(row[at]!==v)row.splice(at,0,v,t.cost[ptr])
   }
  }
 }
 const off=new Int32Array(n+1),missing=new Map()
 for(let u=0;u<n;u++){
  off[u+1]=off[u]+edges[u].length/2
  if(edges[u].length<2*degree[u])missing.set(u,key(x[u],y[u]))
 }
 const to=new Int32Array(off[n]),cost=new Int32Array(off[n])
 for(let u=0;u<n;u++){
  let j=off[u]
  for(let k=0;k<edges[u].length;k+=2){to[j]=edges[u][k];cost[j++]=edges[u][k+1]}
 }
 return {n,x,y,area,tiny,stops,fords,off,to,cost,missing}
}
async function search(a,b,exit){
 const parts=new Map()
 let pending=[...new Set([cell(a),...(b?[cell(b)]:[])])].filter(i=>tiles[i])
 while(pending.length){
  const keys=pending.slice(0,4)
  postMessage({region:true,count:parts.size})
  const blocks=await Promise.all(keys.map(load))
  keys.forEach((k,i)=>parts.set(k,blocks[i]))
  const solve=network(join(parts))
  const r=solve(a,b,exit)
  if(!r.more)return r
  pending=r.more.filter(i=>tiles[i]&&!parts.has(i))
  if(!pending.length)throw Error('分区路网不完整，请更新地图')
 }
 throw Error('选点附近没有收录步道')
}
onmessage=async({data:{id,a,b,kind}})=>{
 try{
  if(kind==='warm'){postMessage({id,ready:true});return}
  const result=await search(a,b,kind==='exit')
  if(result.stopIndex!=null){result.stop={name:result.stopIndex};delete result.stopIndex}
  postMessage({id,...result})
 }catch(e){postMessage({id,error:e.message})}
}
