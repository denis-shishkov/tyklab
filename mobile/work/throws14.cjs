const pw=require('playwright-core'),assert=require('node:assert/strict'),path=require('path')
const root=path.resolve(process.env.LAB_ROOT||'TykLab-iOS/TykLab/Laboratory')
const cat=require(root+'/catalog.json').experiments
;(async()=>{
 const b=await pw.webkit.launch()
 try{
  const p=await b.newPage({viewport:{width:393,height:803},isMobile:true,hasTouch:true})
  const errors=[]
  p.setDefaultTimeout(9000)
  p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
  p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
  await p.goto(require('url').pathToFileURL(root+'/Lab.html').href)
  const shot=async n=>p.screenshot({path:'throws14-'+n+'.png'})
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
  const row=async i=>rows.nth(i).locator('td').allTextContents()
  const run=async()=>{await school('play');await wait('[data-school=play]','Снова',12000)}
  const press=async v=>{await school(v);await school('take')}
  await open('arcs');await run();await snap('arcs');await school('take')
  await school('1');await run();await snap('drag');await school('take');await tap('#labToggle')
  const [a,air]=[await row(0),await row(1)]
  console.log('arcs',a.slice(3,7),air.slice(3,7));assert.equal(a[3],a[4]);assert.notEqual(air[3],air[4])
  await open('target');await run();await wait('#scCheck','Попадание');await snap('target')
  await set('#sc-speed',5);await run();await wait('#scCheck','Земля');await school('1');await run();await wait('#scCheck','Попадание')
  await open('spread');await school('take');await press('1');await snap('spread');await school('3')
  assert(!(await q('#sc-bias').isVisible()));await snap('guess')
  const value=Number(await q('#sc-bias').inputValue());await school(value===0?'same':value<0?'low':'high')
  await wait('#scCheck','Верно');await tap('#labToggle');assert.equal((await row(1))[0],'100')
  await open('tour-collision');await op('before');await wait('#tourResult','4 Дж')
  await op('after');await wait('#tourResult','движения · 0 Дж');await op('swap');await wait('#tourResult','движения · 2 Дж')
  await snap('carts')
  await open('pool');await school('1');await set('#sc-offset',76);await school('0');await snap('pool');await school('take')
  await run();await wait('#scCheck','Оба шара');await snap('pockets')
  await open('cradle');await point(129,392);await school('4');await school('take');await snap('cradle')
  await school('2');await school('4');await school('take');await snap('heavy');await wait('#elCompare','300 г');await q('#elCompare').evaluate(el=>el.scrollIntoView({block:'center'}));await shot('comparison')
  await tap('#labToggle')
  console.log('cradle',(await row(0)).slice(3,7),(await row(1)).slice(3,7));assert.equal((await row(1))[3],'300')
  const download=p.waitForEvent('download');await lab('html')
  const html=require('fs').readFileSync(await (await download).path(),'utf8')
  assert(html.includes('Расчёт по строке 2')&&html.includes('Сохранилось'))
  assert.deepEqual(errors,[]);console.log('PASS throws')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
