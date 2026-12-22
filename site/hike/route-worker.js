'use strict'
// WGS84 array input/output. OSM IDs define connectivity, including overpasses.
// Data © OpenStreetMap contributors (ODbL); build with tools/hike/osm-build.py.
let graph,poi
const dist=(p,q)=>Math.hypot((p[0]-q[0])*85000,(p[1]-q[1])*111100)
function network({n,x,y,area,tiny,stops,fords,off,to,cost,missing}){
 
 // Morton-ordered blocks. Their bounding boxes include the far endpoints
 // of outgoing edges to make even long cross-block segments searchable.
 const block=256,boxes=[]
 for(let i=0;i<n;i+=block){
  let west=Infinity,south=Infinity,east=-Infinity,north=-Infinity
  for(let j=off[i];j<off[Math.min(i+block,n)];j++){
   const v=to[j]
   west=Math.min(west,x[v]);east=Math.max(east,x[v])
   south=Math.min(south,y[v]);north=Math.max(north,y[v])
  }
  for(let u=i;u<Math.min(i+block,n);u++){
   west=Math.min(west,x[u]);east=Math.max(east,x[u])
   south=Math.min(south,y[u]);north=Math.max(north,y[u])
  }
  boxes.push({i,west,east,north,south})
 }
 const point=k=>[116+x[k]/1e6,40+y[k]/1e6]
 const score=new Float64Array(n),prev=new Int32Array(n)
 // Cap hit distance. Project onto a mapped segment only; never create
 // geometry in the gap between the clicked position and the real path.
 function match(p,group){
  if(!Array.isArray(p)||!Number.isFinite(p[0])||!Number.isFinite(p[1]))throw Error('坐标无效')
  if(p[0]>=115.408&&p[0]<=115.502&&p[1]>=40.009&&p[1]<=40.065||p[0]>=115.76&&p[0]<=115.835&&p[1]>=40.536&&p[1]<=40.61)throw Error('封禁或保护区域不纳入规划，请另选开放步道')
  const a=(p[0]-116)*1e6,b=(p[1]-40)*1e6
  let best=null
  for(const box of boxes){
   if(box.west>a+1300||box.east<a-1300||box.north<b-1000||box.south>b+1000)continue
   for(let u=box.i;u<Math.min(n,box.i+block);u++){
   if(group!=null&&area[u]!==group)continue
   for(let j=off[u];j<off[u+1];j++){
    const v=to[j]
    if(Math.min(x[u],x[v])>a+1300||Math.max(x[u],x[v])<a-1300||Math.min(y[u],y[v])>b+1100||Math.max(y[u],y[v])<b-1100)continue
    const dx=(x[v]-x[u])*.085,dy=(y[v]-y[u])*.1111,l2=dx*dx+dy*dy
    if(!l2)continue
    const ax=(a-x[u])*.085,ay=(b-y[u])*.1111
    const t=Math.max(0,Math.min(1,(ax*dx+ay*dy)/l2))
    const d=Math.hypot(ax-t*dx,ay-t*dy)
    if(d>110)continue
    const bias=group==null&&tiny[u]?Math.min(d*3,35):0
    const rank=d+bias+Math.min(1,d/6)*Math.max(0,cost[j]/Math.sqrt(l2)-11)
    if(best&&best.rank<=rank+1e-6)continue
    let rev=null
    for(let i=off[v];i<off[v+1];i++)if(to[i]===u){rev=cost[i];break}
    const pos=[116+(x[u]+t*(x[v]-x[u]))/1e6,40+(y[u]+t*(y[v]-y[u]))/1e6]
    best={u,v,t,rank,pos,group:area[u],rev,c:cost[j],d}
   }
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
  const tx=dest?(dest.pos[0]-116)*1e6:0,ty=dest?(dest.pos[1]-40)*1e6:0
  const heap=[],target=new Map(),frontier=new Map()
  let winner=Infinity,finish=-1,direct=false
  score.fill(Infinity)
  function push(u,g,from){
   if(g>=score[u]||g>=winner)return
   score[u]=g;prev[u]=from
   const f=g+(dest?Math.hypot((x[u]-tx)*.085,(y[u]-ty)*.1111)*9.8:0)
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
  if(clean.length<2&&exit)throw Error("当前位置已在车站附近，请查看交通点")
  if(clean.length<2&&!exit)throw Error('两点吸附到同一位置，请重新选点')
  return {line:clean,km,warning,stopIndex:exit?stops.get(finish):undefined}
 }
 return solve
}

// Load by position. Keep the original node order, global component IDs, direction,
// restrictions and stop labels even on the edges of a tile.
const {origin,step,tiles}={"step":60000,"origin":[116,40],"tiles":{"-9506":"c43cc71ed1fb4347","-9505":"d570f56a9b9205d4","-9504":"b2da0939f0a58267","-9501":"4c1a04abb23f41e4","-9500":"1bc847017ecaa90e","-9499":"86c2899d98a2ccc8","-8507":"7da332c758266c5a","-8506":"62e781e75e32b69a","-8505":"1c0dc0049c141760","-8504":"6c18780fc8f1884f","-8503":"beb9a1cb37733b6b","-8502":"99b358e58f4b5b7f","-8501":"566e65f6b4ae904b","-8500":"dd565a14d3e56c2f","-8499":"cf7a70180bb07575","-7507":"4d3ba8aa32a06fdd","-7506":"c11347b95973873e","-7505":"fbd3544fe16c02ca","-7504":"976ff83d49e95c84","-7503":"9e7d510891484484","-7502":"35ee141523b82a29","-7501":"56e6e4299995b53d","-7500":"9887ea48ba581ffd","-7499":"f8ca2b8880de677f","-6507":"a2e8ad590c17c09f","-6506":"0d0fe0dbce47e4ae","-6505":"7ce7ea5eb3bb1cd0","-6504":"3a693a044584c26c","-6503":"44bb0afce118b52d","-6502":"400d788aee7941f1","-6501":"9d0f5332cf01873f","-6500":"851ac037baf1d09d","-6499":"01e4f71640aff8b4","-5508":"20f31af0190f436f","-5507":"f242036b2a58d850","-5506":"bed771d2a0b3318d","-5505":"ea1abb2f7395973f","-5504":"a60231fe381e6d42","-5503":"cda4f7b6782c6c32","-5502":"32b335e5f1bb716b","-5501":"bbd754cb8aaa6991","-5500":"aff6510ca767a4b8","-5499":"27c117f86551babe","-5498":"2040d1568bff82eb","-4509":"2814757f3684bbc7","-4508":"4e6936129585d6d2","-4507":"ba696f1d08464dfd","-4506":"66f89de2f9a13cb6","-4505":"a80a847d7b194783","-4504":"e2e4980594a646fb","-4503":"29b41eee224a73f7","-4502":"f86523d30a75cfe5","-4501":"3df7d3f121f25d9c","-4500":"c5c93f01acd416bd","-4499":"cf900fe5be6094f7","-4498":"ee43eda979ff9143","-4493":"8eeef762ebc6615c","-4492":"a8eb3e06cb6a1870","-4491":"e9fb229292fbaa9a","-3509":"47adcb06a0670fec","-3508":"ad48917e1eea5ba1","-3507":"745c6540688fe057","-3506":"00f6a57168c3aa83","-3505":"0296155fda898e45","-3504":"4ea214bccccaa4a1","-3503":"81b56e5585a7a0b8","-3502":"62b4638b5daf4831","-3501":"8e1efee58222ee07","-3500":"5e15fcbd7fdb6999","-3499":"887b070372fe7edd","-3498":"d0f402e0de481cc1","-3497":"50d3e2973c5e1721","-3495":"4ce79380796f4be1","-3494":"4ce79380796f4be1","-3493":"d70d7f66f75ea5f4","-3492":"2c479a655da79a08","-2509":"d9eddcabd890dcbd","-2508":"103f1cbae4b8e96c","-2507":"893b7871a23ca026","-2506":"5c7680045366c3c4","-2505":"63dc2262469b02ec","-2504":"ebe2dabca13ba7cc","-2503":"a05e38938f2b5e3b","-2502":"4e2ef38b989d2745","-2501":"261f6aa33be3e7f3","-2500":"e6b4c7da3946d26e","-2499":"f5e00dba841718ee","-2498":"8cac43a7aaee2945","-2497":"478c2e11ea0ba6aa","-2495":"a2a60fdb2ec4b558","-2494":"4e3317873945bdcc","-2493":"6c513045591c7616","-2492":"330a8344c63b4b23","-2491":"9d1c99704e5f4c0d","-1508":"120f553fec616e21","-1507":"d4423346bbefe46c","-1506":"85aba93b3955bfa1","-1505":"24d271cd01f5fd97","-1504":"bed462944e2d9204","-1503":"efdeafb956a9a6d1","-1502":"a10e7412c61b6b31","-1501":"2d3661d4db1f7567","-1500":"8ac0f2aa975b4896","-1499":"e1dc8908014b2f2d","-1498":"fc11f1b249054aea","-1497":"719d051ff4ca6b04","-1496":"4e6c20c351520241","-1495":"2e80d259a744a5a3","-1494":"bdaf027c94651558","-1493":"60e5bd734511e92d","-1492":"45f033e77ebfd2ef","-1491":"900020cdcabf968d","-1490":"918b2dad2d1dd81c","-508":"c82453a7878d657e","-507":"4978be89f4baeed7","-506":"788887f12ab7e633","-505":"e5c48246bf20c395","-504":"ba4ab09f252c9efb","-503":"62c6e65a1e42580a","-502":"b928c244d66b775b","-501":"57abe8ab8e9c63e9","-500":"82459e0d13e28173","-499":"f2e28fe661616d3f","-498":"5dc4e7fb7f1468fc","-497":"4854810b58f63393","-496":"48954af3536cdc19","-495":"4d91640c4a6d6d8b","-494":"558f145423393137","-493":"08dda328db831a06","-492":"a78d7e598a9f0d0f","-491":"c59264407480aa9d","-490":"3c81713d9cd4406d","492":"4ddb5d493e2c6c83","493":"a799bf66d0d4ba93","494":"7cbd9137b980fa51","495":"07e73def70cfd360","496":"361dee7ff9999a73","497":"ba3b10cdbd89b4bd","498":"1440cb6367dd2e72","499":"2444955ef93bc8fe","500":"666ae1c1cfd5a02b","501":"5a877e1da228c9b8","502":"599ab336183550f7","503":"dc46d78a2fee6f3b","504":"ec6497424cd86f86","505":"e7e5b1fb6960891c","506":"003eba3dcf3be9e4","507":"037e6097f632f4a2","508":"37593b4908ac10e7","509":"d36f7ff775a93582","510":"33a1de948a88e1a4","511":"af241facf1976af4","1492":"59fe772f6fe2fd30","1493":"6ac97f1f95855bf8","1494":"8acd432d31535e96","1495":"b031c078aacb244a","1496":"af77ae0d70805016","1497":"2732c3e64b7d5472","1498":"1b4d8892970542c8","1499":"2eaaf86ea8cff041","1500":"1d257a4920a928bb","1501":"fe7e73715b6a8e11","1502":"f96016c64ac09075","1503":"9e948f910b59517f","1504":"3fd5b9d165585898","1505":"07c0ff1f6d1dc6b8","1506":"90a76d0a544a730a","1507":"873499d4d70baad4","1508":"1b9c04671500ea1b","1509":"145821c422abee98","1510":"cd5402b9daca6941","1513":"9812490cf4d27328","1514":"d39a74423366f82c","2491":"0e12a66f20834ba9","2492":"d23119105ac6614f","2493":"8cdfc054ff3f76b4","2494":"2856e2bb605ea68d","2495":"c76e587c18bec740","2496":"0a2f93c99d097fa2","2497":"94cd491a9b826fea","2498":"025f6b02772357b9","2499":"525f30d11797ac4e","2500":"35e782255601e239","2501":"70de56fe2a54fe46","2502":"7cafae12ea38c21e","2503":"f4ef509e2c3b3704","2504":"cba522f0800c0602","2505":"179788a5aae350fc","2506":"29379b731c1b255d","2507":"2cff5b5ca679baa7","2508":"112e022dab185bf5","2509":"fb5ff5dd3f020733","2510":"48f343fc8c6a0004","2511":"9638f3f22afb783a","2512":"37f8274cf33e9615","2513":"ed76eba50e2a0294","2514":"aa38080c7c6624cc","3491":"fcf8427e2ea9a9b5","3492":"12b4b100cdf3fb50","3493":"df90dfee4c0990d1","3494":"6a83c64fb5d1b759","3495":"0b53d40bd4e478de","3496":"8e2d5abc3d4df311","3497":"d2a6958122ea28e6","3498":"294ba68173656efe","3499":"4fd27db73b7cc957","3500":"fd08899a09b88b8c","3501":"d744a7da6bc70737","3502":"95efb228aa598c4c","3503":"04f0026811fb4a2b","3504":"03c3c16d332325a2","3505":"afac25ef6a67d12a","3506":"40e5d97a834ec9a1","3507":"1af191d55136a3fd","3508":"96b24f0c4c878bcd","3509":"2bf7dc9c19a7dfa2","3510":"0c67cbd8292c6271","3511":"04da62683b2289ea","3512":"ebf2fb25c5e70839","4491":"cb9d27579c5657cc","4492":"3baca2c74f0e31dc","4493":"a31a81b57e366022","4494":"fe3c1019c45f42d8","4495":"a31ccecbcc2092d1","4496":"73411743a8df092e","4497":"35d7592037c42fef","4498":"f401762738f56897","4499":"7344591d3f1fdb1f","4500":"3911e94164c806a1","4501":"b393129687b73e4e","4502":"3fed32d11c87de7d","4503":"8b1dcf471b8094df","4504":"f2ab4b69953d032a","4505":"92e39ff842e312bd","4506":"c36ea1485c67053d","4507":"72e3e4d52c24a16e","4508":"faad0b6bc5f2d271","4509":"dd423b8057dfecf9","4510":"3f62986ce5280918","4511":"893794d600ac77b5","4512":"48253b69052fe333","5490":"d71bde1e28d41d03","5491":"9045a60e0c342b3f","5492":"3df8309189de1ccd","5493":"6f0ebb7a62fa50e8","5494":"a54a660a01c56515","5495":"1bdd7c0c21dc3c09","5496":"6bd5f108f3aa4249","5497":"fdf874bcc0291ac8","5498":"2e659fb8b2638e74","5499":"11a850356af99143","5500":"7d21eb2ff5aadadf","5501":"607e0588d8dc7f25","5502":"93f6736f1a988da0","5503":"6e01acfc1a019435","5504":"d706accf0c812682","5505":"44d9d2d49410bc6f","5506":"64cf44a08f6a7ec2","5507":"cfe0185be7ee8f33","5508":"39c26cfbbc4770ca","5509":"8936aeaaa000c4ec","5510":"0b31f67f5f25cda4","5511":"3c05adb7ea355a2d","5512":"56a9af727c029617","5513":"88e9192338927f52","5514":"72034f5db6a2b68b","5515":"e6ced4869904ae76","6490":"27a30e5ae33e0970","6491":"287a19ede2feafec","6492":"2e2571c51a3e731e","6493":"5412eeccbbbc7f68","6494":"ca2e3784537f0b5f","6495":"43e88d71c21b6f4f","6496":"53c646ed51e3bff9","6497":"3250324ac45c7d1a","6498":"d34f5ed7fe91cdb1","6499":"1522fa921c357ace","6500":"2e32d66db4b64a2b","6501":"918e45cea75263c5","6502":"e10cabb5fdf9c32d","6503":"d148e272369f7023","6504":"28b9b2e59672c1ec","6505":"29b65944c91c16d7","6506":"05962b48237a6a50","6507":"c9b73f60fde855da","6508":"ab197e4fa474c4ba","6509":"c97e0b1ceb80bbb3","6511":"75c1af76633e60e3","6512":"3313c48c4ce4c387","6513":"c29cca4ed0bb7d61","6514":"dca83817ec057c5b","6515":"5174a12fbfb9bbdc","7490":"2362031701e36a34","7491":"a0b46ddeea8cb095","7492":"18a9e71b69566049","7493":"c6856b28a5ee9599","7494":"12e5123f529fa067","7495":"2f8b392df45310f8","7496":"6a93692df03c3cc7","7497":"47bc7e85d80cf046","7498":"e1f82457690f9de3","7499":"92c234f68173a506","7500":"cc5661ad39f23d73","7501":"157a9507c619a43a","7502":"b9c5d91153f98d73","7503":"bb1b84cfedf3e9ef","7504":"021074ec1231547e","7505":"6225746f72c0a9ec","7506":"ef8889560ee94c82","7507":"4924283920a8d210","7508":"2efd8c6f090755e5","7509":"aada91d696449695","7510":"e6d1000e890c81b5","7511":"acc2b5535413eeb2","7512":"62adde9c16f83f4b","7513":"8e34dd489031030b","7514":"53deb8caffeaa5ec","7515":"34b683a8f9e3227c","7516":"21fb365ef139af67","8491":"ecbe157f416b69d6","8492":"1c53fe579aa39d6d","8493":"8a0745757bdcfce8","8494":"8112bee720f8ee85","8495":"0adb884af3aa5a73","8496":"b0c990ffc8cb2da7","8497":"75778fda924d599b","8498":"fdde9f59b71712e4","8499":"692ca140183e8390","8500":"24556b91765d2cd5","8501":"20a6f5ac4ced9406","8502":"92379f95257c7330","8503":"511dfb58b41a920c","8504":"ff101013f775f270","8505":"526cea616c5b6032","8506":"e4d23d1c9b9b4656","8507":"e4c53cf8ad430ec1","8508":"4447187234269c43","8509":"fd01151206bfb609","8510":"513064396a4ed22f","8511":"95c3db0e8a6cd986","8512":"373126e2c78dfe0d","8513":"1698c86936d551be","8514":"9a4614ade313203d","8515":"7d51f437f731baff","8516":"3cf1e716b0add5a1","9493":"46fb4c6ac5367837","9494":"fc161db2b4125995","9495":"40350c7f20bd2f88","9496":"08bfeccd835b0a9b","9497":"5179c93911333ae1","9498":"8fbe4f41ad09fba7","9499":"a26a9111d3e38c0f","9500":"7baaa211f0fd2587","9501":"844ebaaaffd68295","9502":"74e0b5e99b4d276d","9503":"34888cf93e2cf4c2","9504":"48a7fc319ae68d6c","9505":"0effba4f693dca69","9506":"18c2e4607959f185","9507":"1f11a097e3e3bc31","9508":"962323630b75d2f4","9509":"9ef59aec746b92d3","9510":"7282b81af218acc0","9511":"e4b3aabc74707587","9512":"00bd3053514cf657","9513":"907470439beaddb1","9514":"84dc493bd7bd1890","9515":"b0d13a33071f82fe","9516":"315b16817d6bd57c","10493":"eee49a6815dc5c38","10494":"60d1d79e5988a395","10495":"4f084ff5cd484474","10496":"bcad1c4e81e9c8bd","10497":"9fd02f0639b4bab0","10498":"15e2745d3be2afb5","10499":"1617c1ed9ffa7a46","10500":"7553a64c9bd640b8","10501":"4b4a30d73855c7a3","10502":"760211c24f51e4e5","10503":"0c99be110a0cea4f","10504":"201a14c9d0a25bd7","10505":"ef8eea9139e3fd11","10506":"bb4c94c691323733","10507":"06f22f899425e9e0","10508":"a57a0273d2b7c1ea","10509":"b33ef6424cc1053a","10510":"b80379dea8cb29d4","10511":"d8635a3034fa2ad5","10512":"481289c895fc535a","10513":"f5b98d5dddbe55fd","10514":"abed16196ba75d03","10515":"04883df98bd13367","10516":"df21e706e511ab76","10517":"c8e4b92ddf9a1701","11493":"ba7a7ad74a1096b1","11494":"f24a279545666768","11495":"87977ab4a31ff7ab","11496":"295b50e7c1191d56","11497":"7778f1d5541dcc5c","11498":"60659f5dac60bfc6","11499":"ea4dee98186fa44e","11500":"19d667798832dd67","11501":"877aab9bfca6809a","11502":"4a021be20c373cc0","11503":"2dafe138d822c932","11504":"57b037da274e8f83","11505":"a9d68e6405c556c5","11506":"e20df5a696db780d","11507":"8d20d872b59df3cc","11508":"34df618bcc03af80","11509":"f04e8c0dec8c9274","11510":"bcf6088ed1c28c82","11511":"16b16874cd74c813","11512":"4b1f0b06223873fa","11513":"798597a4f8dfb64f","11514":"f35810b513a91ba8","11515":"039c6dfe59be6420","11516":"e9448cf32c7e26e8","12493":"60c97304d7c23b84","12494":"9794d0c69002e73c","12495":"f25619867caf7dc2","12496":"d57e49977d68a905","12497":"b57f8dc37b1b2029","12498":"b55f5ceed70ea70a","12499":"d73346a03098c31b","12500":"efaae6e4594f1ec6","12501":"bc2d1130d0360b15","12502":"2d5928ebff3cea54","12503":"ead36dd8da97f0f0","12504":"b2c4ac0939ae7d1b","12505":"83ecf0b51f56d0f3","12506":"d01168be8246d733","12507":"7f67aab62a8c509d","12508":"02254773d76e3274","12509":"2cad798e909adf69","12510":"5a9bf05e9b84ec64","12511":"5a9da951ba259047","12512":"7a5186579e11e784","12513":"f9bff40feef28bc9","12514":"4d3920ab8c6a71b4","12515":"bb905fbe91382e5b","12516":"83c726dbb8a13224","13493":"91227ec61ee28018","13494":"1d339dd0632648bd","13495":"6df96c850a4fda18","13496":"4eff06327247f44e","13497":"42be08ebec6727c3","13498":"af4c162da840c1fe","13499":"e8ebf657b94a7d18","13500":"795e284cbbf1bd3f","13501":"ec3aa3532973c7f5","13502":"e6f83b716a575af1","13503":"dbfa3acde22b2e5d","13504":"ddef7269eb9fcce6","13505":"a987b36f6534947d","13506":"a8e6249acecf0ae6","13507":"241b4fd01655e865","13508":"a5302bd00c6cb649","13509":"4c41f4188e1a8995","13510":"6f201cf7867a7ffe","13511":"05e81707ef85a3c8","13512":"d5bb3d2999726729","13513":"f462b4896b4b4e07","13515":"e5fd062131d0a106","14493":"0982572345563993","14494":"fa663931a10dba21","14495":"097e4d65b76caec0","14496":"5fab72a606ef3ba0","14497":"72967c5a6f217ff9","14500":"e32cd662167aa30a","14501":"5acf7584b5222000","14502":"f27790ca2e59bd59","14503":"cf8dfba2511fa984","14504":"80eb5c80194b52be","14505":"80b8890c2a82a832","14506":"70cf23b43c82865a","14507":"bdf235611d7b581f","14508":"93faf15e8d99f043","14509":"edd0aa9efc335553","14510":"28544b9d63282917","14511":"5ab7890c73699f10","14512":"d4209ae409dd3874","14513":"31ae3907653c842b","14515":"cf2941efb3a08bc9","15494":"35a8f33e89e4d1f5","15495":"26ef791e19b0a3c5","15496":"61299b106ed2f461","15497":"913d9f166ce8d4dd","15500":"c9c4f9119df9606f","15501":"521f215f3615c656","15502":"e4f8b99580cfb72e","15503":"69dbad12cfb9f07a","15504":"e7ba9fbc5e634ab2","15505":"393546474d9da26a","15506":"df2d1fc6f5657a58","15507":"2d4a8d026e8a9b77","15508":"7b4878b9c38e65cc","15509":"360000ceec6d95bd","15510":"2f70db04299394e6","15511":"2c82f440f5cf8e57","15512":"2c6aafa6433bda2f","15513":"c0a1634ed4badbcf","16496":"caccf37ec59ec492","16500":"9f2dccdcb48d4d57","16501":"aa2cc93cdad05d44","16502":"cdf3272273541bf0","16503":"f0700437cffd9ec3","16504":"7df7e464c1c1e5ae","16505":"1815813757dd60c0","16506":"96972c3fe7964f6a","16507":"0701fbb3a4e5191f","16508":"1c7dfa3f1fdecc3a","16509":"79676e7edcecb300","16510":"29fa03f7c44ddc2c","16511":"3ac1aeb9018d2b44","17500":"89b81c7bd16919bb","17501":"ff858b54860a46e1","17502":"303ff401b605766b","17503":"a784eaab25f185dd","17504":"713ee7e4269314b0","17505":"33934c59eb07feb5","17506":"315de6fba8e03668","17507":"15921fe511468b17","17508":"d82c1cec8f06a2ab","17509":"be38f0495476e864","17510":"b1f8cd0927dc5e90","17511":"d38a3e1644f7e78d","18500":"e28ee033bd4fbfc4","18501":"a4d6d167c44ff0fc","18502":"dc18bfdb56454b1a","18503":"42c8a271e97a8499","18504":"ee4b935cf7f1e583","18505":"2b0c7e33da8fa546","18506":"8425acd4accbc8b9","18507":"17352bfb7aacc3d1","18508":"0ccbd5399acb47c8","18509":"512306cbd6e6a3fb","18510":"7a9dc7dc779be8a8","18511":"72b5fa121a5601d9","19500":"6672dc856aee6554","19501":"0cda213aa1404c7f","19502":"7b02f275b8b1743c","19503":"5748b1b700010325","19504":"d6597a641cae4b77","19505":"7df6a1ee8df90ebf","19506":"4419e8e650d437dc","19507":"5d1b5fc6cd56bed1","19508":"680fef9689b83c80","19509":"60d6af44202f1735","19510":"8b8d14f17962124a","19511":"315f9bbe5f7416d1","20501":"6f09649046f2eaeb","20502":"4cee4b508177d3e6","20503":"718d5af6f525d7e8","20504":"e81079c6da819ff1","20505":"a43ec89e13198536","20506":"117f2e57593e2452","20507":"11621a57e1440f7c","20508":"eadc483394d4948a","20509":"1ca5f892e502794f","20510":"4670c04dd22ee0b3","20511":"091a2b1528e3ce60","21501":"29685101af9657d9","21502":"42b44118b1c2d02a","21503":"cfbc54b06e8483a8","21504":"e22b27e21b01ebdf","21505":"cd979ba25b18bf58","21506":"76b008a7c40d9066","21507":"91720816cfc3dc71","21509":"2bba38b8fe763d00","21510":"8a20e84e09a906e6","21511":"2eb5ba221a76c990","22502":"dbe05caf2a5c1522","22503":"771fa95caf3b7ce8","22504":"2464dcb4031bc30f","22509":"4ed7680aca4b8d22","22510":"1097993444cbf664","22511":"cbe18856042b04af","23502":"3266eb750a990633","23503":"5192b9121f33c3bb","23504":"e280c7831d78494e","23509":"93f12d66d9b3956a","23510":"3aecc8d94fa9d956","23511":"682459c5bbf25805","24509":"1d2d0017c4b3a13a","24510":"7aa9462dbb978c0c","24511":"6ec90ee6bb660b22","25510":"a3b7ae2fd28a0afc"}}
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
