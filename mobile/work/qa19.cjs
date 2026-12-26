const assert=require('node:assert/strict')
const pw=require('playwright-core')
const path=require('path')
const root=path.resolve(process.env.LAB_ROOT||'TykLab-iOS/TykLab/Laboratory')
const catalog=require(root+'/catalog.json')
;(async()=>{
 const b=await pw.webkit.launch()
 try{
  const page=await b.newPage({viewport:{width:393,height:803},isMobile:true,hasTouch:true,deviceScaleFactor:1})
  page.setDefaultTimeout(15000)
  page.setDefaultNavigationTimeout(60000)
  const fails=[],tested=new Set()
  page.on('pageerror',err=>{console.log('Error',err.stack?.slice(0,350),err.message);fails.push(err.message)})
  page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,240))})
  page.on('request',r=>{if(r.url().startsWith('http'))fails.push(r.url())})
  await page.goto(require('url').pathToFileURL(root+'/Lab.html').href)
  const shot=async n=>page.screenshot({path:'school19-'+n+'.png'})
  await page.waitForSelector('#L')
  await shot('init')
  await page.tap('#museumOpen')
  const m=page.frameLocator('#museumPanel iframe')
  await m.locator('#standList .entry').first().waitFor()
  await page.waitForSelector('#museumWait',{state:'hidden'})
  await shot('home')
  const tap=selector=>m.locator(selector).first().tap()
  await tap('#about')
  await m.locator('body[data-page="room"] #about.active').waitFor()
  await tap('#homeTab')
  await tap('#home .save[data-save=optics]')
  await page.reload()
  await page.tap('#museumOpen')
  await m.locator('#standList .entry').first().waitFor()
  await tap('#savedTab')
  await m.locator('#savedBody .entry').first().waitFor()
  await tap('#savedBody .entry a')
  await m.locator('#lab:not([hidden])').waitFor()
  await shot('laser')
  await tap('#native3d')
  await page.waitForSelector('#museumPanel',{state:'hidden'})
  await page.tap('#museumOpen')
  await tap('#homeTab')
  await m.locator('#search').fill('линз')
  assert(await m.locator('#standList .entry').count()>0)
  await m.locator('#search').fill('')
  await tap('#home .save[data-save=optics]')
  const frame=page.frames().find(f=>f.url().includes('Museum.html'))
  const check=async width=>{
   const overflow=await frame.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,document.querySelector('#labTitle').textContent])
   if(overflow[0]>width+3)console.log('overflow',width,overflow)
  }
  for(const [width,height] of [[393,803],[1180,820],[360,670],[800,390]]){
   await page.setViewportSize({width,height})
   await page.waitForTimeout(100)
   await shot('size'+width)
   for(const d of catalog.experiments){
    const l=frame.locator('a[href="'+d.path+'"]').first()
    await frame.evaluate(path=>{const el=document.createElement('a');el.href=path;document.body.appendChild(el);el.click();el.remove()},d.path)
    await frame.waitForFunction(path=>location.hash.split('?')[0]==='#'+path,d.path)
    await page.waitForTimeout(90)
    await check(width)
    assert.equal(await frame.locator('#labTitle').textContent(),d.name)
    if(width===360){
     const n=await frame.evaluate(()=>Number(document.querySelector('#labNeighbours>small')?.textContent?.match(/(\d+) из 144/)?.[1]||0))
     if(n){
      const result=await frame.evaluate(()=>{
       const el=document.querySelector('#vectorForecast'),det=el.querySelector('details')
       det.open=true
       const buttons=[...det.querySelectorAll('button')]
       let passed=0,miss=0
       for(const b of buttons){b.click();passed+=Number(b.classList.contains('vfYes'));miss+=Number(b.classList.contains('vfTry'))}
       const out=[el.hidden,passed,miss,document.documentElement.scrollWidth]
       det.open=false
       return out
      })
      assert.deepEqual(result,[false,1,2,360],JSON.stringify([n,result]));tested.add(n)
     }
    }
    if([393,1180].includes(width))await shot(width+d.id)
    if(width===393&&d.id==='camera'){
     const dl=page.waitForEvent('download')
     await tap('[data-do=photo]')
     const file=await dl
     assert.equal(file.suggestedFilename(),'tyklab.png')
     const png=require('fs').readFileSync(await file.path())
     assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a')
     console.log('Camera PNG',png.length)
    }
    if(width===393&&d.id==='hooke'){
     await tap('#labTwin');await page.waitForSelector('#museumPanel',{state:'hidden'})
     assert.equal(await page.textContent('#name'),'Закон Гука')
     await page.tap('#museumOpen')
     await frame.waitForTimeout(200)
     console.log('Twin OK')
    }
    if(width===393&&d.id==='projector'){
     await frame.locator('#imFile').setInputFiles(path.resolve(__dirname,'storePen.png'))
     await frame.waitForFunction(()=>document.getElementById('imPhoto').textContent==='Убрать слайд')
     await tap('#imPhoto')
    }
    if(width===393&&d.id==='pendulum'){
     await tap('#quick button')
     await page.waitForTimeout(550)
     assert((await frame.locator('#messages .bubble').count())>=3)
    }
   }
   if(width===360){console.log('predictions',tested.size);assert.equal(tested.size,144)}
   for(const path of catalog.rooms)await frame.evaluate(path=>{const a=document.createElement('a');a.href=path;document.body.appendChild(a);a.click();a.remove();if(document.body.dataset.page!=='room')throw Error(path)},path)
   await tap('#homeTab')
   console.log(width,catalog.experiments.length,catalog.rooms.length)
  }
  await tap('#native3d')
  await page.waitForSelector('#museumPanel',{state:'hidden'})
  await page.tap('#catalog');await page.tap('#lab2');assert.equal(await page.textContent('#name'),'Кто упадёт первым?')
  assert.deepEqual(fails,[])
 }finally{await b.close()}
})()
