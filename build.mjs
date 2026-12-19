import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import {titles} from './src/score.mjs'

const read=file=>readFileSync(file,'utf8')
const encode=file=>readFileSync(file).toString('base64')
const files=['Beyond_the_Morning_Tide','A_Waltz_for_the_Tide','Salt_and_Steel',
 'Iron_Wake_Blue_Waters','Steel_Beneath_the_Tide','Iron_Hull_at_Midnight',
 'jonathanslattermusic-sea-gently-lapping-waves-far-away-seagulls-486892',
 'kokoreli777-sea-waves-169411','Beneath_the_Silver_Tide','Salt_and_Timber','Saltwater_Promenade','The_Glass_Expressway']
if(files.length!==titles.length)throw Error('Audio catalogue mismatch')
const clips='alarm back burst clang dash effort engine fire flak heavy lock parry radio rain shell shot sonar spray strike swing thunder oilSurge oilDraw splashLight1 splashLight2 splashLight3 splashLight4 splashHeavy1 splashHeavy2 splashHeavy3 splashHeavy4'.split(' ')
const score=[...files,...clips].map((name,i)=>{
 const src='audio/'+name+'.mp3'
 if(!readFileSync('docs/'+src).length)throw Error('Missing '+src)
 return '<script type="audio/mpeg" id="'+(i<files.length?'mp3-'+i:'fx-'+name)+'" data-track="'+src+'"></script>'
}).join('')
const {outputFiles}=await build({entryPoints:['src/src.js'],write:false,minify:true,bundle:true,
 loader:{'.bin':'binary','.png':'dataurl','.webp':'dataurl'}})
let css='',license=read('node_modules/three/LICENSE')
for(const [font,weight] of [['barlow',700],['rajdhani',700],['orbitron',900],['orbitron',700]]){
 const base='node_modules/@fontsource/'+font
 const data=encode(base+'/files/'+font+'-latin-'+weight+'-normal.woff2')
 css+='@font-face{font-family:'+font+';font-weight:'+weight+';src:url(data:font/woff2;base64,'+data+') format("woff2")}\n'
 if(weight===700)license+='\n'+read(base+'/LICENSE')
}
const html=read('src/head').replace('ARTURL','data:image/webp;base64,'+encode('src/art.webp'))
 .replace('RINURL','data:image/webp;base64,'+encode('src/rin.webp'))
 .replace('/*FONTS*/',css).replace('<!--SCORE53-->',score)
 +outputFiles[0].text+'</script><!--'+license.replaceAll('--','- -')+'--></body></html>'
writeFileSync('docs/index.html',html)
writeFileSync('docs/third-party.txt',license)
console.log('Web entry point built at docs/index.html')
