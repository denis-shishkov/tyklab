import {retuneRail} from './signed.js'
import {worksheet} from './Museum/stands/worksheet.js'
import {worlds} from './Museum/physics.js'
import {installSound} from './Museum/sound.js'
import {mountMuseum} from './museum-host.js'
import {experiments,sample,advance,readouts} from './mechanics.js'
import {makeStage} from './scene.js'
import {calculations,fitFormulas} from './calculation.js'
import {record,drawChart} from './plot.js'
import {dt,rad,pendulum,retune,swing,period,bobEnergy,carts,travel,impact} from './physics.js'
const $=id=>document.getElementById(id)
const sound=installSound()
const icon=k=>$('icons').content.querySelector('[data-key="'+k+'"]').outerHTML
const fixed=(x,n=2)=>(Math.abs(x)<.5*10**-n?0:x+Math.sign(x)*2e-14).toFixed(n).replace('.',',').replace('-','−')
const fmt=x=>String(x).replace('.',',').replace('-','−')
const defaults=[{L:1.25,angle:38,m:1,g:9.81},{m:1,n:1.5,u:1.5,b:-.5,e:1,startA:-2.12,startB:1.82}]
const specs=[
 [['L','Длина нити',.6,1.6,.05,' м'],['angle','Начальный угол',-65,65,1,'°'],['m','Масса груза',.25,2,.25,' кг']],
 [['m','Масса A',.5,3,.25,' кг'],['n','Масса B',.5,3,.25,' кг'],['u','Скорость A до удара',.2,2,.1,' м/с'],['b','Скорость B до удара',-2,0,.1,' м/с'],['e','Упругость удара',0,1,.05,'%']]
]
const tips=[[
 'Сравни нити длиной 1,20 м и 0,60 м. Станет ли период вдвое короче?',
 'Перенеси установку на Луну. Там слабее притяжение. Сравни время одного качания с земным.',
 'Попробуй увеличить массу. Период останется прежним, а что случится с энергией?',
 'Поставь угол 65° и дождись полного колебания. Сравни замер с формулой для малых углов.',
 'Угол 0° — равновесие. Оттяни шар в сторону и нажми «Старт», чтобы вывести его из покоя.'
],[
 'Задай одинаковые массы и упругость 100 %. После удара тележки обменяются скоростями.',
 'Поставь упругость 0 %. Тележки поедут вместе. Куда делась часть кинетической энергии?',
 'Сделай A легче B и останови B перед стартом. При упругом ударе A отскочит назад.',
 'Знак минус означает движение влево. Попробуй подобрать скорости так, чтобы общий импульс был равен нулю.'
]]
let i=0,p,s,running=false,rate=1,tip=0,acc=0,last=0,stage,expanded=false
const stash=[]
for(const item of experiments.slice(2)){defaults.push(item.init);specs.push(item.fields);tips.push(item.tips)}
const init=()=>i>1?sample(i,p):i?carts(p):pendulum(p)
const gravity=()=>[0,2,3].includes(i)
function hint(){
 $('tip').textContent=tips[i][tip]
}
function buttons(){
 const word=running?'Пауза':s.done?'Повтор':s.t?'Дальше':'Старт'
 $('play').innerHTML='<i>'+icon(running?'Pause':'Play')+'</i><span>'+word+'</span>'
 $('play').setAttribute('aria-label',word)
 $('gesture').hidden=running || (!!s.t && !s.done)
 $('gestureText').textContent=s.done?'Замер завершён · нажми «Повтор»':i>1?experiments[i].gesture:i?'Перетащи тележки по рельсам':p.angle===0?'Оттяни груз от центра':'Потяни груз, чтобы изменить угол'
}
function stop(){running=false;buttons();if(s)sound.updateScene('volume',{...s,index:i,p,playing:false,rate})}
function reset(){
 s=init();acc=0
 buttons();update()
}
function switchTo(next,clear=false){
 if(p&&!clear)stash[i]={p,s,tip}
 sound.leave()
 i=next;running=false;acc=0;tip=0
 p={...defaults[i]}
 if(!clear&&stash[i])({p,s,tip}=stash[i])
 else s=init()
 $('measure').hidden=!!i||$('plotArea').hidden
 $('current').textContent=experiments[i].name
 document.querySelector('aside').scrollTop=0
 $('index').textContent='Опыт 0'+(i+1)
 $('stage').classList.toggle('cars',i===1||i===4)
 $('name').textContent=experiments[i].name
 $('world').hidden=!gravity()
 $('params').innerHTML=specs[i].map(([key,title,min,max,step])=>
 '<label class="'+(['n','b'].includes(key)||i===2&&key==='u'?'blue':'')+'"><div class="row">'+title+'<output id="out-'+key+'"></output></div><input type="range" id="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" aria-label="'+title+'"></label>').join('')
 if(i===4){
  const row=document.createElement('div')
  row.id='thrustTools'
  row.innerHTML='<button id="against">Против хода</button><button id="neutral">0 Н</button><button id="brakeDemo">Торможение</button>'
  $('params').children[0].after(row)
  $('against').onclick=()=>change('F',-Math.sign(s.v||p.F||1)*Math.max(1,Math.abs(p.F)))
  $('neutral').onclick=()=>change('F',0)
  $('brakeDemo').onclick=()=>{
   stop();p={m:1,u:2,F:-1};reset();controls();tip=0;hint();toggle()
  }
 }
 for(const [key] of specs[i])$(key).oninput=()=>change(key,+$(key).value)
 $('data').innerHTML=[0,1,2].map(n=>'<div class="row"><span id="label'+n+'"></span><b id="num'+n+'"></b></div>').join('')
 controls();hint();buttons();update()
}
function controls(){
 for(const [key,,,,,unit] of specs[i]){
   const input=$(key),value=p[key]
   input.value=value
   input.style.setProperty('--fill',100*(value-input.min)/(input.max-input.min)+'%')
   const t=(key==='e'?Math.round(value*100):key==='L'?fixed(value):fmt(value))+unit
   $('out-'+key).textContent=t;input.setAttribute('aria-valuetext',t)
 }
 if(gravity()){
   $('gravity').textContent=fixed(p.g)+' м/с²'
   for(const button of $('planets').children)button.setAttribute('aria-pressed',+button.dataset.g===p.g)
 }
}
function change(key,value){
 if(key==='hold'){stop();return}
 if(value===p[key])return
 if(i===4&&key==='F'&&s.t&&!s.done){
   retuneRail(p,s,value);controls();buttons();update();return
 }
 if(i>1){
   p[key]=value;s=init();acc=0
   if((i===4&&!p.u&&!p.F)||(i===3&&!p.amp))running=false
   controls();buttons();update();return
 }
 const old={...p}
 if(i&&key.startsWith('start')){p.startA=s.x;p.startB=s.y}
 p[key]=value
 if(!i){
  if(key==='angle'){s=pendulum(p);acc=0;if(!p.angle)running=false}
  else retune(s,old,p)
 }else if(key.startsWith('start')||s.hit!==null){s=carts(p);acc=0}
 else {s.v=p.u;s.z=p.b}
 controls();buttons();update()
}
function set(id,t){if($(id).textContent!==t)$(id).textContent=t}
function update(){
 sound.updateScene('volume',{...s,index:i,p,playing:running,rate})
 stage?.update(i,p,s)
 record(s,i,s.t,p)
 if(!$('plotArea').hidden)drawChart($('chart'),s,i)
 set('time',fixed(s.t))
 const row=(n,k,v)=>{set('label'+n,k);set('num'+n,v)}
 if(i>1){
  const [a,b,...rest]=readouts(i,p,s,fixed)
  set('what1',a[0]);set('periodNow',a[1]);set('what2',b[0]);set('freqNow',b[1])
  for(let n=0;n<3;n++)row(n,...rest[n])
  set('formulaName',rest[3][0]);set('expr',rest[3][1])
 }else if(!i){
  const {v,ke,pe}=bobEnergy(s,p)
  row(0,'Скорость',fixed(Math.abs(v))+' м/с')
  row(1,'Кинетическая энергия',fixed(ke)+' Дж')
  row(2,'Период · замер',s.measured?fixed(s.measured,3)+' с':!p.angle?'Покой':running?'Измеряю…':'—')
  const T=period(p.L,p.g,p.angle)
  set('what1','Период T');set('what2','Частота ν')
  set('periodNow',p.angle?fixed(T,3)+' с':'Покой')
  set('freqNow',p.angle?fixed(1/T,3)+' Гц':'—')
  set('formulaName','Период при малых углах')
  set('expr','T₀ ≈ '+fixed(2*Math.PI*Math.sqrt(p.L/p.g),3)+' с')
 }else{
  const P=p.m*s.v+p.n*s.z, E=(p.m*s.v*s.v+p.n*s.z*s.z)/2
  set('what1','Скорость A');set('what2','Скорость B')
  set('periodNow',fixed(s.v)+' м/с');set('freqNow',fixed(s.z)+' м/с')
  row(0,'Скорость A',fixed(s.v)+' м/с')
  row(1,'Скорость B',fixed(s.z)+' м/с')
  row(2,'Кинетическая энергия',fixed(E)+' Дж')
  set('formulaName',s.hit===null?'Импульс до удара':'Импульс после удара')
  set('expr','p = '+fixed(P,3)+' кг·м/с')
 }
}
function toggle(){
 if(running){stop();return}
 if(s.done)reset()
 if(i===3&&!p.amp||i===4&&!p.F&&!s.v){
  modal('Пока всё в покое','<p>'+(i===3?'Оттяни груз от положения равновесия или задай смещение.':'Задай силу тяги или начальную скорость.')+'</p>');return
 }
 if(!i&&!p.angle){tip=4;hint();return}
 running=true;buttons();last=performance.now()
}
function tick(t){
 if(running){
  acc+=Math.max(0,Math.min(.2,(t-last)/1000))*rate
  while(acc>=dt){
   const before=s.hit
   i>1?advance(i,p,s):i?travel(s,p):swing(s,p)
   if(i===1&&before===null&&s.hit!==null)record(s,i,s.hit)
   record(s,i,s.t,p)
   acc-=dt
  }
  if(s.done)stop()
  update()
 }
 last=t;stage?.paint()
 requestAnimationFrame(tick)
}
function full(){
 expanded=!expanded
 $('instrument').classList.toggle('full',expanded)
 $('zoom').innerHTML=icon(expanded?'Minimize':'Maximize')
 $('zoom').setAttribute('aria-label',expanded?'Свернуть сцену':'Развернуть сцену')
}
function modal(title,body){
 stop()
 $('content').innerHTML='<h2>'+title+'</h2>'+body
 $('modal').showModal();$('modal').scrollTop=0
}
$('help').onclick=()=>modal('Как играть',`<p><strong>1. Подготовь опыт.</strong> Потяни шар за нить или сдвинь тележки. Нажми «Старт». Во время движения можно сделать паузу или замедлить время до ½× или ¼×.</p>
<p><strong>2. Осмотри установку.</strong> Проведи пальцем по фону, сведи или разведи два пальца. Кнопка с рамкой и точкой вернёт камеру. Глаз скрывает разметку.</p>
<p><strong>3. Проверь догадку.</strong> В измерениях можно переключаться между числами и графиком. Нажми на формулу, чтобы увидеть расчёт. Стрелка у Вектора даёт новое задание.</p>
<p><strong>Повтор.</strong> Круговая стрелка возвращает опыт к началу с твоими настройками. «Сбросить» вернёт исходные параметры.</p>
<p>${i>1?experiments[i].help:i?'Изменяй скорости до удара. После контакта изменение параметров начинает новый заезд. Опыт останавливается у края или через 2,5 с после удара.':'Изменяй массу, длину и планету на ходу. Изменение начального угла начинает новое колебание из покоя.'}</p>`)
let loadingMath=false
$('formula').onclick=$('math').onclick=async()=>{
 if(loadingMath)return
 stop()
 if(!window.katex){
  loadingMath=true
  try{
   await new Promise((resolve,reject)=>{
    const tag=document.createElement('script')
    tag.onload=resolve;tag.onerror=reject;tag.src='katex.min.js';document.head.append(tag)
   })
  }catch{modal('Расчёты','<p>Не удалось загрузить формулы. Открой приложение заново.</p>');return}
  finally{loadingMath=false}
 }
 const [title,content]=calculations(i,p,s,fixed)
 modal(title,content+'<details id="worksheet"></details>')
 const world=Object.keys(worlds).find(k=>worlds[k][1]===p.g)
 const param=[
  {p:[{L:p.L,M:p.m,world}],active:0,m:[{T:i?0:period(p.L,p.g,p.angle),at:()=>({angle:s.x,speed:s.w})}]},
  {n:24,p:{mass:p.n,massA:p.m},v1:s.v,v2:s.z},
  {p:{height:p.h,down:p.b,vx:p.u,massB:1,world}},
  {p:{load:p.m,stiffness:p.k,world},x:s.x},
  {p:{mass:p.m,thrust:p.F,initial:s.leg?.v??p.u},t:s.elapsed??s.t,v:s.v}
 ][i]
 worksheet({id:['pendulum','tour','free-fall','hooke','newton'][i]},param)
 fitFormulas()
 document.fonts.ready.then(fitFormulas)
}
window.addEventListener('resize',()=>requestAnimationFrame(fitFormulas))
$('modal').addEventListener('toggle',()=>requestAnimationFrame(fitFormulas),true)
$('measure').onchange=update
$('plot').onclick=()=>{
 const chart=$('plotArea').hidden
 $('measure').hidden=!!i||!chart
 $('plotArea').hidden=!chart;$('data').hidden=chart
 $('plot').textContent=chart?'Показания':'График'
 $('plot').setAttribute('aria-pressed',chart)
 update()
}
new ResizeObserver(()=>{if(s&&!$('plotArea').hidden)drawChart($('chart'),s,i)}).observe($('chart'))
$('close').onclick=()=>$('modal').close()
$('modal').onclick=e=>{if(e.target===$('modal'))$('modal').close()}
window.startFive=()=>museum('five')
const museum=mountMuseum({stop,choose:j=>{if(i!==j)switchTo(j);$('dock').firstElementChild.click()}})
$('catalog').onclick=()=>{
 modal('3D · Механика',experiments.map(({name,question,icon:k},j)=>
 '<button id="lab'+j+'" class="option '+(i===j?'active':'')+'"><span>'+icon(k)+'</span><div>'+name+'<small>'+question+'</small></div>'+icon(i===j?'Check':'ChevronRight')+'</button>').join(''))
 $('content').insertAdjacentHTML('beforeend','<button id="openMore" class="option"><span>'+icon('Orbit')+'</span><div>Музей ТыкЛаб<small>Оптика, механика и другие залы</small></div>'+icon('ChevronRight')+'</button>')
 $('openMore').onclick=()=>museum()
 $('content').insertAdjacentHTML('beforeend','<button id="openSchool" class="option"><span>'+icon('BookOpen')+'</span><div>Школа · 7–11 классы<small>Физика по темам · Беларусь и Россия</small></div></button>')
 $('openSchool').onclick=()=>museum('school')
 $('openSchool').insertAdjacentHTML('beforebegin','<button id="openFive" class="option"><span>'+icon('BookOpen')+'</span><div>Десять опытов с Вектором<small>8 класс · тепло, заряды, ток, магниты и зрение</small></div></button>')
 $('openFive').onclick=()=>museum('five')

 experiments.forEach((_,j)=>$('lab'+j).onclick=()=>{$('modal').close();if(i!==j){switchTo(j);$('dock').firstElementChild.click()}})
}
$('defaults').onclick=()=>{switchTo(i,true);stage?.home()}
$('reset').onclick=()=>{running=false;reset()}
$('play').onclick=toggle
$('view').onclick=()=>stage?.home()
$('zoom').onclick=full
$('eye').onclick=()=>{
 const on=stage?.toggle();$('eye').setAttribute('aria-pressed',!!on)
 $('eye').innerHTML=icon(on?'Eye':'EyeOff')
}
$('next').onclick=()=>{tip=(tip+1)%tips[i].length;hint()}
for(const el of $('rates').children)el.onclick=()=>{
 rate=+el.dataset.rate
 for(const btn of $('rates').children)btn.setAttribute('aria-pressed',btn===el)
}
for(const btn of $('planets').children)btn.onclick=()=>change('g',+btn.dataset.g)
document.addEventListener('keydown',e=>{
 if($('modal').open)return
 if(e.key==='Escape'&&expanded)full()
 if(e.code==='Space'&&e.target===document.body){e.preventDefault();toggle()}
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
window.addEventListener('labpause',stop)
for(const tab of $('dock').children)tab.onclick=()=>{
 document.body.dataset.page=tab.dataset.page
 for(const b of $('dock').children)b.setAttribute('aria-pressed',String(tab===b))
 document.querySelector('aside').scrollTop=0
}
$('share').onclick=()=>{
 stop()
 const lines=['ТыкЛаб · '+$('name').textContent,'Время опыта '+fixed(s.t)+' с']
 for(const [key,title] of specs[i])lines.push(title+' — '+$('out-'+key).textContent)
 if(gravity())lines.push('Гравитация — '+$('gravity').textContent)
 if(i!==1)lines.push($('what1').textContent+' — '+$('periodNow').textContent,$('what2').textContent+' — '+$('freqNow').textContent)
 for(let k=0;k<3;k++)lines.push($('label'+k).textContent+' — '+$('num'+k).textContent)
 lines.push($('formulaName').textContent+' · '+$('expr').textContent)
 const text=lines.join('\n')
 const bridge=window.webkit?.messageHandlers?.shareLab
 if(bridge)bridge.postMessage(text)
 else if(navigator.share)navigator.share({text}).catch(()=>{})
 else modal('Результаты опыта','<article style="user-select:text;-webkit-user-select:text">'+lines.join('<br>')+'</article>')
}
let gesture
$('space').addEventListener('pointerdown',e=>{
 if(e.isPrimary)gesture={id:e.pointerId,cue:sound.feedback.drag(e.offsetX/$('space').clientWidth,e.offsetY/$('space').clientHeight)}
})
$('space').addEventListener('pointermove',e=>{if(gesture?.id===e.pointerId)gesture.cue(e.offsetX/$('space').clientWidth,e.offsetY/$('space').clientHeight)})
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('space').addEventListener(event,()=>{gesture=null})
new MutationObserver(()=>{if($('museumPanel').hidden)sound.restore();else sound.leave()}).observe($('museumPanel'),{attributes:true,attributeFilter:['hidden']})
try{stage=makeStage($('space'),$('marks'),change)}catch(err){console.error(err);$('error').hidden=false}
switchTo(0,true)
document.fonts.ready.then(()=>stage?.refresh())
requestAnimationFrame(tick)

