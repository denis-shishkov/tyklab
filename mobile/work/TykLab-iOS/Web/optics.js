import {prism,spectrum} from './optic-spectrum.js'
import {optics,route,topicId} from './optic-topics.js'
import {panels,initial,solve,fmt,signed} from './optic-model.js'
import {draw,svg} from './optic-art.js'
import {explain,captions} from './optic-explain.js'
import {terms} from './optic-dictionary.js'
import {active,record,ratings} from './trial-data.js'
import {bindTrial} from './trial-panel.js'
import {videos,watchVideo} from './five.js'
export const isOptic=id=>route.includes(id)
const num=i=>String(i+1).padStart(2,'0')
const to=id=>'BY8-'+(id==='eye'?'b51-optics':id)
const go=(id,label,cls='')=>`<button class="${cls}" data-edu="${id?to(id):'BY8-optics'}">${label}</button>`
const button=(k,label)=>`<button data-action="${k}">${label}</button>`
const icons=(k,options)=>options.map((a,i)=>button(k+i,a)).join('')
export const preview=id=>{
 const s=initial(id)
 if(id==='l7')s.v=50
 if(id==='b45')s.y=10
 if(id==='b55')s.a=s.b=45
 return svg(id,s,solve(id,s))
}
export const promo=(extra=false)=>go(null,preview('b49')+'<span><small>'+(extra?'Дополнительно · маршрут РБ':'12 опытов · Словарь')+'</small><b>Геометрическая оптика</b></span><i>›</i>','opPromo')
const savedDone=(id,progress)=>active?!!active.rows[id]?.solved:!!progress.optic23?.[id]?.passed
export function overview(progress){
 const count=route.filter(id=>savedDone(id,progress)).length
 const next=route.find(id=>!savedDone(id,progress))
 const measured=route.filter(id=>active?active.rows[id]?.goal:progress.optic23?.[id]?.goal).length
 return `<section class="fv op" id="opHome"><div class="fTop"><button data-edu="BY8">‹ Все темы · 8 класс</button><button data-term="">Словарь</button></div>
 <div class="fEyebrow">Лаборатория света　·　РБ 8</div><h1>Геометрическая оптика</h1>
 <p>Проследи путь света от лампы до глаза. Нажми на подчёркнутое слово в опыте, чтобы открыть объяснение и маленькую модель.</p>
 <div class="opProgress"><progress value="${count}" max="12"></progress><b>Решено ${count} из 12</b></div><small class="opCount">Задания на установках · ${measured} из 12　/　Решено — верный ответ на вопрос</small>
 ${next?go(next,(count?'Продолжить':'Начать')+' · '+optics[next].title+' →','opStart'):measured===12?'<h2>Маршрут пройден · 12 из 12</h2>':'<h2>Все вопросы решены</h2>'+go(route.find(id=>!(active?active.rows[id]?.goal:progress.optic23?.[id]?.goal)),'Продолжить работу на установках →','opStart')}
 ${[[0,3,'Свет и тень'],[3,6,'На границе сред'],[6,9,'Мастерская линз'],[9,12,'Глаз и приборы']].map(([a,b,label])=>'<h2>'+label+'</h2><div class="opDeck">'+route.slice(a,b).map((id,i)=>go(id,preview(id)+'<div><small>'+num(i+a)+'　'+(savedDone(id,progress)?'Решено ✓':(id==='l7'?'Лабораторная':'Опыт'))+'</small><strong>'+optics[id].title+'</strong><span>'+optics[id].q+'</span></div>')).join('')+'</div>').join('')}
 <button class="fNext" data-edu="BY8-five">К десяти опытам с Вектором →</button></section>`
}
function controls(id){
 return panels[id].map(c=>c.options?`<div class="opSwitch"><b>${c.title}</b><div class="fSet">${c.options.map((o,i)=>`<button data-set="${c.key}" data-v="${i}">${o}</button>`).join('')}</div></div>`:
 `<div class="opRange"><label for="op-${c.key}">${c.title}<output id="out-${c.key}"></output></label><div><button data-step="${c.key}" data-by="-1" aria-label="Уменьшить · ${c.title}">−</button><input id="op-${c.key}" type="range" min="${c.min}" max="${c.max}" step="${c.step}" data-slider="${c.key}"><button data-step="${c.key}" data-by="1" aria-label="Увеличить · ${c.title}">+</button></div></div>`).join('')
}
export function station(id){
 const i=route.indexOf(id),t=optics[id],next=route[i+1]
 return `<article id="opLesson" class="fv op">
 <div class="fTop">${go(null,'‹ Оптика · '+num(i)+' / 12')}<button data-term="">Словарь</button></div>
 <h1>${t.title}</h1><p class="opIntro">${t.lead}</p>
 <div class="opLayout"><section class="opRig">
 <div class="fCap"><strong>Установка</strong>${button('reset','↺ Сброс')}</div>
 <svg id="opScene" class="opArt" role="img" aria-label="${t.title}" viewBox="0 0 400 246"></svg>
 <div id="fReads"></div><div class="opTarget" aria-live="polite"></div>
 <div id="opControls">${controls(id)}</div>
 ${id==='b41'?button('play','▶ Пуск'):''}
 ${id==='l7'?button('write','Записать в журнал')+'<div id="opJournal"></div>':''}
 <p class="opObserve" role="status"></p><small class="opLegend">${captions[id]}</small>
 <div class="fBottom">${button('pin','Сравнить')+button('math','Расчёт')+button('hintOp','Подсказка')}</div>
 <div class="opCompare" hidden></div><p class="opHint" hidden></p>
 </section>
 <div class="opGuide"><section class="opCard opForecast">
 <div class="fAsk"><span class="fvFace"></span><div><small>Вектор · твой прогноз</small><h2 class="opQuestion">${t.q}</h2></div></div>
 <div class="fPredict">${icons('guess',t.guess)}</div><p id="opGuessed"></p>
 </section>
 <section class="opCard opSteps"><h2>Попробуй сам</h2><ol>${t.goals.map(([g])=>'<li>'+g+'</li>').join('')}</ol>
 <p class="opWhy">${t.why}</p><div class="opTerms">${terms(t.terms)}</div>
 <details class="opMath" ${['b49','l7'].includes(id)?'open':''}><summary>Формула и подстановка</summary><div class="opFormula"></div><p></p></details>
 ${id==='z22'?spectrum():''}
 <details class="opVideo"><summary>Видеоурок</summary>${videos(t)}</details></section></div></div>
 <section class="fTest"><div class="fEyebrow">Проверь себя</div>
 <h3>${t.check[0]}</h3><div class="fOptions">${icons('check',t.check[1])}</div><p id="fAnswer" role="status"></p>
 <div class="fRating"><h3>Как прошёл опыт?</h3><div class="fActions">${icons('rate',ratings)}</div></div>
 <div class="opEnd">${next?go(next,'Дальше · '+optics[next].title+' →','fNext'):'<h2>Это последний опыт</h2>'+go(null,'Мои результаты · весь маршрут','fNext')}
 ${go(null,'Все 12 опытов')}<button data-edu="BY8">К темам 8 класса</button>${id==='eye'?'<button data-edu="BY8-b51">Ещё опыт · проверь резкость букв</button>':''}</div></section>
 </article>`
}
const sessions=new Map()
let trialCode
let cleanup=()=>{}
export function stopOptics(){cleanup();cleanup=()=>{}}
export function mountOptic(id,progress,save,refresh){
 const root=document.querySelector('#opLesson'),$=q=>root.querySelector(q),all=q=>[...root.querySelectorAll(q)]
 const t=optics[id],key=(active?.id||'main')+id
 if(trialCode&&trialCode!==active?.id)for(const k of sessions.keys())if(k.startsWith(trialCode))sessions.delete(k)
 trialCode=active?.id
 const saved=active?{}:((progress.optic23??={})[id]??={})
 if(!sessions.has(key))sessions.set(key,{s:initial(id),flags:[],logs:saved.logs||{},rating:saved.rating})
 const st=sessions.get(key)
 let s=st.s,raf=0,drag=null
 const scene=$('#opScene'),state=()=>solve(id,s)
 const stop=()=>{cancelAnimationFrame(raf);raf=0;if(id==='b41')$('[data-action=play]').textContent='▶ Пуск'}
 const visibility=()=>{if(document.hidden)stop()}
 const message=e=>{if(e.source===parent&&['hide','pause'].includes(e.data?.lab))stop()}
 document.addEventListener('visibilitychange',visibility)
 window.addEventListener('message',message)
 cleanup=()=>{stop();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('message',message)}
 function value(k){return $('[data-action="'+k+'"]')}
 function select(k,n){
  all('[data-action^="'+k+'"]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.action===k+n)))
 }
 function render(){
  const p=state(),[pairs,observation,math,note]=explain(id,s,p)
  // Preserve the touched SVG element through redraws (WebKit and Chromium).
  const art=draw(id,s,p)
  if(drag){
   const g=scene.querySelector('g')
   g.innerHTML=art.replace(/<rect [^>]*data-move="[^"]+"[^>]*>/g,'')
  }else{
   const areas=art.match(/<rect [^>]*data-move="[^"]+"[^>]*>/g)||[]
   scene.innerHTML='<g>'+areas.reduce((html,el)=>html.replace(el,''),art)+'</g>'+areas.join('')
  }
  scene.setAttribute('aria-label',t.title+'. '+observation)
  $('#fReads').innerHTML=pairs.map(([k,v])=>'<span>'+k+'<b>'+v+'</b></span>').join('')
  for(const c of panels[id]){
   if(c.options)all('[data-set="'+c.key+'"]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.v===s[c.key])))
   else{
    $('#op-'+c.key).value=s[c.key]
    $('#out-'+c.key).textContent=fmt(s[c.key])+c.unit
   }
  }
  $('.opObserve').textContent=observation
  $('.opFormula').innerHTML=math
  $('.opMath p').textContent=note
  if(id==='l7'){
   value('write').disabled=s.v!==p.F
   value('write').textContent=st.logs[s.sample]?'Записано ✓':'Записать в журнал'
   $('#opJournal').innerHTML='<table><thead><tr><th>Линза</th><th>F, см</th><th>F, м</th><th>D, дптр</th></tr></thead><tbody>'+[0,1,2].map(n=>{
    const f=st.logs[n]
    return '<tr><td>'+'АБВ'[n]+'</td><td>'+(f?signed(f):'—')+'</td><td>'+(f?signed(f/100):'—')+'</td><td>'+(f?signed(100/f):'—')+'</td></tr>'
   }).join('')+'</tbody></table><small>'+(active?'Таблица текущей пробы':st.memoryOnly?'Только до закрытия страницы':'Записи хранятся на устройстве')+'</small>'
  }
  for(const [j,li] of all('.opSteps li').entries()){
   if(t.goals[j][1](s,p,st.logs))st.flags[j]=true
   li.classList.toggle('met',!!st.flags[j])
  }
  const i=t.goals.findIndex((_,j)=>!st.flags[j])
  const aim=i<0?'✓ Задание выполнено. Проверь себя ниже.':(i+1)+' / '+t.goals.length+'　'+t.goals[i][0]
  if($('.opTarget').textContent!==aim)$('.opTarget').textContent=aim
  if(i<0&&!st.goal){st.goal=true;record('goal');if(!active&&!saved.goal){saved.goal=true;save()}}
  if(st.old){
   $('.opCompare').hidden=false
   if($('.opCompare').innerHTML!==st.old)$('.opCompare').innerHTML=st.old
  }else $('.opCompare').hidden=true
  if(st.guess!=null){
   select('guess',st.guess)
   $('#opGuessed').textContent=i<0?(st.guess===t.correct?'Прогноз подтвердился.':'Проверь ещё раз. Верный прогноз — «'+t.guess[t.correct]+'».'):'Прогноз выбран. Теперь проверь его на установке.'
  }else{select('guess',-1);$('#opGuessed').textContent=''}
  select('rate',st.rating)
 }
 function change(k,v){
  stop()
  const c=panels[id].find(x=>x.key===k)
  s[k]=c.options?v:Math.max(c.min,Math.min(c.max,c.min+Math.round((v-c.min)/c.step)*c.step))
  if(id==='b41'&&k!=='time')s.time=0
  render()
 }
 function animate(now){
  if(!root.isConnected)return
  const n=Math.min(100,Math.floor((now-st.start)/40))
  if(n!==s.time){s.time=n;render()}
  if(n===100)stop();else raf=requestAnimationFrame(animate)
 }
 $('#opControls').oninput=e=>{const el=e.target;if(el.dataset.slider)change(el.dataset.slider,+el.value)}
 let moved=false
 scene.onpointerdown=e=>{
  const k=e.target.dataset.move
  if(!k||drag)return
  e.preventDefault();scene.setPointerCapture(e.pointerId)
  drag={k,x:e.clientX,y:e.clientY,v:s[k],scale:400/scene.getBoundingClientRect().width}
  moved=false
 }
 scene.onpointermove=e=>{
  if(!drag||!scene.hasPointerCapture(e.pointerId))return
  const {k,x,y,v,scale}=drag
  const dx=(e.clientX-x)*scale,dy=(e.clientY-y)*scale
  const delta=id==='b45'?-dy/7:id==='b55'?dx/6:id==='b46'?dx/5.45:id==='l7'?dx/3.45:id==='z23'?dx/2.35:dx/(k==='u'?-4.36:4.36)
  const old=s[k];change(k,v+delta);if(s[k]!==old)moved=true
 }
 scene.onlostpointercapture=()=>{
  if(!drag)return
  if(moved)record('changes')
  drag=null;render()
 }
 $('.opMath summary').onclick=()=>{if(!$('.opMath').open)record('math')}
 $('.opVideo').ontoggle=()=>{if($('.opVideo').open){stop();record('video')}else $('.fClipSlot').replaceChildren()}
 function answer(n){
  const ok=t.check[2]===n
  st.answer=n
  select('check',n)
  $('#fAnswer').textContent=(ok?'Верно! ':'Попробуй ещё. ')+(id==='l7'&&!ok?(n===0?'Нельзя делить единицу на число сантиметров. Сначала переведи 20 см в метры.':'Собирающая линза имеет положительную силу. Проверь знак.'):t.check[3])
  $('#fAnswer').className=ok?'right':'retry'
  if(ok&&!active){saved.passed=true;progress.done['BY8-'+topicId(id)]=true;save()}
 }
 root.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  const k=b.dataset.action||'',n=Number(k.at(-1))
  if(b.hasAttribute('data-term'))stop()
  if(b.dataset.band){
   const band=Number(b.dataset.band)
   record('changes')
   $('.opBands').innerHTML=prism(band)
   for(const el of all('[data-band]'))el.setAttribute('aria-pressed',String(el===b))
   $('.opBandHint').textContent=band===0?'Без фильтра видны все цвета.':band===3?'Синий свет проходит. Предмет останется синим.':'Синий свет задержан. Предмет, отражающий только синий свет, покажется чёрным.'
   return
  }
  if(b.dataset.step){record('changes');const c=panels[id].find(x=>x.key===b.dataset.step);change(c.key,s[c.key]+c.step*Number(b.dataset.by));return}
  if(b.dataset.set){change(b.dataset.set,+b.dataset.v);return}
  if(!k)return
  if(k.startsWith('video-')){stop();watchVideo(t,k,b,all);return}
  if(k.startsWith('guess')){st.guess=n;if(innerWidth<781)requestAnimationFrame(()=>$('.opRig').scrollIntoView({block:'start'}))}
  if(k.startsWith('check')){answer(n);return}
  if(k.startsWith('rate')){st.rating=n;if(!active){saved.rating=n;save()}}
  if(k==='reset'){
   stop();if(id==='z22')$('.opSpectrum').outerHTML=spectrum();st.s=s=initial(id);st.flags=[];st.goal=false;st.guess=st.old=st.answer=null
   $('#fAnswer').textContent='';select('check',-1);$('.opHint').hidden=true
  }
  if(k==='write'&&s.v===state().F){
   st.logs[s.sample]=s.v
   record('reading',s.sample,'АБВ'[s.sample]+' · F = '+signed(s.v)+' см · D = '+signed(100/s.v)+' дптр')
   if(!active){saved.logs=st.logs;st.memoryOnly=!save()}
  }
  if(k==='pin'){requestAnimationFrame(()=>$('.opCompare').scrollIntoView({block:'nearest'}));st.old='<small>До изменения</small>'+svg(id,s,state())+'<p>'+explain(id,s,state())[0].map(([a,v])=>a+' · '+v).join('　')+'</p>'}
  if(k==='math'){$('.opMath').open=true;requestAnimationFrame(()=>$('.opMath').scrollIntoView({block:'center'}))}
  if(k==='hintOp'){$('.opHint').hidden=!$('.opHint').hidden;$('.opHint').textContent=t.hint;if(!$('.opHint').hidden)$('.opHint').scrollIntoView({block:'nearest'})}
  if(k==='play'){
   if(raf)stop()
   else{if(s.time===100)s.time=0;st.start=performance.now()-s.time*40;b.textContent='Ⅱ Пауза';raf=requestAnimationFrame(animate)}
  }
  render()
 })
 bindTrial(root,id,refresh,stop)
 render()
 if(st.answer!=null)answer(st.answer)
}
