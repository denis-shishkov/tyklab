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
  const input=m.locator('#search'),list=m.locator('#standList .entry')
  const compact=await frame.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)
  assert(compact)
  for(const id of [1,9,24,39,80,89,101,103,115,123,144]){
   await input.fill('№'+id)
   assert.equal(await list.count(),1)
   console.log(id,await list.locator('strong').innerText())
  }
  await m.locator('#pickTrack').selectOption('2')
  assert.equal(await list.count(),7)
  await m.locator('#labPicker').evaluate(el=>el.scrollIntoView({block:'start'}))
  await shot('track')
  await list.first().locator('a').tap()
  await m.locator('#labNeighbours a').last().tap()
  assert.match(await m.locator('#labTitle').innerText(),/Парашют/)
  const open=async n=>{
   const d=cat.find(x=>x.id==='exp'+n)
   await frame.evaluate(path=>{const el=document.createElement('a');el.href=path;document.body.appendChild(el);el.click();el.remove()},d.path)
   await frame.waitForFunction(path=>location.hash.split('?')[0]==='#'+path,d.path)
  }
  for(const n of [88,142,82]){
   await open(n)
   await m.locator('#labToggle').tap()
   await m.locator('[data-lab=auto]').tap()
   await m.locator('[data-school=play]').tap()
   const rows=m.locator('#labGrid tbody tr')
   await rows.nth(9).waitFor({state:'attached',timeout:24000})
   const times=(await rows.locator('td:first-of-type').allTextContents()).map(s=>Number(s.replace(',','.')))
   console.log('times',n,times)
   assert.equal(times.length,10)
   assert(times.every((a,i)=>Math.abs(a-i*times[9]/9)<times[9]*1e-5))
   await m.locator('[data-school=math]').tap()
   assert(await m.locator('#theory').evaluate(e=>e.open))
   await shot('math'+n)
  }
  assert.deepEqual(errors,[])
  console.log('PASS sequence and scale')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
