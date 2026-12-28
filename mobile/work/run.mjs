import {spawnSync} from 'node:child_process'
import {existsSync, readFileSync, readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const web=['TykLab-iOS/Web','TykLab-Android/Web']
const roots=['TykLab-iOS/TykLab/Laboratory','TykLab-Android/app/src/main/assets']
const py=process.env.PYTHON||(process.platform==='win32'?'python':'python3')
function run(exe,args,cwd='.',env={}){
  console.log('>',cwd,args.join(' '))
  const p=spawnSync(exe,args,{cwd,stdio:'inherit',env:{...process.env,...env}})
  if(p.error)throw p.error
  if(p.status!==0)throw Error(args[0]+' exit '+p.status)
}
const node=(script,cwd,env)=>run(process.execPath,[script],cwd,env)
const sync=()=>run(py,['sync-android10.py'])
const stages={
 bootstrap(){
  if(!process.env.npm_execpath)throw Error('Use npm run bootstrap')
  sync()
  for(const path of web)run(process.execPath,[process.env.npm_execpath,'ci','--no-fund','--no-audit'],path)
 },
 build(){
  sync()
  for(const path of web)node('build.mjs',path)
  const catalogs=roots.map(r=>JSON.parse(readFileSync(r+'/catalog.json','utf8')))
  assert.deepEqual(catalogs[0],catalogs[1])
  assert(!readFileSync(roots[1]+'/museum.js','utf8').includes('onlineGuide'))
  assert(!readFileSync('TykLab-Android/app/src/main/AndroidManifest.xml','utf8').includes('android.permission.INTERNET'))
 },
 test(){
  for(const path of web)for(const test of ['test.mjs','test-benches.mjs','test-five.mjs','test-optics.mjs'])node(test,path)
 },
 web(){
  for(const f of ['export19','export20','interactive19','map19','senior19'])node(f+'.mjs')
 },
 ui(){
  for(const test of ['test20','test-trial22','test-trial-bridge22','test-optics23','all19','bench19','preview19','verify-interactive19','check-course19','verify-map19'])node(test+'.cjs')
  for(const path of roots)node('course19.cjs','.',{LAB_ROOT:resolve(path)})
 },
 regression(){
  for(const path of roots)for(const test of ['qa19','verify-labs','sequence15','extras15','tour10','notebook10'])node(test+'.cjs','.',{LAB_ROOT:resolve(path)})
 },
 verify(){
  const baseline=JSON.parse(readFileSync('../releases/23/assets.json','utf8'))
  for(const [root,files] of Object.entries(baseline)){
   assert.deepEqual(readdirSync(root).sort(),Object.keys(files).sort())
   for(const [f,digest] of Object.entries(files))assert.equal(createHash('sha256').update(readFileSync(root+'/'+f)).digest('hex'),digest,root+'/'+f)
  }
  console.log('Build 23 assets match the APK and iOS simulator app')
 }
}
const cmd=process.argv[2]
if(!Object.hasOwn(stages,cmd))throw Error('Unknown stage')
if(!['bootstrap','verify'].includes(cmd)&&!existsSync(web[0]+'/node_modules/esbuild'))throw Error('Run npm run bootstrap first')
stages[cmd]()
