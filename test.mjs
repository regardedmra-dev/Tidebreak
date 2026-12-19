import {build} from 'esbuild'
import {readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const files=readdirSync('src').filter(f=>/\.test\.m?js$/.test(f))
for(const name of files){
 const {outputFiles}=await build({entryPoints:['src/'+name],platform:'node',target:'node22',loader:{'.bin':'binary'},bundle:true,write:false})
 execFileSync(process.execPath,['-'],{input:outputFiles[0].contents,stdio:['pipe','inherit','inherit']})
}
console.log(files.length+' tests passed')
