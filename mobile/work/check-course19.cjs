const assert=require('node:assert/strict')
const pw=require('playwright-core')
const url=f=>require('url').pathToFileURL('../outputs/TykLab-19/'+f+'.html').href
;(async()=>{
 const b=await pw.webkit.launch()
 try{
  const {courses}=await import('./TykLab-iOS/Web/curriculum.js')
  const p=await b.newPage({viewport:{width:393,height:803},isMobile:true,hasTouch:true,deviceScaleFactor:1})
  p.setDefaultTimeout(7500)
  const errors=[]
  p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(url('Покрытие-8-11'))
  const targets=await p.locator('article a').evaluateAll(a=>a.map(x=>[x.hash,x.textContent]))
  for(const [hash,txt] of targets){
   const [key,id]=hash.split('=')[1].split('-')
   assert.equal(txt,courses[key].all.find(i=>i.id===id).name+' ↗')
  }
  assert.equal(await p.locator('article').count(),443)
  await p.selectOption('#type','Лабораторные')
  assert.equal(await p.locator('article:visible').count(),7)
  await p.selectOption('#type','')
  await p.fill('#find','Лампа против')
  await p.locator('article:visible a').filter({hasText:'Лампа против'}).first().tap()
  await p.waitForSelector('#miniSlider')
  assert.match(await p.innerText('.eduConcept'),/Лампа против/)
  await p.screenshot({path:'phone19.png'})
  for(const value of [1,3,6]){
   await p.locator('#miniSlider').evaluate((s,v)=>{s.value=v;s.dispatchEvent(new Event('input'))},value)
   await p.tap('#eduRecord')
  }
  assert.equal(await p.locator('#noteGraph circle').count(),3)
  await p.fill('textarea[data-note=q0]','Три замера')
  await p.reload()
  await p.waitForSelector('#miniSlider')
  assert.equal(await p.inputValue('textarea[data-note=q0]'),'Три замера')
  assert.equal(await p.locator('#noteGraph circle').count(),3)
  await p.setViewportSize({width:1180,height:820})
  const ids=['BY8-z9','RU8-z1','RU8-z12','RU9-z24','RU10-z38','RU11-z51','RU11-z55','BY11-z62']
  for(const id of ids){
   await p.goto(url('ТыкЛаб-Школа')+'#/?school='+id)
   const [k,v]=id.split('-'),name=courses[k].all.find(i=>i.id===v).name
   await p.locator('.eduConcept h1').filter({hasText:name}).waitFor()
   if(id.endsWith('55')||id.endsWith('24')){
    await p.locator('.eduMini img').evaluate(i=>i.decode())
    assert.equal(await p.locator('.eduMini img').evaluate(i=>i.naturalWidth),1607)
   }
   if(id.endsWith('9'))await p.locator('.eduNotebook').evaluate(d=>d.open=true)
   await p.screenshot({path:id+'.png',fullPage:true})
  }
  console.log(targets.length,'links, 443 rows, 7 models, journal and photo OK',errors.length)
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})