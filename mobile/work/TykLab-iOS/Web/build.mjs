import {signedPhysics} from './mobile-forces.mjs'
import {museumBuild} from './museum-build.mjs'
import {build} from 'esbuild'
import {readFileSync as file,writeFileSync,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
const icons=createRequire(import.meta.url)('lucide')
const read=p=>file(p,'utf8')
const out=process.argv[2]||'../TykLab/Laboratory'
mkdirSync(out,{recursive:true})
function url(path){
 const name=path.split('/').pop()
 writeFileSync(out+'/'+name,file(path))
 return name
}
const font='node_modules/@fontsource-variable/manrope/'
let css=read(font+'index.css').match(/@font-face\s*\{[^}]+\}/g).filter(f=>/manrope-(latin|cyrillic)-wght/.test(f)).join('\n').replace(/url\(\.\/(.*?)\)/g,(_,p)=>'url('+url(font+p,'font/woff2')+')')
const museumFonts=css
css+=read('style.css').replace('vector.png',url('vector.png','image/png'))
// iOS 26.3 simulator: JSC may crash while flattening long ropes in toLowerCase().
// Three's UUID lookup table is already lowercase. Join exactly the same pieces once.
const flatIDs={name:'webkit-uuid',setup(build){
 build.onLoad({filter:/three\.core\.js$/},({path})=>{
  const src=read(path)
  const contents=src.replace(/const uuid = (_lut\[[^;]+);[^}]*return uuid\.toLowerCase\(\);/,(_,pieces)=>{
    const items=pieces.split(/\s*\+\s*/)
    if(items.length!==20)throw Error('Review Three.js UUID layout')
    return 'return ['+items.join(',')+'].join("");'
  })
  if(contents===src)throw Error('Review the Three.js WebKit workaround')
  // Use native pattern literals for the pinned r188 track-name expressions.
  const reserved=/[\[\]\.:\/]/g
  const track=/^((?:[^\[\]\.:\/]+[\/:])*)([^\[\]:\/]+)?(?:\.([^\[\]\.:\/]+)(?:\[(.+)\])?)?\.([^\[\]\.:\/]+)(?:\[(.+)\])?$/
  const flatTrack=contents.replace(/const _RESERVED_CHARS_RE = [\s\S]*?const _trackRe = new RegExp\([^;]+\);/,
   ()=>'const _reservedRe = '+reserved+';const _trackRe = '+track+';')
  if(flatTrack===contents)throw Error('Review Three.js track pattern')
  return {contents:flatTrack,loader:'js'}
 })
}}
const result=await build({entryPoints:['app.js'],bundle:true,plugins:[signedPhysics,flatIDs],loader:{'.wav':'binary'},format:'iife',target:'safari16',minify:true,write:false,legalComments:'inline'})
const mixer=read('Museum/layout.html').split('<div id="soundControls">')[1].split('</section></div>')[0]
css+=read('Museum/sound.css').split('#stageMute{display:none')[0]+read('extras.css')+read('Museum/lab.css')
let html=read('index.html').replace('<!--mixer-->','<div id="soundControls">'+mixer+'</section></div>').replace(/@(\w+)@/g,(_,k)=>'<svg data-key="'+k+'" viewBox="0 0 24 24" aria-hidden="true">'+icons[k].map(([tag,attr])=>'<'+tag+' '+Object.entries(attr).map(([a,b])=>a+'="'+b+'"').join(' ')+'/>').join('')+'</svg>')
const licenses=['three','lucide','@fontsource-variable/manrope','katex'].map(m=>read('node_modules/'+m+'/LICENSE')).join('\n')
const k='node_modules/katex/dist/'
css+=read(k+'katex.min.css').replace(/url\((fonts\/[^)]+\.woff2)\)[^}]+/g,(_,p)=>'url('+url(k+p)+') format("woff2")')
writeFileSync(out+'/katex.min.js',file(k+'katex.min.js'))
html=html.replace('/*CSS*/',()=>css).replace('<script>/*JS*/</script>','<script defer src="simulation.js"></script>')+'\n<!--\n'+licenses+'\n-->'
writeFileSync(out+'/simulation.js','setTimeout(function(){\n'+result.outputFiles[0].text+'\n},0);')
writeFileSync(out+'/Lab.html',html)
console.log(html.length,'characters')

await museumBuild(out,flatIDs,museumFonts,licenses)
