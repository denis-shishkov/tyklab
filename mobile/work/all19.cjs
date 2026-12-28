const assert=require('node:assert/strict')
const pw=require('playwright-core')
const path=require('path')
const root=path.resolve('TykLab-iOS/TykLab/Laboratory')
const catalog=require(root+'/catalog.json').experiments
const esbuild=require('./TykLab-iOS/Web/node_modules/esbuild')
;(async()=>{
 const b=await pw.webkit.launch()
 try{
  const {optics}=await import('./TykLab-iOS/Web/optic-topics.js')
  const {courses}=await import('./TykLab-iOS/Web/curriculum.js')
  const page=await b.newPage({viewport:{width:360,height:670},isMobile:true,hasTouch:true,deviceScaleFactor:1})
  const fails=[]
  page.on('pageerror',err=>{console.log('Error',err.message.slice(0,200));fails.push(err.message)})
  await page.setContent(require('fs').readFileSync(root+'/Museum.html','utf8').replace('<script defer src="museum.js"></script>',''))
  const bundle=esbuild.buildSync({entryPoints:['TykLab-iOS/Web/learn.js'],bundle:true,format:'iife',globalName:'ui',write:false}).outputFiles[0].text
  await page.addScriptTag({content:bundle})
  for(const [width,height] of [[360,670],[393,803],[1180,820],[800,390]]){
   await page.setViewportSize({width,height})
   const report=await page.evaluate(({courses,catalog,checks})=>{
    const report={n:0,over:[]},host=document.querySelector('#schoolMain')
    const byId=new Map(catalog.map(x=>[x.id,x]))
    const show=id=>ui.schoolRoute({homePage:true,params:'school='+id,byId,go:()=>{}})
    function measure(label){
     for(const el of document.querySelectorAll('#schoolMain,.opCard,.opRig,.opFormula,.eduMini,.eduValues,.eduValues strong,.eduPick,.benchTools,.eduQuiz,.eduSelect,.eduHero,.eduRow,.eduRef,.eduOpen,.eduConcept,.eduFooter,.eduGroup,.eduStart,.eduNotebook,.eduRatings,.eduMath,.eduChoice,.eduLesson')){
      if(el.clientWidth&&el.scrollWidth>el.clientWidth+2)report.over.push(label+' '+el.className+' '+el.scrollWidth+'/'+el.clientWidth)
     }
    }
    for(const c of courses){
     const key=c.key
     show(key)
     document.querySelectorAll('.eduGroup').forEach(x=>x.open=true)
     measure(key)
     for(const i of c.all){
      if(!byId.has(i.exp))throw Error(i.exp)
      show(key+'-'+i.id)
      if(key==='BY8'&&checks[i.id]){
       const [title,index]=checks[i.id]
       if(host.querySelector('h1')?.textContent!==title||!host.querySelector('#opScene'))throw Error(key+i.id)
       host.querySelector('[data-action=pin]').click()
       if(!host.querySelector('.opCompare svg'))throw Error('missing optic pin')
       host.querySelector('[data-action=check'+index+']').click()
       if(!host.querySelector('#fAnswer.right'))throw Error('optic quiz '+i.id)
       measure(key+i.id);report.n++;continue
      }
      if(host.querySelector('h1')?.textContent!==i.name)throw Error(key+i.id)
      const slider=document.querySelector('#miniSlider')
      if(c.grade<9&&!slider)throw Error('Missing bench '+i.id)
      if(slider){
       document.querySelector('#benchReset').click()
       document.querySelector('#benchPin').click()
       if(!document.querySelector('#benchOld svg'))throw Error('missing pin')

       const scene=document.querySelector('#miniScene'),prev=scene.innerHTML
       slider.value=slider.max;slider.dispatchEvent(new Event('input'))
       if(prev===scene.innerHTML){slider.value=slider.min;slider.dispatchEvent(new Event('input'))}
       if(!prev||prev===scene.innerHTML||/NaN|undefined/.test(scene.innerHTML))throw Error('mini '+i.id)
      }
      if(i.lab){
       const input=document.querySelector('#eduX')
       input.value=i.lab.range[0];input.dispatchEvent(new Event('input'))
       document.querySelector('#eduAnswer').value=String(i.testValue).replace('.',',')
       document.querySelector('#eduCalc button:last-child').click()
       document.querySelector('.eduNotebook').open=true
      }else document.querySelector('[data-opt="0"]').click()
      if(!document.querySelector('#eduFeedback.right'))throw Error(key+i.id)
      if(document.querySelector('.eduNotebook'))document.querySelector('.eduNotebook').open=true;if(slider&&i.lab&&c.grade<9&&!document.querySelector('#eduRecord'))throw Error('no sample '+i.id)
      measure(key+i.id);report.n++
     }
    }
    return report
   },{checks:Object.fromEntries(Object.entries(optics).map(([k,t])=>[k,[t.title,t.check[2]]])),courses:Object.values(courses).map(c=>({...c,groups:null,all:c.all.map(i=>({...i,lab:i.lab?{range:i.lab.range}:null,testValue:i.lab?.calc(i.lab.range[0]).toFixed(2)}))})),catalog})
   console.log(width,report.n,report.over.length,report.over.slice(0,3))
   assert.equal(report.n,772)
   if(report.over.length)fails.push(report.over[0])
  }
  assert.deepEqual(fails,[])
 }finally{await b.close()}
})().catch(err=>{console.error(err.message.slice(0,300));process.exit(1)})
