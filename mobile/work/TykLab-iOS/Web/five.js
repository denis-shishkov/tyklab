import {topics,order} from './five-topics.js'
import {fresh,models,clamp} from './five-model.js'
import {art,fmt} from './five-art.js'

const states={},statuses={}
const ratings=['Всё понятно','Трудно управлять','Неясно почему']
function response(id){
 try{return ratings[Number.parseInt(localStorage.getItem('tyklab.five.rate.'+id),10)]||''}catch{return ''}
}
const sig=(x,d=1)=>(x>0?'+':'')+fmt(x,d)
const icon=`<span class="fvFace" aria-hidden="true"></span>`
const fraction=(a,b)=>`<span class="fFrac"><span>${a}</span><span>${b}</span></span>`
const pill=(action,label)=>`<button data-action="${action}">${label}</button>`
const set=(key,values)=>`<div class="fSet">${values.map(([v,label])=>`<button data-set="${key}" data-v="${v}">${label}</button>`).join('')}</div>`
const slider=(key,label,min,max,step)=>`<label class="fSlider"><span>${label}<b data-label="${key}"></b></span><input type="range" min="${min}" max="${max}" step="${step}" data-slider="${key}"></label>`
const timer=()=>`<div class="fTime">${pill('play','▶ Пуск')}${slider('t','Время',0,240,1)}</div>`
function controls(id){
 switch(id){
 case 'a11':return '<div id="fBudget"></div>'+timer()+set('p',[[100,'100 Вт'],[150,'150 Вт'],[200,'200 Вт']])+`<div class="fActions">${pill('start','Первая капля')+pill('half','Половина')+pill('end','Без льда')}</div>`
 case 'a8':return timer()+set('side',[[0,'Греть снизу'],[1,'Греть сверху']])+`<div class="fActions">${pill('ink','Капнуть краситель')+pill('last','К 240 с')}</div>`
 case 'a29':return slider('u','Напряжение источника',0,12,.5)+set('r',[[6,'6 Ом'],[12,'12 Ом'],[24,'24 Ом']])+`<div class="fActions">${pill('switch','Разомкнуть')+pill('record','＋ Записать')}</div><div class="fTable"></div>
 <div class="fMystery">${pill('mystery','Найти неизвестное сопротивление')}
 <div id="fSolve" hidden><p>Маркировка стёрлась. Раздели показание V на показание А. Какой резистор я поставил?</p><div class="fActions">${[6,12,24].map(v=>pill('pick'+v,v+' Ом')).join('')}</div></div><small role="status" id="fResult"></small></div>`
 case 'a30':return `<div class="fActions">${pill('lamp0','Вынуть левую')+pill('lamp1','Вынуть правую')}</div>`+slider('u','У обоих источников',3,12,1)
 case 'b51':return set('error',[[3,'Миопия'],[0,'Норма'],[-2,'Дальнозоркость']])+slider('glasses','Очки',-5,5,.25)+
  set('near',[[0,'Вдаль'],[1,'1 м'],[2,'50 см'],[4,'25 см']])+slider('focus','Аккомодация',0,6,.25)
 }
}
function summary(id,s,a){
 switch(id){
 case 'a11':return ['Лёд|'+fmt(100-a.water)+' г','Вода|'+fmt(a.water)+' г','Получено|'+fmt(a.q/1000,2)+' кДж']
 case 'a8':return ['Медь|'+fmt(a.copper)+' °C','Стекло|'+fmt(a.glass)+' °C','Слои · разница|'+fmt(Math.abs(a.up-a.down))+' °C']
 case 'a29':return ['Вольтметр|'+fmt(a.v)+' В','Амперметр|'+fmt(a.i,3)+' А','Мощность|'+fmt(a.w,2)+' Вт']
 case 'a30':return ['Цепочка|'+fmt(a.s,2)+' А','Развилка|'+fmt(a.total,2)+' А','Горит ламп|'+(2*!!a.s+!!a.a+!!a.b)+' из 4']
 case 'b51':return ['До фокуса|'+fmt(a.plane,2)+' мм','До сетчатки|20 мм','Фокус|'+(!a.delta?'На сетчатке':a.delta>0?'Перед ней':'За ней')]
 }
}
function insight(id,s,a){
 switch(id){
 case 'a11':return a.temp<0?'Пока лёд нагревается. Следи за термометром до 0 °C.':a.water<100?'Сейчас '+fmt(a.water)+' г воды. Полученная энергия растёт, хотя температура не меняется.':'Вся решётка разрушилась. Теперь та же плита повышает температуру воды.'
 case 'a8':return !s.t?'Слева стержни касаются горячего блока. Датчики стоят на дальних концах. Внизу отдельный опыт с водой.':s.side?'Тёплый слой уже сверху. Вода у дна почти не прогрелась. Сравни с нагревом снизу при том же времени.':'Нагретая вода поднимается, холодная уходит вниз. Проверь разницу температур, переставив нагреватель наверх.'
 case 'a29':return !s.on?'Ключ разомкнут. На источнике есть напряжение, но на резисторе в этой цепи оба прибора показывают ноль.':s.u===0?'При нулевом напряжении ток равен нулю. Чтобы измерить сопротивление, добавь напряжение.':s.points.length?'Сиреневые точки — твои замеры. Измени сопротивление. Какие точки остались на новой прямой?':'Янтарная точка движется вместе с показаниями приборов. Запиши несколько пар U и I.'
 case 'a30':return !s.off?'Сравни мощности одинаковых ламп. В какой цепи каждая получает полное напряжение?':s.off===3?'Оба пути разорваны. Верни одну лампу и найди единственный замкнутый путь.':'В цепочке есть разрыв. В параллельной цепи вторая лампа по-прежнему подключена к обоим полюсам источника.'
 case 'b51':return a.delta===0?'Лучи встретились на сетчатке. Буквы резкие. Теперь измени расстояние до текста.':a.delta>0?'Лучи пересеклись слишком рано. Уменьши оптическую силу очков или расслабь хрусталик.':'На сетчатке лучи ещё не встретились. Пунктир показывает, где они сошлись бы. Добавь оптическую силу.'
 }
}
function maths(id,s,a){
 const row=x=>`<div class="fEq">${x}</div>`
 switch(id){
 case 'a11':return 'Чтобы нагреть 0,1 кг льда от −10 °C до 0 °C, нужно 2 100 Дж. Затем вся мощность P идёт на плавление.'+
 row('Q = λm = 334 000 Дж/кг × 0,1 кг = 33 400 Дж')+row('Δt = '+fraction('Q','P')+' = '+fraction('33 400 Дж',s.p+' Вт')+' ≈ '+fmt(a.duration,2)+' с')+
 'Это длительность ровного участка. С начала опыта получено'+row('Pt = '+s.p+' Вт × '+fmt(s.t,2)+' с ≈ '+fmt(a.q,0)+' Дж')
 case 'a8':return 'Вода в стакане получает 60 Дж каждую секунду. Среднюю температуру найдём по массе всей воды 0,2 кг и теплоёмкости 4 200 Дж/(кг · °C).'+row('Q = Pt ≈ '+fmt(60*s.t,0)+' Дж')+row('T<sub>ср</sub> = 20 °C + '+fraction('Q','cm')+' ≈ '+fmt(a.avg)+' °C')+'По '+fmt(a.avg)+' °C получилось бы после полного перемешивания. У верхнего датчика сейчас '+fmt(a.up)+' °C, у нижнего '+fmt(a.down)+' °C.'
 case 'a29':return 'В формулу подставляем напряжение именно на резисторе.'+row('I = '+fraction('U','R')+' = '+fraction(fmt(a.v)+' В',s.r+' Ом')+' ≈ '+fmt(a.i,4)+' А')+
 row('P = UI ≈ '+fmt(a.w,3)+' Вт')+(a.i?'Проверь наоборот. Раздели напряжение на ток, чтобы найти сопротивление.':'При нулевом токе вычислить R через U/I нельзя.')
 case 'a30':return 'Сопротивление каждой лампы R = 12 Ом. В цепочке'+row(s.off?'I = 0 А · разрыв':'I = '+fraction('U','2R')+' = '+fraction(s.u+' В','24 Ом')+' ≈ '+fmt(a.s,3)+' А')+
 'В каждой замкнутой параллельной ветви ток равен U/R. В разомкнутой — нулю.'+row('I = I₁ + I₂ ≈ '+fmt(a.a,3)+' + '+fmt(a.b,3)+' ≈ '+fmt(a.total,3)+' А')+
 'Мощность левой лампы в каждой схеме P = I²R. Получилось '+fmt(a.ps,2)+' Вт в цепочке и '+fmt(a.pa,2)+' Вт в параллельной ветви.'
 case 'b51':return 'Оптическая сила расслабленного глаза в модели равна '+(50+s.error)+' дптр. Добавляем силу очков и аккомодацию.'+
 row('D = '+(50+s.error)+' + ('+sig(s.glasses,2)+') + '+fmt(s.focus,2)+' = '+fmt(a.d+s.near,2)+' дптр')+
 'По формуле тонкой линзы D = 1/d + 1/b. Здесь d — расстояние до предмета, b — расстояние до изображения. Для далёкого предмета 1/d принимаем за ноль.'+
 row('b = '+fraction('1','D − 1/d')+' = '+fraction('1',fmt(a.d+s.near,2)+' − '+s.near)+' м ≈ '+fmt(a.plane,2)+' мм')
 }
}
const previews={a11:{t:150},a8:{t:200,ink:true},a29:{u:9},a30:{u:9},b51:{glasses:-3}}
export function thumb(id){
 const s=Object.assign(fresh(id),previews[id])
 return `<svg aria-hidden="true" viewBox="0 0 420 260">${art(id,s,0,'thumb'+id)}</svg>`
}
const keyFor=(c,id)=>c.country==='RU'&&id==='b51'?'RU9':c.country+'8'
export function feature(c){
 return `<button class="fvInvite" data-edu="${c.country}8-five">${icon}<span><b>Пять опытов с Вектором</b><small>Тепло, ток и зрение · 8 класс</small></span><strong>›</strong></button>`
}
export function hub(c){
 return `<div class="fv" id="fiveHome"><button class="fBack" data-edu="${c.key}">‹ Все темы · 8 класс</button>
 <div class="fEyebrow">Лаборатория Вектора</div><h1>Пять опытов</h1>
 <p>Выбери вопрос. Сделай прогноз, проверь его на установке и попробуй объяснить результат.</p>
 <div class="fDeck">${order.map((id,j)=>{
 const t=topics[id]
 return `<button data-edu="${keyFor(c,id)}-${id}" style="--accent:${t.color}"><div>${thumb(id)}</div><span class="fEyebrow">0${j+1}　${t.tag}${c.country==='RU'&&id==='b51'?' · РФ 9 класс':''}</span><strong>${t.title}</strong><span>${t.q}</span><b>${statuses[id]?.passed?'Решено ✓':'Начать →'}</b><small>${response(id)}</small></button>`
 }).join('')}</div></div>`
}
const canWeb=()=>window.parent===window&&/^https?:$/.test(location.protocol)
const playerId=(id,start)=>id+'-'+start
function videos(t){
 return t.videos.map(([id,start,author,title,prompt])=>`<div class="fClip"><div class="fEyebrow">${author}</div>
 <h3>${title}</h3><p>${prompt}</p>
 <div class="fClipSlot"></div>
 ${window.parent===window&&!canWeb()?`<a href="https://www.youtube.com/watch?v=${id}&amp;t=${start}s" rel="noopener noreferrer" target="_blank">Смотреть на YouTube ↗</a>`:pill('video-'+playerId(id,start),'▶ Смотреть'+(start?' с '+Math.floor(start/60)+':'+String(start%60).padStart(2,'0'):''))}
 </div>`).join('')+`<p class="fNote">Для видео нужен интернет. При открытии плеера YouTube получит данные о подключении. Все задания работают и без видео.</p>`
}
export const isFive=id=>Object.hasOwn(topics,id)
export function stage(c,id){
 const t=topics[id],next=order[order.indexOf(id)+1]
 return `<article class="fv" id="fiveLesson" style="--accent:${t.color}">
 <div class="fTop"><button data-edu="${c.country}8-five" class="fBack">‹ Пять опытов</button><span>${t.tag}　0${order.indexOf(id)+1} / 05</span></div>
 <div class="fGrid"><section class="fBench">
 <div class="fCap"><strong>${t.title}</strong>${pill('reset','↺ Сброс')}</div>
 <p class="fStep">${t.task}</p>
 <svg id="fArt" role="img" aria-label="${t.title}" viewBox="0 0 420 260"></svg>
 <div id="fReads"></div><div id="fControls">${controls(id)}</div>
 <div class="fBottom">${id==='a11'?pill('zoom','Частицы'):''}${pill('pin','Сравнить')+pill('math','Расчёт')}</div>
 <div id="fOld" hidden></div></section>
 <section class="fGuide">
 <div class="fTabs">${['Опыт','Разбор','Видео'].map((a,i)=>pill('tab'+i,a)).join('')}</div>
 <div class="fTab">
 <div class="fAsk">${icon}<div><small>Вектор · твой прогноз</small><h2>${t.q}</h2></div></div>
 <div class="fPredict">${t.guess.map((g,i)=>pill('guess'+i,g)).join('')}</div>
 <p id="fForecast"></p><div class="fNotes"><p class="fTask">${t.task}</p>
 <div id="fObservation"></div>
 <div id="fEvidence"></div>
 ${pill('tab1','Почему так?　→')}</div>
 </div>
 <div class="fTab" hidden>${t.steps.map(([h,p])=>`<h3>${h}</h3><p>${p}</p>`).join('')}<p class="fNote">${t.limit}</p>${pill('math','Показать расчёт')}</div>
 <div class="fTab" hidden>${videos(t)}</div>
 </section></div>
 <section class="fTest"><div class="fEyebrow">Проверь себя</div><h3>${t.check[0]}</h3><div class="fOptions">${t.check[1].map((x,i)=>pill('check'+i,x)).join('')}</div>
 <p id="fAnswer" role="status"></p>
 <div class="fRating"><h3>Как прошёл опыт?</h3>
 <div class="fActions">${ratings.map((x,j)=>pill('rate'+j,x)).join('')}</div>
 <small>Ответ виден на этом устройстве в списке пяти опытов.</small></div><button class="fNext" data-edu="${next?keyFor(c,next)+'-'+next:c.country+'8-five'}">${next?'Дальше · '+topics[next].title+' →':'К пяти опытам →'}</button></section>
 <dialog id="fCalc"><div class="fCap"><strong>Расчёт</strong>${pill('close','Закрыть ×')}</div><div class="fMath"></div></dialog>
 </article>`
}
let cleanup=()=>{}
export function stopFive(){cleanup();cleanup=()=>{}}
try{for(const id of order)if(localStorage.getItem('tyklab.five.'+id)==='ok')statuses[id]={passed:true}}catch{}
export function mountFive(id,onPass){
 const root=document.querySelector('#fiveLesson'),t=topics[id]
 const $=q=>root.querySelector(q),all=q=>[...root.querySelectorAll(q)]
 const button=name=>$('button[data-action="'+name+'"]')
 const st=statuses[id]??={}
 let s=states[id]??=fresh(id),running=false,clock=0,raf,prev=0,paused=false
 const stop=()=>{running=false;cancelAnimationFrame(raf);if(button('play'))button('play').textContent='▶ Пуск'}
 const cap=()=>id==='a11'?43000/s.p:240
 function picture(){
  $('#fArt').innerHTML=art(id,s,clock)
 }
 function update(){
  const a=models[id](s),read=summary(id,s,a)
  picture()
  $('#fReads').innerHTML=read.map(x=>{const [key,v]=x.split('|');return `<span>${key}<b>${v}</b></span>`}).join('')
  for(const el of all('[data-slider]')){
   const k=el.dataset.slider
   if(k==='t')el.max=cap()
   el.value=s[k]
   $('[data-label="'+k+'"]').textContent=k==='t'?fmt(s.t,1)+' с':k==='u'?fmt(s.u)+' В':sig(s[k],2)+' дптр'
  }
  for(const b of all('[data-set]'))b.setAttribute('aria-pressed',String(+b.dataset.v===s[b.dataset.set]))
  if(id==='a11'){
   button('zoom').textContent=s.zoom?'График':'Частицы'
   const parts=[Math.min(2100,a.q),33400*a.melt,Math.max(0,a.q-35500)]
   const legend=['Нагрев льда','Плавление','Нагрев воды']
   const colors=['#73d3fa','#f6bd66','#ff857a']
   $('#fBudget').innerHTML='<div class="fBar">'+parts.map((q,i)=>`<i style="background:${colors[i]};width:${q/430}%"></i>`).join('')+'</div><div class="fCosts">'+parts.map((q,i)=>`<span style="color:${colors[i]}">${legend[i]}<br>${fmt(q/1000,2)} кДж</span>`).join('')+'</div>'
  }
  if(id==='a8')button('ink').textContent=s.ink?'Убрать краситель':'Капнуть краситель'
  if(id==='a29'){
   $('#fSolve').hidden=!s.mystery
   button('mystery').textContent=s.mystery?'Закончить поиск':'Найти неизвестное сопротивление'
   $('[data-set="r"]').parentElement.hidden=!!s.mystery
   $('.fTable').hidden=!!s.mystery
   button('switch').textContent=s.on?'Разомкнуть':'Замкнуть'
   button('record').disabled=!!s.mystery||!a.i||s.points.some(([u,i])=>u===s.u&&a.i===i)
   $('.fTable').innerHTML=!s.points.length?'':`<table><thead><tr><th>U, В</th><th>I, А</th><th>U/I, Ом</th></tr></thead><tbody>${s.points.map(([v,i])=>`<tr><td>${fmt(v)}</td><td>${fmt(i,3)}</td><td>${fmt(v/i)}</td></tr>`).join('')}</tbody></table>`+pill('clear','Очистить замеры')
  }
  if(id==='a30')for(let m=0;m<2;m++)button('lamp'+m).textContent=(s.off&(1<<m)?'Вставить ':'Вынуть ')+(m?'правую':'левую')
  const seen=st.seen??=new Set()
  if(id==='a11'&&a.melt>0&&a.melt<1)seen.add(Math.floor(a.water/10))
  if(id==='a8'&&s.t>=60){seen.add(s.side+':'+Math.round(s.t));if(seen.has((1-s.side)+':'+Math.round(s.t)))seen.add('pair')}
  if(id==='a30'&&(s.off===1||s.off===2))seen.add('break')
  if(id==='b51'&&s.error===3&&a.delta===0&&s.glasses===-3&&(s.near===0||s.near===4))seen.add(s.near)
  const met=({a11:seen.size>=2,a8:seen.has('pair'),a29:id==='a29'&&[3,6].every(u=>s.points.some(([v,i])=>v===u&&Math.abs(v/i-12)<.001)),a30:seen.size>0,b51:seen.size>=2})[id]
  const prompts={a11:'Сравни две стадии таяния.',a8:'Сравни режимы на одной отметке после первой минуты.',a29:'Запиши 3 В и 6 В при 12 Ом.',a30:'Вынь одну лампу.',b51:'Настрой близорукий глаз вдаль и на 25 см в одних очках −3 дптр.'}
  const findings={a11:'Масса воды растёт при тех же 0 °C.',a8:'При подогреве снизу температуры слоёв ближе.',a29:'При тех же 12 Ом ток вырос с 0,25 до 0,5 А.',a30:'У второй лампы есть независимый путь.',b51:'Для 25 см понадобилось ещё 4 дптр аккомодации.'}
  $('#fObservation').textContent=insight(id,s,a)
  $('#fEvidence').textContent=met?'✓ '+findings[id]:'Задача · '+prompts[id]
  $('#fEvidence').classList.toggle('met',met)
  if(typeof st.guess==='number'){
   const correct=st.guess===t.correct
   $('#fForecast').textContent=met?(correct?'Прогноз подтвердился.':'Проверь свой прогноз ещё раз. '+t.guess[t.correct]+'.'):'Прогноз записан. Проверь его на установке.'
  }
  if(st.pin){
   $('#fOld').hidden=false
   $('#fOld').innerHTML=`<span>Было · ${st.pin.label}</span><b>${st.pin.read.join('　')}</b>`
  }else $('#fOld').hidden=true
  button('pin').textContent=st.pin?'Убрать снимок':'Сравнить'
 }
 function tick(now){
  if(!root.isConnected||paused||document.hidden)return
  const dt=prev?Math.min(.15,(now-prev)/1000):0
  if(!prev||dt>=.048){
   clock+=dt;prev=now
   if(running){
    s.t=Math.min(cap(),s.t+dt*16)
    if(s.t>=cap())stop()
    update()
   }
  }
  if(running)raf=requestAnimationFrame(tick)
 }
 function animate(){cancelAnimationFrame(raf);prev=0;if(!paused)raf=requestAnimationFrame(tick)}
 function freeze(){stop();paused=true}
 function resume(){paused=false;animate()}
 const vis=()=>document.hidden?freeze():resume()
 const msg=e=>{if(e.source!==window.parent)return
  if(e.data?.lab==='hide'||e.data?.lab==='pause')freeze()
  if(e.data?.lab==='show')resume()
 }
 const view=new IntersectionObserver(([entry])=>entry.isIntersecting?resume():freeze(),{rootMargin:'150px'})
 view.observe($('#fArt'))
 document.addEventListener('visibilitychange',vis)
 window.addEventListener('message',msg)
 const capture=e=>{if(e.key==='Escape'&&$('#fCalc').open){e.stopImmediatePropagation();$('#fCalc').close()}}
 root.addEventListener('keydown',capture,true)
 cleanup=()=>{freeze();view.disconnect();document.removeEventListener('visibilitychange',vis);window.removeEventListener('message',msg);$('#fCalc')?.close();root.remove()}
 function tab(i){
  root.dataset.tab=i
  all('.fTabs button').forEach((el,j)=>el.setAttribute('aria-pressed',i===j))
  all('.fTab').forEach((el,j)=>el.hidden=i!==j)
  all('.fClipSlot').forEach(el=>el.replaceChildren())
 }
 function action(k,b){
  const n=Number(k.at(-1)),a=models[id](s)
  if(k.startsWith('tab')){
   if(n!==0)stop()
   tab(n)
   if(!b.closest('.fTabs'))$('.fTabs').scrollIntoView({block:'center'})
   return
  }
  if(k.startsWith('video-')){
   stop()
   const v=t.videos.find(([id,time])=>'video-'+playerId(id,time)===k)
   if(!v)return
   const [clip,start]=v
   if(canWeb()){
    all('.fClipSlot').forEach(el=>el.replaceChildren())
    b.previousElementSibling.innerHTML=`<iframe title="${v[3]}" src="https://www.youtube-nocookie.com/embed/${clip}?playsinline=1&amp;start=${start}" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe><a href="https://www.youtube.com/watch?v=${clip}&amp;t=${start}s" target="_blank" rel="noopener noreferrer">Если не загружается · YouTube ↗</a>`
   }else if(window.FivePlayer)window.FivePlayer.watch(clip,start)
   else if(window.parent!==window&&window.webkit?.messageHandlers?.videoLab)window.parent.postMessage({lab:'video20',clip,start},'*')
   else b.previousElementSibling.textContent='В этой офлайн-сборке плеер отключён. Найти на YouTube можно по названию и автору.'
   return
  }
  if(k.startsWith('guess')){
   if(matchMedia('(max-width:800px)').matches)requestAnimationFrame(()=>$('.fBench').scrollIntoView({block:'start'}))
   st.guess=n
   all('.fPredict button').forEach((x,j)=>x.setAttribute('aria-pressed',j===n))
  }
  if(k.startsWith('rate')){
   try{localStorage.setItem('tyklab.five.rate.'+id,n)}catch{$('.fRating small').textContent='Не удалось сохранить ответ на устройстве.'}
   all('.fRating button').forEach((el,j)=>el.setAttribute('aria-pressed',j===n))
   return
  }
  if(k.startsWith('check')){
   const ok=n===t.check[2]
   all('.fOptions button').forEach((x,j)=>x.dataset.result=j===n?ok?'yes':'no':'')
   $('#fAnswer').textContent=(ok?'Верно! ':'Сверь с опытом. ')+t.check[3]
   if(ok){st.passed=true;try{localStorage.setItem('tyklab.five.'+id,'ok')}catch{};onPass()}
   return
  }
  if(k==='play'){
   if(running)stop()
   else{if(s.t>=cap())s.t=0;running=true;paused=false;b.textContent='Ⅱ Пауза';animate()}
  }
  if(k==='reset'){
   if($('#fResult'))$('#fResult').textContent=''
   stop();s=states[id]=fresh(id);st.pin=null;st.seen=new Set();st.guess=null
   $('#fForecast').textContent=''
   all('.fPredict button').forEach(x=>x.removeAttribute('aria-pressed'));animate()
  }
  if(k==='math'&&s.mystery){
   $('.fMath').innerHTML='Сопротивление неизвестно. Воспользуйся показаниями двух приборов.'+(a.i?'<div class="fEq">R = '+fraction('U','I')+' ≈ '+fraction(fmt(a.v)+' В',fmt(a.i,3)+' А')+'</div>':' Сначала получи ненулевой ток.')
   $('#fCalc').showModal();return
  }
  if(k==='math'){
   stop();$('.fMath').innerHTML=maths(id,s,a);$('#fCalc').showModal();$('#fCalc').scrollTop=0;return
  }
  if(k==='close'){$('#fCalc').close();return}
  if(k==='pin'){
   const label={a11:s.p+' Вт, '+fmt(s.t??0)+' с, '+(id==='a11'?fmt(a.temp)+' °C':''),a8:(s.side?'сверху':'снизу')+', '+fmt(s.t??0)+' с',a29:s.mystery?'Неизвестный резистор':s.r+' Ом',a30:s.u+' В',b51:'очки '+sig(s.glasses??0,2)+' дптр, текст '+(s.near?100/s.near+' см':'вдали')}[id]
   st.pin=st.pin?null:{label,read:summary(id,s,a).map(v=>v.replace('|',' '))}
  }
  if(k==='zoom')s.zoom=!s.zoom
  if(['start','half','end','last'].includes(k)){
   stop();s.t=({start:a.start,half:(a.start+a.end)/2,end:a.end,last:240})[k]
  }
  if(k==='ink')s.ink=!s.ink
  if(k==='switch')s.on=!s.on
  if(k==='mystery'){
   s.mystery=!s.mystery
   s.u=6;s.on=true
   if(s.mystery)s.r=[6,12,24][Math.floor(Math.random()*3)]
   $('#fResult').textContent=''
  }
  if(k.startsWith('pick')&&s.mystery){
   if(!a.i)$('#fResult').textContent='Для измерения замкни цепь и задай напряжение выше нуля.'
   else if(+k.slice(4)===s.r){
    s.mystery=false
    $('#fResult').textContent='Точно! '+fmt(a.v)+' В / '+fmt(a.i,3)+' А ≈ '+s.r+' Ом.'
   }else $('#fResult').textContent='Проверь деление. Попробуй выставить 6 В и ещё раз считай ток.'
  }
  if(k==='record'&&a.i){s.points.push([a.v,a.i]);if(s.points.length>6)s.points.shift()}
  if(k==='clear')s.points=[]
  if(k.startsWith('lamp'))s.off^=1<<n
  update()
 }
 root.oninput=e=>{
  const k=e.target.dataset.slider;if(!k)return
  if(k==='t')stop()
  s[k]=+e.target.value;update()
 }
 root.onclick=e=>{
  const b=e.target.closest('[data-action],[data-set]');if(!b)return
  if(b.dataset.set){
   const key=b.dataset.set
   if(key==='p'||key==='side')stop()
   s[key]=+b.dataset.v
   if(key==='p')s.t=Math.min(s.t,cap())
   update()
  }else action(b.dataset.action,b)
 }
 tab(0)
 const rated=response(id)
 if(rated)action('rate'+ratings.indexOf(rated))
 if(typeof st.guess==='number')action('guess'+st.guess)
 if(st.passed)$('#fAnswer').textContent='Этот вопрос уже решён ✓'
 update();animate()
}
