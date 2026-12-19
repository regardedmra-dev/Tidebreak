// Build the single-file edition on demand, so online players only load the
// audio that plays and both editions stay in sync with the same build.
export function offlineDownload(link){
 if(location.protocol==='file:'){link.hidden=true;return}
 let busy=false
 async function fetchFile(url){
  const response=await fetch(url)
  if(!response.ok)throw Error(response.status+' '+url)
  return response
 }
 function base64(blob){
  return new Promise((resolve,reject)=>{
   const reader=new FileReader()
   reader.onload=()=>resolve(reader.result.split(',')[1])
   reader.onerror=()=>reject(reader.error)
   reader.readAsDataURL(blob)
  })
 }
 link.addEventListener('click',async event=>{
  event.preventDefault()
  if(busy)return
  busy=true
  const label=link.lastChild,original=label.textContent
  try{
   const source=await (await fetchFile('./index.html')).text()
   const parts=[],total=document.querySelectorAll('script[data-track]').length
   let start=0,count=0
   for(const match of source.matchAll(/ data-track="(audio\/[\w-]+\.mp3)"><\/script>/g)){
    label.textContent='Preparing audio '+(++count)+' / '+total
    const blob=await (await fetchFile(match[1])).blob()
    parts.push(source.slice(start,match.index),'>',await base64(blob),'</script>')
    start=match.index+match[0].length
   }
   if(!total||count!==total)throw Error('Incomplete soundtrack')
   parts.push(source.slice(start))
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob(parts,{type:'text/html'}))
   a.download='Tidebreak.html'
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),60000)
   label.textContent=original
  }catch(error){
   console.warn(error);label.textContent='Download failed · Retry'
  }finally{busy=false}
 })
}
