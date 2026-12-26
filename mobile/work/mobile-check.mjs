// Read-only check. Run from work/. Do not update baseline until both builds pass.
import {readFileSync as file} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
const live=path=>execFileSync(process.platform==='win32'?'curl.exe':'curl',['--fail','--silent','--show-error','--retry','2','--max-time','20','https://tyklab.ru'+path],{encoding:'utf8',maxBuffer:8e6})
const get=f=>JSON.parse(file(f,'utf8'))
const meta=get('TykLab-iOS/TykLab/Laboratory/catalog.json')
const baseline=get('mobile-tested.json')
const android=get('TykLab-Android/app/src/main/assets/catalog.json')
const home=live('/')
const siteMap=live('/sitemap.xml')
const paths=[...siteMap.matchAll(/<loc>https:\/\/tyklab\.ru([^<]+)<\/loc>/g)].map(m=>m[1]).filter(x=>x!=='/')
if(!paths.length)throw Error('Sitemap parser')
const assets=[...new Set(home.match(/\/assets\/[a-f0-9]{20}\.(?:css|js)/g))].sort()
if(assets.length!==2)throw Error('Check server asset scheme')
const pathsApp=[...meta.rooms,...meta.experiments.filter(x=>!x.mobileOnly).map(x=>x.path)]
pathsApp.push(...(meta.info||['/about/']))
const delta={added:paths.filter(x=>!pathsApp.includes(x)),absent:pathsApp.filter(x=>!paths.includes(x))}
const sync=meta.digest===baseline.digest&&android.digest===meta.digest&&get('TykLab-iOS/Web/Museum/source.json').digest===meta.digest&&get('TykLab-Android/Web/Museum/source.json').digest===meta.digest
const updated=assets.join()!==baseline.assets.join()||!sync||delta.added.length>0||delta.absent.length>0
console.log(JSON.stringify({assets,published:paths.length,app:pathsApp.length,delta,sync,updated},null,2))
if(process.argv.includes('--match')){
 const source=file('../../index.html','utf8')
 const tag=key=>source.split('<'+key+'>')[1].split('</'+key+'>')[0]
 const path=(data,ext)=>'/assets/'+createHash('sha256').update(data).digest('hex').slice(0,20)+'.'+ext
 const css=tag('style').replace(/data:image\/png;base64,([A-Za-z0-9+/=]+)/g,(_,data)=>path(Buffer.from(data,'base64'),'png'))
 const local=[path(css,'css'),path(tag('script'),'js')].sort()
 console.log('Local',local)
 if(local.join()!==assets.join())throw Error('Check published revision against local source before importing')
}
if(updated)process.exitCode=2
