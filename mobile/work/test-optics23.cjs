const assert=require('node:assert/strict')
const {webkit,chromium}=require('playwright-core')
const fs=require('node:fs')
const base=require('node:url').pathToFileURL('../outputs/TykLab-23/TykLab-Optics-23.html').href
const scenarios={
 b45:['y10','wall1'],b46:['h0','h12'],b41:['time100','echo1','time100'],b47:['a40','d15'],
 b48:['a0','a45','water1'],z22:['a0','a30','a41','a42'],b49:['R50','R25','type1'],
 l7:['v50','write','sample1','v25','write','sample2','v-20','write'],b50:['v15','u20','v20','u8'],
 eye:['g-3','near1','acc4','mode2','near0','acc0','g2'],b55:['a45','b50','b45'],z23:['v50','target2','v100','v80','ap1']
}
;(async()=>{
 const {optics}=await import('./TykLab-iOS/Web/optic-topics.js')
 const b=process.env.CHROME?await chromium.launch({channel:'chrome'}):await webkit.launch()
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:375,height:812},acceptDownloads:true})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  p.setDefaultTimeout(7500)
  const tap=sel=>p.locator(sel).first().tap()
  const t=k=>tap('[data-trial="'+k+'"]'),a=k=>tap('button[data-action="'+k+'"]')
  await p.goto(base)
  await p.waitForSelector('#opHome')
  assert.equal(await p.locator('.opDeck button').count(),12)
  await t('menu');await t('start')
  await tap('.opStart')
  for(const [id,steps] of Object.entries(scenarios)){
   await p.waitForSelector('#opScene')
   const topic=optics[id]
   assert.equal(await p.locator('#opLesson h1').innerText(),topic.title)
   await a('guess0')
   for(const step of steps){
    if(step==='write'){await a(step);continue}
    const [,k,v]=step.match(/^([a-zA-Z]+)(-?\d+)$/)
    const slider=p.locator('#op-'+k)
    if(await slider.count())await slider.evaluate((el,v)=>{
     el.value=v;for(const e of ['input','change'])el.dispatchEvent(new Event(e,{bubbles:true}))
    },v)
    else await tap('[data-set="'+k+'"][data-v="'+v+'"]')
   }
   assert((await p.locator('.opTarget').innerText()).includes('выполнено'),id)
   if(id==='l7'){
    assert.match(await p.locator('#opJournal').innerText(),/−20.*−0,2.*−5/)
    await t('trouble');await t('reason:2')
   }
   if(id==='b49'){
    await tap('.opIntro [data-term=power]')
    await tap('[data-toggle]');assert((await p.locator('.opMini').innerText()).includes('+4 дптр'))
    await tap('.opDict [data-term=""]')
    await p.locator('.opDict input').fill('дптр')
    await tap('.opDict [data-term=dioptre]');await tap('[data-dismiss]')
    assert.equal(await p.locator('#op-R').inputValue(),'25')
    await a('pin')
    assert((await p.locator('.opCompare svg').count())===1)
   }
   await a('check'+((topic.check[2]+1)%topic.check[1].length))
   await a('check'+topic.check[2])
   await p.waitForSelector('#fAnswer.right')
   await t('interest:4')
   const bad=await p.evaluate(()=>[...document.querySelectorAll('#opLesson,.opRig,.opCard,.opFormula,.fTest,.opRange')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.className))
   assert.deepEqual(bad,[],id)
   console.log(id,topic.title,'OK')
   await tap('.opEnd .fNext')
  }
  await p.waitForSelector('#opHome')
  assert((await p.locator('.opProgress').innerText()).includes('12 из 12'))
  await t('menu');await t('end')
  const download=p.waitForEvent('download');await t('csv')
  const csv=fs.readFileSync(await (await download).path(),'utf8')
  assert(csv.includes('В · F = −20 см · D = −5 дптр'))
  assert(csv.includes('Оптическая сила × 1')&&csv.includes('Диоптрия × 1'))
  assert(!/NaN|undefined|<script/.test(csv))
  assert.equal(csv.split('\r\n').length,13)
  await tap('#trModal [data-trial=back]')
  assert((await p.locator('.opProgress').innerText()).includes('0 из 12'))
  assert.deepEqual(errors,[])
  console.log('Optics, 12 goals, isolated progress, offline, dictionary and CSV OK')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)})