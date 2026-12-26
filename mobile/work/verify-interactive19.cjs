const assert=require('node:assert/strict')
const pw=require('playwright-core')
;(async()=>{
 const b=await pw.webkit.launch()
 try{
  const p=await b.newPage({viewport:{width:1140,height:840},isMobile:true,hasTouch:true,deviceScaleFactor:1})
  p.setDefaultTimeout(4500)
  const errors=[]
  p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,100))})
  await p.goto(require('url').pathToFileURL('../outputs/TykLab-19/Опыты-7-8.html').href)
  await p.waitForSelector('#miniSlider')
  await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:'catalog19.png'})
  await p.tap('#random')
  await p.fill('#query','стекло')
  await p.setViewportSize({width:360,height:720})
  let count=0
  for(const key of ['BY7','RU7','BY8','RU8']){
   await p.selectOption('#branch',key)
   count+=await p.evaluate(()=>{
    let n=0
    for(const opt of document.querySelectorAll('#selectTopic option')){
     const s=document.getElementById('selectTopic')
     s.value=opt.value;s.dispatchEvent(new Event('change'))
     const svg=document.getElementById('miniScene'),a=document.getElementById('miniSlider')
     if(!svg.children.length||!a||document.querySelector('h1').textContent!==opt.textContent)throw Error(s.value)
     document.getElementById('benchPin').click()
     if(document.documentElement.scrollWidth>window.innerWidth+2)throw Error('Overflow '+s.value)
     n++
    }
    return n
   })
  }
  assert.equal(count,282)
  assert.deepEqual(errors,[])
  console.log('Standalone • '+count+' lessons • offline OK')
 }finally{await b.close()}
})().catch(err=>{console.error(err.message.slice(0,260));process.exit(1)})