const assert=require('node:assert/strict')
const {webkit}=require('playwright-core')
const url=require('node:url').pathToFileURL('../outputs/TykLab-20/ТыкЛаб-5.html').href
;(async()=>{
 const b=await webkit.launch()
 try{
  const {topics,order}=await import('./TykLab-iOS/Web/five-topics.js')
  const p=await b.newPage({viewport:{width:375,height:760},isMobile:true,hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  p.setDefaultTimeout(7500)
  const tap=k=>p.locator('button[data-action="'+k+'"]').first().tap()
  const slide=(k,x)=>p.locator('[data-slider="'+k+'"]').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))},x)
  const pick=(k,x)=>p.tap('[data-set="'+k+'"][data-v="'+x+'"]')
  await p.goto(url)
  await p.waitForSelector('#fiveHome')
  assert.equal(await p.locator('.fDeck button').count(),5)
  await p.tap('.fDeck button')
  for(const id of order){
   await p.waitForSelector('#fArt')
   console.log(id,await p.locator('.fCap strong').first().textContent())
   assert(p.url().endsWith('-'+id))
   await tap('guess0')
   await tap('pin')
   await p.waitForSelector('#fOld')
   switch(id){
    case 'a11':
     await tap('play');await p.waitForTimeout(380);await tap('play')
     assert(+await p.inputValue('[data-slider=t]')>0)
     await slide('t',100);await tap('half')
     assert.match(await p.innerText('#fReads'),/50 г/)
     await tap('zoom');assert.match(await p.innerText('.fBench'),/Частицы/)
     await tap('zoom');await pick('p',200);await tap('end');break
    case 'a8':
     await tap('ink');await tap('last');await pick('side',1)
     assert.match(await p.innerText('#fReads'),/79,9|80/)
     break
    case 'a29':
     await tap('record');await slide('u',6);await tap('record')
     assert.equal(await p.locator('.fTable tbody tr').count(),2)
     await tap('switch');assert.match(await p.innerText('#fReads'),/0 А/)
     await tap('switch')
     await tap('mystery')
     assert.match(await p.innerText('.fBench'),/Маркировка/)
     const value=+(await p.locator('#fReads b').nth(1).innerText()).split(' ')[0].replace(',','.')
     await tap('pick'+Math.round(6/value))
     assert.match(await p.innerText('#fResult'),/Точно/)
     break
    case 'a30':
     await p.locator('#fArt [data-action=lamp0]').first().tap()
     assert.match(await p.innerText('#fReads'),/1 из 4/)
     break
    case 'b51':
     await slide('glasses',-3);await pick('near',4);await slide('focus',4)
     assert.match(await p.innerText('#fReads'),/На сетчатке/)
   }
   assert(await p.locator('#fEvidence.met').count())
   await tap('math');await p.waitForSelector('dialog#fCalc[open]')
   assert(!/NaN|undefined|Infinity/.test(await p.innerText('.fMath')))
   await tap('close')
   await tap('tab1');assert(await p.locator('.fTab:visible h3').count()>=3)
   await tap('tab2');assert.equal(await p.locator('.fClip a[href*="youtube.com/watch"]').count(),topics[id].videos.length)
   await tap('tab0')
   await tap('check'+topics[id].check[2]);await tap('rate0')
   assert.match(await p.innerText('#fAnswer'),/Верно/)
   await p.tap('.fNext')
  }
  await p.waitForSelector('#fiveHome')
  await p.reload();await p.waitForSelector('#fiveHome')
  assert.equal(await p.locator('.fDeck small').filter({hasText:'Всё понятно'}).count(),5)
  for(const [width,height] of [[320,600],[393,852],[844,390],[810,1080],[1180,820]]){
   await p.setViewportSize({width,height})
   for(const id of order){
    await p.goto(url+'#/?school=BY8-'+id);await p.waitForSelector('#fArt')
    const result=await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,
      [...document.querySelectorAll('.fv button, .fv .fGrid,.fv .fBench,.fv .fTest')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+3).map(e=>e.className)])
    assert.equal(result[0],result[1],width+' '+id+' '+JSON.stringify(result))
    assert.deepEqual(result[2],[])
   }
  }
  assert.deepEqual(errors,[])
  console.log('Five experiments, controls, predictions, measurements, calculations, local feedback, offline, 25 layouts OK')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)})