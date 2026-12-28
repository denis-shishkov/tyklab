// Run from mobile/work. By default serve files locally and stub both platforms.
// LIVE_SITE=1 reads the deployed pages, still without sending any hits.
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const site='https://tyklab.ru', frame='https://www.tyklab.ru/_adult-stats/'
const live=!!process.env.LIVE_SITE
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:375,height:760},hasTouch:true,isMobile:true,serviceWorkers:'block'})
  p.setDefaultTimeout(9000)
  const third=[],errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>{
   const url=new URL(r.request().url()),path=url.pathname
   if(url.href===frame)return live?r.continue():r.fulfill({path:'../../deploy/android/visit.html'})
   if(url.origin===site){
    if(live)return r.continue()
    const file={'/five/':'deploy/android/five.html','/android/':'deploy/android/android.html','/statistics.js':'statistics.js'}[path]
    return file?r.fulfill({path:'../../'+file}):r.abort()
   }
   third.push(url.hostname+url.pathname)
   return r.fulfill({body:'',contentType:'text/javascript'})
  })
  for(const path of live?['/android/','/five/','/about/','/']:['/android/','/five/']){
   third.length=0
   await p.goto(site+path+'?ignore=personal-marker#sample')
   const click=id=>p.locator('#visit'+id).tap()
   await click('Choice');await click('No')
   assert.equal(p.frames().length,1);assert.deepEqual(third,[])
   await click('Choice');await click('Yes')
   const iframe=p.frameLocator('iframe[src="'+frame+'"]')
   await iframe.locator('head script[src]').first().waitFor({state:'attached'})
   const f=p.frame({url:frame})
   await f.waitForFunction(()=>window.ym?.a?.length===2)
   const result=await f.evaluate(()=>({ga:dataLayer.map(a=>[...a]),ym:ym.a.map(a=>[...a]),ref:document.referrer}))
   assert.equal(result.ref,'')
   assert(!JSON.stringify(result).includes('personal-marker'))
   const before=result.ga.slice(0,result.ga.findIndex(a=>a[0]==='js'))
   assert.equal(before.find(a=>a[0]==='set')?.[1].send_page_view,false)
   const config=result.ga.find(a=>a[0]==='config')
   assert.equal(config[1],'G-FP6ZMP28ZS');assert.equal(config[2].send_page_view,false)
   assert.equal(result.ga.filter(a=>a[0]==='event').length,1)
   assert.equal(result.ga.at(-1)[2].page_location,site+path)
   assert.equal(result.ym[0][0],116113318)
   for(const flag of ['clickmap','trackLinks','webvisor','trackHash','ecommerce'])assert.equal(result.ym[0][2][flag],false)
   assert.equal(result.ym[1][2],site+path)
   await p.waitForTimeout(150)
   assert.deepEqual(third.sort(),['mc.yandex.ru/metrika/tag.js','www.googletagmanager.com/gtag/js'])
   await click('Choice');await click('No')
   assert.equal(p.frames().length,1)
   await p.reload();await p.waitForSelector('#visitChoice')
   assert.equal(p.frames().length,1)
   assert.equal(third.length,2)
   console.log(path,'off, decline, clean view, withdrawal, reload OK')
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
