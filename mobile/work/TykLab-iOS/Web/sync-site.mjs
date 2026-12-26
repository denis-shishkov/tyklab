// Pull only the web client at a committed revision. Never copy backend keys or server files.
import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
const root=resolve(process.argv[2]||'../../../..')
const git=(...args)=>execFileSync('git',['-C',root,...args],{maxBuffer:32*1024*1024})
const commit=git('rev-parse','HEAD').toString().trim()
const paths=git('ls-tree','-r','--name-only',commit).toString().trim().split(/\r?\n/).filter(f=>
 /^(?:stands\/)?[a-zA-Z0-9_-]+\.(?:js|css)$/.test(f)||/^sounds\/[\w-]+\.(js|wav)$/.test(f)||['layout.html','atlas.png','vector.png','build.mjs','package.json'].includes(f))
const hash=createHash('sha256')
const dst=resolve('Museum')
mkdirSync(dst+'/sounds',{recursive:true})
mkdirSync(dst+'/stands',{recursive:true})
const old=existsSync(dst+'/source.json')?JSON.parse(readFileSync(dst+'/source.json')):{files:[]}
for(const f of paths){
 const data=git('show',commit+':'+f)
 hash.update(f).update(data)
 writeFileSync(dst+'/'+f,data)
}
for(const f of old.files)if(!paths.includes(f)&&/^(stands\/)?[a-zA-Z0-9_-]+\.(js|css)$/.test(f))rmSync(dst+'/'+f,{force:true})
const source={commit,files:paths,digest:hash.digest('hex')}
writeFileSync(dst+'/source.json',JSON.stringify(source,null,2))
console.log('Museum',commit,paths.length,source.digest)
