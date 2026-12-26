const path=require('path'),fs=require('fs'),assert=require('node:assert/strict')
const root=path.resolve(process.env.LAB_ROOT||'TykLab-iOS/TykLab/Laboratory'),cat=require(root+'/catalog.json').experiments
const pw=require('playwright-core')
;(async()=>{
 const b=await pw.webkit.launch()
 try{
  const p=await b.newPage({viewport:{width:393,height:860},isMobile:true,hasTouch:true,deviceScaleFactor:1}),errors=[]
  p.setDefaultTimeout(15000)
  p.setDefaultNavigationTimeout(60000)
  p.on('pageerror',e=>{errors.push(e.message);console.log(String(e.stack).slice(0,200),e.message)})
  p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
  await p.goto(require('url').pathToFileURL(root+'/Lab.html').href)
  await p.tap('#museumOpen');await p.waitForSelector('#museumWait',{state:'hidden'})
  const m=p.frameLocator('#museumPanel iframe')
  await m.locator('#standList .entry').first().waitFor()
  const frame=p.frames().find(f=>f.url().includes('Museum.html'))
  const shot=async n=>p.screenshot({path:'testLab-'+n+'.png'})
  for(const [id,ops] of [
   ['satellite',['sampleOrbits']],['steel-boat',['maxBoat','addWasher']],['diver',['floatHere']],['pulse',['replayWave','otherEnd']],['silence',['minSound','oneSound']],['melting',['endIce','twiceIce']]
  ]){
   const d=cat.find(x=>x.id==='tour-'+id)
   await frame.evaluate(path=>{const el=document.createElement('a');el.href=path;document.body.appendChild(el);el.click();el.remove()},d.path)
   await frame.waitForFunction(path=>location.hash.split('?')[0]==='#'+path,d.path)
   for(const op of ops){
    await m.locator('[data-op='+op+']').tap()
    await p.waitForTimeout(140)
    const result=await m.locator('#tourResult').textContent()
    console.log(op,result,await m.locator('#tg-meter').innerText())
    assert(result&&!/NaN|undefined|Infinity/.test(result))
    if(op==='sampleOrbits')assert(result.endsWith('3'))
    if(op==='floatHere')assert(result.includes('равновесие'))
    await m.locator('#labStage').evaluate(el=>el.scrollIntoView({block:'start'}))
    await shot(op)
   }
  }
  assert.deepEqual(errors,[])
  console.log('PASS extra tour')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
