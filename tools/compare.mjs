// Run from the web project. Give both source trees, the art directory and output file.
import {build} from 'esbuild'
import {resolve} from 'node:path'
import {readFile,writeFile} from 'node:fs/promises'
const [oldSrc,newSrc,art,out]=process.argv.slice(2)
if(!out)throw Error('Expected oldSrc newSrc artDir Compare.html')
const input=await readFile('tools/inspect.js','utf8')
async function bundle(src,name){
 const {outputFiles}=await build({
  stdin:{contents:input,resolveDir:resolve(src)},bundle:true,globalName:name,
  write:false,minify:true,nodePaths:[resolve('node_modules')],
  loader:{'.bin':'binary','.webp':'dataurl','.png':'dataurl'}
 })
 return outputFiles[0].text.replaceAll('</script','<\\/script')
}
async function sheets(pilot){
 const id=pilot.toLowerCase()
 return Promise.all([pilot+'-motion.png',pilot+'-turnaround.png',id+'-bikini.jpeg',id+'-bald-body.jpeg'].map(async file=>
  'data:image/'+file.split('.').pop()+';base64,'+(await readFile(resolve(art,file))).toString('base64')))
}
const [before,after,kai,rin,html]=await Promise.all([bundle(oldSrc,'v59'),bundle(newSrc,'v60'),sheets('Kai'),sheets('Rin'),readFile('tools/compare.html','utf8')])
await writeFile(out,html.replace('/*BUNDLES*/',()=>before+'\n'+after).replace('/*ART*/',()=>JSON.stringify([kai,rin])))
