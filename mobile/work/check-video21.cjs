// Optional network smoke test. Uses the public embed player on a local test origin.
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
process.chdir(__dirname)
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:393,height:848}})
 const url='http://localhost:4815/lessons/'
 const {topics,order}=await import('./TykLab-iOS/Web/five-topics.js')
 await p.route(url,r=>r.fulfill({contentType:'text/html; charset=utf-8',path:'../outputs/TykLab-21/ТыкЛаб-10.html'}))
 const calls=[]
 p.on('request',req=>{if(req.url().includes('youtube-nocookie.com/embed/'))calls.push(req.url())})
 p.setDefaultTimeout(13000)
 for(const id of order.slice(5)){
  await p.goto(url+'#/?school=RU8-'+id,{waitUntil:'domcontentloaded'})
  await p.tap('button[data-action=tab2]')
  const [clip,start]=topics[id].videos[0]
  assert(!calls.some(s=>s.includes(clip)))
  const resp=p.waitForResponse(r=>r.url().includes('youtube-nocookie.com/embed/'+clip+'?'))
  await p.tap('.fClip button')
  const result=await resp
  assert.equal(result.status(),200)
  assert.equal(new URL(result.url()).searchParams.get('start'),String(start))
  await p.frameLocator('.fClip iframe').locator('button').first().waitFor({state:'attached'})
  console.log(id,clip,start,result.status())
  await p.tap('button[data-action=tab0]')
  assert.equal(await p.locator('.fClip iframe').count(),0)
 }
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)})
