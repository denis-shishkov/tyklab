// Loads the bundled Lab and Museum with the app's origins. Stub only the native save dialog.
const {webkit,chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('path')
;(async()=>{
 for(const ios of [true,false]){
 const b=ios?await webkit.launch():await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage({viewport:{width:393,height:803},isMobile:true,hasTouch:true})
 p.setDefaultTimeout(7500)
 p.on('pageerror',err=>console.log(err.message.slice(0,120)))
 const root=path.resolve(ios?'TykLab-iOS/TykLab/Laboratory':'TykLab-Android/app/src/main/assets')
 if(!ios)await p.route('https://appassets.androidplatform.net/**',r=>r.fulfill({path:path.join(root,path.basename(new URL(r.request().url()).pathname))}))
 await p.addInitScript(ios=>{
 window.captured=[]
 if(ios)window.webkit={messageHandlers:{notebookLab:{postMessage:value=>window.captured.push(value)}}}
 else window.LabShare={notebook:(format,body)=>window.captured.push(format+'\n'+body)}
 },ios)
 await p.goto(ios?require('node:url').pathToFileURL(root+'/Lab.html').href:'https://appassets.androidplatform.net/Lab.html')
 await p.tap('#catalog');await p.tap('#openFive')
 const m=p.frameLocator('#museumPanel iframe'),tap=s=>m.locator(s).first().tap(),t=k=>tap('[data-trial="'+k+'"]')
 await t('menu');await t('start');await tap('.fDeck button[data-edu$=a30]')
 await tap('[data-action="lamp0"]')
 await t('trouble');await t('reason:1');await t('menu');await t('end');await t('csv');await t('html')
 await p.waitForFunction(()=>window.captured.length===2)
 const [csv,html]=await p.evaluate(()=>window.captured)
 assert(csv.startsWith('csv\n\ufeff"№";'))
 assert(html.startsWith('html\n<!doctype html><html lang="ru">'))
 for(let s of [csv,html])assert(s.includes('Две лампы')&&s.includes('Как управлять')&&s.length<500000)
 console.log(ios?'iOS':'Android','report native bridge OK',csv.length,html.length)
 }finally{await b.close()}
 }
})().catch(err=>{console.error(err.message.slice(0,320));process.exitCode=1})
