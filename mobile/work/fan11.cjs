const pw=require('playwright-core'),assert=require('node:assert/strict'),path=require('path')
const root=path.resolve(process.env.LAB_ROOT||'TykLab-iOS/TykLab/Laboratory')
;(async()=>{
 const b=await pw.webkit.launch()
 try{
  const p=await b.newPage({viewport:{width:393,height:803},isMobile:true,hasTouch:true})
  const errors=[]
  p.setDefaultTimeout(6000)
  p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
  p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
  await p.goto(require('url').pathToFileURL(root+'/Lab.html').href)
  const shot=async n=>{await p.waitForTimeout(140);await p.screenshot({path:'fan11-'+n+'.png'})}
  const set=(sel,v)=>p.locator(sel).evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}))},v)
  await p.tap('#catalog');await p.tap('#lab4');await shot('start')
  await p.setViewportSize({width:360,height:606});await shot('mini')
  await set('#F',-4);await shot('left')
  await p.setViewportSize({width:1180,height:820});await shot('pad')
  await p.tap('#brakeDemo');await p.waitForTimeout(1650);await p.tap('#play');await shot('brake')
  const t=await p.textContent('#time')
  await p.tap('#neutral');await shot('zero')
  await set('#F',3.5);await shot('right')
  assert.equal(await p.textContent('#time'),t)
  await p.setViewportSize({width:393,height:803});await shot('phone')
  await p.setViewportSize({width:803,height:390});await shot('land')
  await p.tap('#catalog');await p.tap('#lab1');await shot('pair')
  assert.deepEqual(errors,[]);console.log('PASS fan')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
