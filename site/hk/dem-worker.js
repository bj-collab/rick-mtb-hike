// Thread-local decoding for terrain. Cache the native SRTM tile, not synthetic image detail.
const loaded=new Map()
async function decode(key){
 const res=await fetch('land/11-'+key+'.png')
 if(!res.ok)throw Error('地形数据暂时不可用')
 const image=await createImageBitmap(await res.blob(),{colorSpaceConversion:'none'})
 const c=new OffscreenCanvas(512,512),ctx=c.getContext('2d')
 ctx.drawImage(image,0,0);image.close()
 const pixels=ctx.getImageData(0,0,512,512).data,grid=new Float32Array(512*512)
 for(let i=0;i<grid.length;i++)grid[i]=pixels[4*i]*256+pixels[4*i+1]+pixels[4*i+2]/256-32768
 return grid
}
const canceled=new Set()
onmessage=async({data:{id,z,x,y,cancel}})=>{
 if(cancel){canceled.add(id);if(canceled.size>128)canceled.delete(canceled.values().next().value);return}
 try{
  const f=2**(z-11),key=Math.floor(x/f)+'-'+Math.floor(y/f)
  if(!loaded.has(key)){
   if(loaded.size>=12)loaded.delete(loaded.keys().next().value)
   loaded.set(key,decode(key).catch(e=>{loaded.delete(key);throw e}))
  }
  const grid=await loaded.get(key)
  if(canceled.delete(id))return
  const size=128,can=new OffscreenCanvas(size,size),ctx=can.getContext('2d'),out=ctx.createImageData(size,size)
  for(let j=0;j<size;j++){
   const v=Math.max(0,Math.min(510.999,((y%f)*512+(j+.5)*4)/f-.5)),row=Math.floor(v)*512,b=v%1
   for(let i=0;i<size;i++){
    const u=Math.max(0,Math.min(510.999,((x%f)*512+(i+.5)*4)/f-.5)),k=row+Math.floor(u),a=u%1
    const h=((1-a)*grid[k]+a*grid[k+1])*(1-b)+((1-a)*grid[k+512]+a*grid[k+513])*b
    const val=Math.round((h+32768)*256),p=(j*size+i)*4
    out.data[p]=val>>16;out.data[p+1]=(val>>8)&255;out.data[p+2]=val&255;out.data[p+3]=255
   }
  }
  ctx.putImageData(out,0,0)
  const data=await (await can.convertToBlob()).arrayBuffer()
  if(!canceled.delete(id))postMessage({id,data},[data])
 }catch(e){postMessage({id,error:e.message})}
}
