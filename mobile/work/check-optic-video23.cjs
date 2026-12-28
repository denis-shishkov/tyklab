// Optional network smoke test. Uses the public embed player on a local test origin.
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
process.chdir(__dirname)
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:393,height:848}})
 const url='http://localhost:4815/lessons/'
 const {optics:topics,route:order}=await import('./TykLab-iOS/Web/optic-topics.js')
 await p.route(url,r=>r.fulfill({contentType:'text/html; charset=utf-8',path:'../outputs/TykLab-23/ТыкЛаб-10.html'}))
 const calls=[]
 p.on('request',req=>{if(req.url().includes('youtube-nocookie.com/embed/'))calls.push(req.url())})
 p.setDefaultTimeout(13000)
 for(const id of order){
  await p.goto(url+'#/?school=BY8-'+(id==='eye'?'b51-optics':id),{waitUntil:'domcontentloaded'})
  await p.tap('.opVideo summary')
  const [clip,start]=topics[id].videos[0]
  assert.equal(calls.length,order.indexOf(id))
  const resp=p.waitForResponse(r=>r.url().includes('youtube-nocookie.com/embed/'+clip+'?'))
  await p.tap('.fClip button')
  const result=await resp
  assert.equal(result.status(),200)
  assert.equal(new URL(result.url()).searchParams.get('start'),String(start))
  await p.frameLocator('.fClip iframe').locator('button').first().waitFor({state:'attached'})
  console.log(id,clip,start,result.status())
  await p.tap('.opVideo summary');await p.waitForSelector('.fClip iframe',{state:'detached'})
  assert.equal(await p.locator('.fClip iframe').count(),0)
 }
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)})
