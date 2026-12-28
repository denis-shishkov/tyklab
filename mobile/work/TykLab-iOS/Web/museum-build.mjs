import {sequence,ordinal} from './sequence.js'
function adaptCatalog(src){
 const i=src.indexOf("  const q=$('search')"),j=src.indexOf("  $('standList').innerHTML",i)
 if(i<0||j<i)throw Error('Check museum search')
 src=src.slice(0,i)+'  const matches=lookup($,entries,halls);\n'+src.slice(j)
 src=replace(src,"$('search').oninput=search;","catalogControls($,halls,search);$('search').oninput=search;")
 src=replace(src,"<small>${d.grades.join","<small>${ordinal(d)?'№'+ordinal(d)+' · ':''}${d.grades.join")
 return "import {schoolStands} from '../school.js'\nimport {ordinal,lookup,catalogControls} from '../sequence.js'\n"+replace(src,'export const stands=[','export const stands=[...schoolStands,')
}
import {signedPhysics} from './mobile-forces.mjs'
import {build} from 'esbuild'
import {readFileSync as file,writeFileSync} from 'node:fs'
import {school} from './school-model.js'
import {experiments as webExperiments,rooms,byPath} from './Museum/stands/pages.js'
const read=f=>file(f,'utf8')
function replace(src,a,b){
 if(!src.includes(a))throw Error('Museum adapter needs review at '+a)
 return src.replace(a,()=>b)
}
export async function museumBuild(out,flatIDs,fonts,licenses){
 const experiments=[...school,...webExperiments]
 if(new Set(sequence).size!==144||sequence.some(id=>!experiments.some(e=>e.id===id)))throw Error('Incomplete school programme')
 const meta=JSON.parse(read('Museum/source.json'))
 const styles=Array.from(read('Museum/build.mjs').matchAll(/file\(['"]([\w-]+\.css)['"]\)/g),m=>m[1])
 if(!styles.length||new Set(experiments.map(x=>x.path)).size!==experiments.length)throw Error('Museum catalogue or styles invalid')
 for(const d of experiments)if(!d.mobileOnly&&byPath.get(d.path)!==d)throw Error('Unroutable stand '+d.path)
 const standalone={name:'mobile-museum',setup(b){
  // Inject mobile-only experiences without modifying the synced web snapshot.
  b.onLoad({filter:/[\\/]Museum[\\/]stands[\\/]pages\.js$/},args=>({
   contents:"import {school} from '../../school-model.js'\n"+replace(read(args.path),'export const experiments=[','export const experiments=[...school,'),
   loader:'js'
  }))
  b.onLoad({filter:/[\\/]Museum[\\/]museum\.js$/},args=>({
   contents:adaptCatalog(read(args.path)),
   loader:'js'
  }))
  b.onLoad({filter:/[\\/]Museum[\\/]stands[\\/]lab-data\.js$/},args=>({
   contents:read(args.path).replace("s.carts[0].x,a.m,a.thrust,a.drag","s.carts[0].pathLength||0,a.m,a.thrust,-a.drag").replace("a.thrust,a.drag,s.carts","a.thrust,-a.drag,s.carts").replace("p.pull,forces(s).friction","p.pull,-forces(s).friction").replace('function measure(stand,s){','function measure(stand,s){if(stand.school)return stand.measure(s);'),
   loader:'js'
  }))
  b.onLoad({filter:/[\\/]Museum[\\/]stands[\\/]lab-chart\.js$/},args=>({
   contents:replace(read(args.path),'Math.abs(n)>=1e-12','Math.abs(n)>=1e-60'),loader:'js'
  }))
  b.onLoad({filter:/[\\/]Museum[\\/]stands[\\/]report\.js$/},args=>{
   let src=read(args.path)
   src=replace(src,'function take(){',"function take(){if(stand.id==='film'&&!(state.A!=null&&state.B>state.A))return tell('Сначала поставь метки А и Б по порядку.');")
   src=replace(src,"const timed=labels.includes('Время, с')","const timed=labels.some(a=>a.startsWith('Время, '))")
   src=replace(src,"const x=labels.indexOf('Время, с');","const x=labels.findIndex(l=>l.startsWith('Время, '));")
   src=replace(src,"auto.step-1e-8","auto.step*(1-1e-9)")
   src=replace(src,"+fmt(step)+' с опыта. '","+fmt(step)+' '+(stand.timeUnit||'с')+' опыта. '")
   src=replace(src,'const step=state.n===80?', "const step=stand.interval?stand.interval(state):stand.id==='robot'?1:state.n===80?")
   src=replace(src,"'Серия до 10 точек с шагом ≈ '","(stand.id==='robot'?'Серия до конца графика с шагом ':'Серия до 10 точек с шагом ≈ ')")
   src=replace(src,"const body=paper(d,labels,current.name,date);","const body=paper(d,labels,current.name,date).replace('</article>',()=>schoolExample(stand.id,d.rows)+'</article>');")
   src=replace(src,"+paperStyle+"," +paperStyle+"+JSON.stringify(read('school-math.css'))+"+")
   src="import {schoolExample} from '../../school-math.js'\n"+src
   src=replace(src,'const y={pendulum:7','const y={launcher:4,pendulum:7')
   const start=src.indexOf('function download('),end=src.indexOf('function restore(')
   if(start<0||end<=start)throw Error('Review notebook downloads')
   src=src.slice(0,start)+read('report-mobile.js')+'\n'+src.slice(end)
   src=replace(src,"if(op==='html')return download","return download")
   src=replace(src,"'</body></html>','text/html'","'</body></html>',op==='print'?'print':'text/html'")
   const print=src.indexOf("  const page=document.createElement('div');page.id='labPrint'"),query=src.indexOf(' function query()',print)
   if(print<0||query<0)throw Error('Review report printing')
   src=src.slice(0,print)+' }\n'+src.slice(query)
   src=replace(src,'host.onclick=e=>','host.onclick=async e=>')
   src=replace(src,"if(confirm('Удалить строку №'+(i+1)+'?'))","if(await confirmNotebook('Удалить строку №'+(i+1)+'?')&&b.isConnected)")
   src=replace(src,"if(confirm('Удалить замеры и текст этой работы? Скачанные файлы сохранятся.'))","if(await confirmNotebook('Удалить замеры и текст этой работы?')&&b.isConnected)")
   src=replace(src,'Для разбора с ИИ отправлю вопрос, названия величин и числа из таблицы. Текст отчёта останется здесь.','Вектор проверит таблицу на устройстве. Вопрос и записи останутся здесь.')
   src=replace(src,'Скачать отчёт','Сохранить HTML')
   src=replace(src,'Скачай HTML','Сохрани HTML')
   src=replace(src,'Отчёт скачивается в HTML','Отчёт сохраняется в HTML')
   src=src.replaceAll('в этом браузере','на устройстве').replaceAll('до закрытия страницы','до выхода').replaceAll('Скачай отчёт','Сохрани отчёт')
   src=replace(src,'<html lang="ru"><meta charset="utf-8">','<html lang="ru"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; style-src &#39;unsafe-inline&#39;">')
   return {contents:src,loader:'js'}
  })
  b.onLoad({filter:/[\\/]Museum[\\/]app\.js$/},args=>{
    let src=read(args.path)
    // Keep the entire museum in this local document, including nested scene settings.
    src=replace(src,"advance(Math.min(.2,dt)*s.rate)","advance(Math.min(.2,dt)*s.rate*(s.labSpeed||1))")
    src=replace(src,"fileMode=location.protocol==='file:'","fileMode=true")
    src=replace(src,"$('lab').dataset.stand=stand.id;","$('lab').dataset.stand=stand.id;$('lab').toggleAttribute('data-school-stand',!!stand.school);")
    // Keep notebook questions inside the local app, even when WebView reports online.
    const connect=src.indexOf('async function connect()'),after=src.indexOf('function bubble(',connect)
    const send=src.indexOf(' const remote=backend',after),reply=src.indexOf(' if(report){',send)
    if(connect<0||after<0||send<0||reply<0||!src.slice(send,reply).includes('/api/ask'))throw Error('Check offline assistant')
    src=src.slice(0,connect)+src.slice(after,send)+" if(!report)await new Promise(resolve=>setTimeout(resolve,300)); if(id!==turn)return;\n"+src.slice(reply)
    if(src.includes('fetch(')||src.includes('/api/'))throw Error('Unexpected online functionality')
    src=replace(src,"worksheet(stand,s);","if(!stand.school)worksheet(stand,s);")
    src=replace(src,"book.mount(currentPage,stand,s,participating());","book.mount(currentPage,stand,s,participating());if(stand.school)$('editorDock').querySelector('[data-school=take]').hidden=$('labBook').hidden;")

    src=replace(src,"locked:participating,","locked:()=>true,")
    src=replace(src,"if(!document.hidden){","if(!document.hidden&&!mobilePaused){")
    src=replace(src,"else try{await inst.requestFullscreen()}catch{inst.classList.add('full')}","else inst.classList.add('full')")
    src=replace(src,"const url=(fileMode?'#':'')+d.path+search;","if(!replace)navDepth++; const url='#'+d.path+search;")
    src=replace(src,"addEventListener('popstate',route);","addEventListener('popstate',()=>{navDepth=Math.max(0,navDepth-1);route()});")
    src=replace(src,"if(stand)mount();","if(stand)mount(); mobilePage(d);")
    const pos=src.indexOf('route();requestAnimationFrame(frame);')
    if(pos<0||!src.slice(pos).includes('serviceWorker'))throw Error('Review museum startup')
    return {contents:src.slice(0,pos)+read('museum-client.js'),loader:'js',resolveDir:args.path.slice(0,-7)}
  })
  b.onLoad({filter:/[\\/]Museum[\\/]stands[\\/]pilot\.js$/},args=>{
    let src=read(args.path)
    const start=src.indexOf(' const link=document.createElement('),end=src.indexOf('\n}',start)
    if(start<0||end<0||!src.slice(start,end).includes('TykLab-pilot-'))throw Error('Review CSV export')
    src=src.slice(0,start)+" parent.postMessage({lab:'csv',csv:'\\ufeff'+contents},'*')"+src.slice(end)
    src=replace(src,"в этой вкладке до её закрытия","на устройстве до завершения сеанса приложения")
    src=replace(src,"до закрытия вкладки","до закрытия приложения")
    src=replace(src,"Скачать CSV","Сохранить CSV")
    for(const n of ['data.rows.length','a.length'])src=replace(src,n+"+' ответов","reportCount("+n+")+'")
    src=replace(src,"if(confirm('Удалить все ответы в этой вкладке? Сначала сохрани CSV, если он нужен.'))","if(await confirmClear())")
    src=replace(src,"host.querySelector('#tg-clear').onclick=()=>","host.querySelector('#tg-clear').onclick=async()=>")
    return {contents:src+'\n'+read('confirm-clear.js'),loader:'js',resolveDir:args.path.slice(0,-9)}
  })
  b.onLoad({filter:/[\\/]Museum[\\/]stands[\\/]imaging\.js$/},args=>{
    let src=read(args.path)
    src=replace(src,"$('imCopy').hidden=!location.protocol.startsWith('http');","$('imCopy').hidden=false;")
    src=replace(src,'const link=location.origin+', "const link='https://tyklab.ru'+")
    src=replace(src,"const a=document.createElement('a');a.download='tyklab.png';a.href=$('imAfter').toDataURL();a.click();return","parent.postMessage({lab:'photo',png:$('imAfter').toDataURL()},'*');return")
    return {contents:src,loader:'js'}
  })
 }}
 const result=await build({entryPoints:['Museum/app.js'],plugins:[signedPhysics,standalone,flatIDs],loader:{'.wav':'binary'},bundle:true,format:'iife',target:'safari16',minify:true,write:false,legalComments:'inline'})
 let layout=read('Museum/layout.html')
 layout=replace(layout,'<a href="/saved/" id="savedTab">','<button id="schoolTab">Школа</button><a href="/saved/" id="savedTab">')
 layout=replace(layout,'<main class="wrap" id="home">','<main class="wrap" id="schoolMain" hidden></main><main class="wrap" id="home">')
 layout=replace(layout,'<div class="workspace">','<button id="eduReturn" hidden></button><div class="workspace">')
 layout=replace(layout,'<section class="settings">','<section id="vectorForecast" hidden></section><section class="settings">')
 layout=replace(layout,'<details id="worksheet"','<nav id="labNeighbours" aria-label="Соседние опыты" hidden></nav><details id="worksheet"')
 layout=replace(layout,'<header><div class="wrap head">','<header><div class="wrap head"><button id="native3d" title="В 3D-лабораторию"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5m-9 5v10"/></svg>3D</button>')
 layout=replace(layout,'<div id="mode"></div>','<div id="mode"></div><button id="onlineGuide">Открыть Вектора онлайн ↗</button>')
 layout=replace(layout,'<div class="crumbs">','<div class="crumbs"><button id="labTwin" hidden>3D</button>')
 const css=fonts.replaceAll("'Manrope Variable'","Manrope").replaceAll('"Manrope Variable"','Manrope')+
 '.land,.art{background-image:url(atlas.png)}.avatar,.figure{background-image:url(vector.png)}'+styles.map(f=>read('Museum/'+f)).join('\n')+read('museum-mobile.css')+read('school.css')+read('school-math.css')+read('learn.css')+read('five.css')+read('trial.css')+read('optics.css')
 const doc='<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="description"><meta name="robots"><link rel="canonical"><title>ТыкЛаб · Музей</title><style>'+css+'</style></head><body>'+layout+'<script defer src="museum.js"></script></body></html><!--'+licenses.replaceAll('--','—')+'-->'
 writeFileSync(out+'/Museum.html',doc)
 writeFileSync(out+'/museum.js',result.outputFiles[0].text)
 writeFileSync(out+'/atlas.png',file('Museum/atlas.png'))
 writeFileSync(out+'/vector.png',file('Museum/vector.png'))
 writeFileSync(out+'/catalog.json',JSON.stringify({commit:meta.commit,digest:meta.digest,info:[...byPath.values()].filter(d=>['pilot','about'].includes(d.id)).map(d=>d.path),rooms:rooms.map(x=>x.path),experiments:experiments.map(({id,name,path,mobileOnly})=>({id,name,path,mobileOnly}))},null,2))
 console.log('Offline museum',experiments.length,'experiments',rooms.length,'halls')
}
