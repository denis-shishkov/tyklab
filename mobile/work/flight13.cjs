const pw=require('playwright-core'),assert=require('node:assert/strict'),path=require('path')
const root=path.resolve(process.env.LAB_ROOT||'TykLab-iOS/TykLab/Laboratory')
const cat=require(root+'/catalog.json').experiments
;(async()=>{
 const b=await pw.webkit.launch()
 try{
  const p=await b.newPage({viewport:{width:393,height:803},isMobile:true,hasTouch:true})
  const errors=[]
  p.setDefaultTimeout(4800)
  p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
  p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
  await p.goto(require('url').pathToFileURL(root+'/Lab.html').href)
  const shot=async n=>p.screenshot({path:'flight13-'+n+'.png'})
  const read=async s=>Number((await p.textContent(s)).split(' ')[0].replace(',','.').replace('−','-'))
  await p.tap('#museumOpen');const m=p.frameLocator('#museumPanel iframe'),q=s=>m.locator(s).first(),tap=s=>q(s).tap(),lab=op=>tap('[data-lab="'+op+'"]'),school=op=>tap('[data-school="'+op+'"]')
  await q('#standList .entry').waitFor()
  await p.waitForSelector('#museumWait',{state:'hidden'})
  const set=(sel,v)=>q(sel).evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}))},v)
  async function open(id){
   await tap('#homeTab');await p.waitForTimeout(300)
   const path=cat.find(x=>x.id===id).path
   console.log(id);await tap('#home .entry a[href="'+path+'"]')
   await p.waitForTimeout(500)
   if(await q('#home .entry a[href="'+path+'"]').isVisible()&&!(await q('#lab:not([hidden])').isVisible()))await q('#home .entry a[href="'+path+'"]').evaluate(el=>el.click())
   await q('#lab:not([hidden])').waitFor()
  }

  const op=name=>tap('#editorDock [data-op="'+name+'"]')
  const rows=m.locator('#labGrid tbody tr')
  const wait=async (selector,str,ms=16000)=>{
   const frame=p.frames().find(f=>f.url().includes('Museum.html'))
   await frame.waitForFunction(([selector,str])=>document.querySelector(selector)?.textContent.includes(str),[selector,str],{timeout:ms})
  }
  const snap=async n=>{await q('#labStage').evaluate(el=>el.scrollIntoView({block:'center'}));await p.waitForTimeout(300);await shot(n)}
  const point=async(x,y)=>{
   await q('#labStage').evaluate(el=>el.scrollIntoView({block:'center'}))
   await p.waitForTimeout(140)
   const r=await q('#labStage').boundingBox()
   await p.touchscreen.tap(r.x+r.width*x/640,r.y+r.height*y/420)
  }
  await open('chaos')
  await point(260.5,340);await snap('chaos')
  console.log(await q('#scCheck').textContent())
  await school('take');await tap('#labToggle')
  await school('1');await point(260.5,340);await school('take')
  const gaps=await rows.locator('td:nth-of-type(2)').allTextContents()
  console.log('gaps',gaps)
  assert(Number(gaps[0].replace(',','.'))>1&&Number(gaps[1].replace(',','.'))<.01)
  await school('play');await p.waitForTimeout(360);await school('play')
  await open('film')
  await school('take');await wait('#scCheck','Сначала поставь')
  for(const [key,fps] of [['0',12],['1',30],['2',120]]){
   await school(key)
   const max=fps/2+Math.ceil(Math.sqrt(6.8/9.81)*fps)
   await point(39+562*(fps/2)/max,365)
   await school('A');await point(610,365)
   await school('prev');await school('B')
   await wait('#scCheck','Обе метки',1400);await school('take')
  }
  await snap('film')
  await tap('#labToggle')
  console.log('film',await rows.locator('td:nth-of-type(6)').allTextContents())
  assert.equal(await rows.count(),3)
  const download=p.waitForEvent('download');await lab('html')
  const html=require('fs').readFileSync(await (await download).path(),'utf8')
  assert(html.includes('Расчёт по строке 3')&&html.includes('Δt'))
  await open('chute');await school('1');await school('take');await snap('chute')
  await tap('#labToggle')
  let r=await rows.first().locator('td').allTextContents()
  console.log('chute',r.slice(0,6))
  assert(r[2].startsWith('-')&&+String(r[0]).replace(',','.')===8.25)
  await school('play');await wait('#scCheck','близка',6000);await school('play')
  await open('tour-sand-trace');await op('start');await wait('#tourResult','4 см/с ×')
  await op('twice');await wait('#tourResult','8 см/с ×');await snap('sand')
  console.log(await q('#tourResult').textContent())
  await open('tour-coupled');await op('stopAt')
  await wait('[data-op=start]','Пуск',18500);await op('release');await wait('#tourResult','При снятии');await snap('pair')
  await op('alone')
  await open('tour-air-gap');await op('start')
  for(let i=1;i<=3;i++){
   await wait('[data-op=start]','Повторить',6000)
   if(i<3)await op('pump')
  }
  await q('#tourResult').evaluate(el=>el.scrollIntoView({block:'center'}));await shot('air')
  console.log('air',await q('#tourResult').textContent());assert.equal(await m.locator('#tourResult svg circle').count(),3)
  assert.deepEqual(errors,[]);console.log('PASS flight')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
