function bootRouter(){
 let data,n,xy,h,offset,edge,dist,back,blocked=new Set()
 function init(buffer){
  data=new Int32Array(buffer);n=data[0];xy=data.subarray(1,1+n*2);h=data.subarray(1+n*2,1+n*3)
  offset=data.subarray(1+n*3,2+n*4);edge=data.subarray(2+n*4)
  dist=new Float64Array(n);back=new Int32Array(n)
 }
 function delta(a,b){return Math.hypot(xy[2*a]-xy[2*b],xy[2*a+1]-xy[2*b+1])}
 function path(a,b,cap){
  if(a===b)return {cost:0,ids:[a]}
  if(delta(a,b)>50000)return null
  let heap=[],total=0
  dist.fill(Infinity);dist[a]=0
  function insert(i,c){
   let e={i,c,f:c+delta(i,b)},j=heap.length
   while(j>0){let p=(j-1)>>1;if(heap[p].f<=e.f)break;heap[j]=heap[p];j=p}
   heap[j]=e
  }
  insert(a,0)
  while(heap.length){
   let {i,c}=heap[0],last=heap.pop()
   if(heap.length){
    let j=0
    while(2*j+1<heap.length){
     let l=j*2+1
     if(l+1<heap.length&&heap[l+1].f<heap[l].f)l++
     if(last.f<=heap[l].f)break
     heap[j]=heap[l];j=l
    }heap[j]=last
   }
   if(c>dist[i])continue
   if(c+delta(i,b)>cap)return null
   if(i===b){
    let ids=[i]
    while(i!==a){i=back[i];ids.push(i)}
    return {cost:c,ids:ids.reverse()}
   }
   if(++total>600000||c>85000)continue
   for(let j=offset[i]*2;j<offset[i+1]*2;j+=2){
    let k=edge[j],cost=c+edge[j+1]
    if(cost>=dist[k]||blocked.has(i*n+k))continue
    dist[k]=cost;back[k]=i;insert(k,cost)
   }
  }
  return null
 }
 function dirs(s){return s.both?[s.ids,s.ids.slice().reverse()]:[s.ids]}
 function route(list,auto=false){
  blocked.clear()
  for(let s of list)for(let i=1;i<s.ids.length;i++){
   let a=s.ids[i-1],b=s.ids[i];blocked.add(a*n+b);blocked.add(b*n+a)
  }
  let dp=dirs(list[0]).map(ids=>({end:ids.at(-1),cost:0,legs:[ids]}))
  for(let j=1;j<list.length;j++){
   let next=[]
   for(const ids of dirs(list[j])){
    let best=null
    for(let v of dp){
     let p=path(v.end,ids[0],auto&&j===list.length-1?30000:85000)
     if(p&&(!best||v.cost+p.cost<best.cost))best={end:ids.at(-1),cost:v.cost+p.cost,legs:[...v.legs,p.ids,ids]}
    }
    if(best)next.push(best)
   }
   if(!next.length)return {fail:j}
   dp=next
  }
  let winner=dp.sort((a,b)=>a.cost-b.cost)[0],km=0,exact=0
  let legs=winner.legs.map((ids,l)=>{
   let len=0
   let line=ids.map((i,j)=>{
    if(j>0){
     let a=ids[j-1],ok=false
     for(let t=offset[a]*2;t<offset[a+1]*2;t+=2)if(edge[t]===i){ok=true;break}
     if(!ok)throw Error('方向或节点异常')
     let d=delta(a,i);len+=d;km+=d*.001;exact++
    }
    return [xy[i*2]*.001,xy[i*2+1]*.001,h[i],km]
   })
   return {line,len}
  })
  return {legs,km,exact}
 }
 function score(s,t,prior){
  let best=Infinity
  for(let a of dirs(s))for(let b of dirs(t)){
   let i=a.at(-1),j=b[0],u=a[0],v=b.at(-1)
   if(prior&&delta(prior,u)>delta(prior,i))continue
   let straight=delta(u,v),d=delta(i,j),detour=delta(u,i)+delta(j,v)+d-straight
   best=Math.min(best,d+.55*detour)
  }
  return best
 }
 self.onmessage=async e=>{
  let {id,packed,list,pool}=e.data
  try{
   if(packed){
    let bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(packed):Uint8Array.from(atob(packed),c=>c.charCodeAt(0))
    init(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
    self.postMessage({ready:n});return
   }
   if(pool){
    let last=list.at(-1),prev=list.at(-2)
    let scores=pool.map(t=>[score(last,t,prev?.ids[0]),t]).filter(([d])=>d<12000).sort((a,b)=>a[0]-b[0])
    let best=Infinity,res=null
    for(let [d,t] of scores.slice(0,14)){
     if(d>best*1.8+400)break
     let r=route([...list,t],true)
     if(r.fail)continue
     let length=r.legs.at(-2).len,cost=length+.45*d
     if(length<=15000&&cost<best){best=cost;res={...r,add:t.id}}
    }
    self.postMessage({id,...(res||{none:true})})
   }else self.postMessage({id,...route(list)})
  }catch(e){self.postMessage({id,error:String(e)})}
 }
}

