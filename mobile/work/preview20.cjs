const {webkit}=require('playwright-core')
;(async()=>{
 const b=await webkit.launch()
 try{
  const path='../outputs/TykLab-20/'
  const url=require('url').pathToFileURL(path+'ТыкЛаб-5.html').href
  const p=await b.newPage({viewport:{width:1080,height:950},hasTouch:true,isMobile:true})
  const shot=id=>p.screenshot({path:path+id+'.png'})
  const hit=name=>p.locator('button[data-action="'+name+'"]').first().click()
  const slide=(k,x)=>p.locator('[data-slider="'+k+'"]').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))},x)
  await p.goto(url);await p.waitForSelector('#fiveHome')
  await shot('five')
  for(const id of ['a11','a8','a29','a30','b51']){
   await p.goto(url+'#/?school=BY8-'+id);await p.waitForSelector('#fArt')
   switch(id){
    case 'a11':await hit('half');break
    case 'a8':await hit('ink');await slide('t',172);break
    case 'a29':await hit('record');await slide('u',6);await hit('record');break
    case 'a30':await hit('lamp0');break
    case 'b51':await slide('glasses',-3);await p.click('[data-set=near][data-v="4"]');await slide('focus',4)
   }
   await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(330);await shot(id)
  }
 }finally{await b.close()}
})()