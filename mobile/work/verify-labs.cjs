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
  const items=cat.filter(x=>/^exp\d+$/.test(x.id)&&Number(x.id.slice(3))>=+(process.argv[2]||27)&&Number(x.id.slice(3))<=+(process.argv[3]||144))
  for(const d of items){
   const n=+d.id.slice(3)
   console.log(n,d.name)
   await frame.evaluate(path=>{const el=document.createElement('a');el.href=path;document.body.appendChild(el);el.click();el.remove()},d.path)
   await frame.waitForFunction(path=>location.hash.split('?')[0]==='#'+path,d.path)
   await p.waitForTimeout(140)
   const check=await frame.evaluate(()=>[document.getElementById('labTitle').textContent,document.documentElement.scrollWidth,innerWidth])
   assert.equal(check[0],d.name);if(check[1]>check[2]+2)errors.push('overflow '+n)
   await shot(n)
   const trace=await frame.evaluate(()=>{
    const $=s=>document.querySelector(s),button=k=>$('[data-school="'+k+'"]')
    button('pin').click()
    for(const input of document.querySelectorAll('#controls input[id^=sc-]')){
     input.value=input.value===input.max?input.min:input.max;input.dispatchEvent(new Event('input',{bubbles:true}))
    }
    for(const c of document.querySelectorAll('#controls .expChoices'))c.querySelector('button:last-child').click()
    for(const b of document.querySelectorAll('#editorDock [data-school]'))if(/^\d+$/.test(b.dataset.school))b.click()
    button('play')?.click()
    return [$('#expPin').innerText,$('#equations').innerHTML]
   })
   assert(!/NaN|undefined|Infinity|@[a-zA-Z]/.test(trace.join(' ')),n+' '+trace)
   await p.waitForTimeout(140)
   const text=await frame.evaluate(()=>{
    const $=s=>document.querySelector(s),button=k=>$('[data-school="'+k+'"]')
    if(button('play')?.innerText==='Пауза')button('play').click()
    button('take').click()
    return $('#scCheck').textContent
   })
   if(!text.includes('Замер №'))errors.push([n,text])
   if(errors.length){await shot('failure');throw Error(JSON.stringify(errors))}
  }
  console.log('PASS',items.length,root)
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
