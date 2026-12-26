import {throwPages,initialThrow,fields,model,rewind,seek,measurement,randomize,series,clamp} from './throws-model.js'
import {paintSchool} from './school-art.js'
import {equations} from './school-math.js'
import {nice as f} from './motion-art.js'
const btn=(k,v)=>'<button data-school="'+k+'">'+v+'</button>'
function make({id,name,desc,text}){
 const arcs=id==='arcs',target=id==='target',spread=id==='spread',pool=id==='pool',cradle=id==='cradle'
 const options=arcs?['30° и 60°','Воздух']:target?['В центр','Без тяжести']:spread?['5','100','Новая серия','Загадка']:pool?['Удар','Сверху','Под углом']:['1 шар','2 шара','Тяжёлый центр','¼×','Кадр 0,66 с']
 const note=arcs?'Мячи стартуют и падают на одной высоте. Без воздуха сумма углов 90° даёт одинаковую дальность. С воздухом ускорение сопротивления равно −0,35v по каждой оси.':
 target?'Мяч и мишень отпускают одновременно. Между ними по горизонтали 10 м. Удар засчитывается при отклонении от центра меньше 32 см в плоскости мишени. Голубой пунктир показывает тот же бросок без гравитации.':
 spread?'Скорость без смещения 16 м/с, угол 35°. Отклонения независимы и равномерны. Пять бросков входят в сотню. Столбец объединяет попадания в полосу шириной 1 м. Пунктир — дальность без разброса и смещения, оранжевая линия — среднее.':
 pool?'Одинаковые гладкие шары по 160 г. Смещение измеряется в диаметрах, положительное — к ближнему краю стола. Линии показывают пути центров. Наблюдаем до первой встречи с бортом или попадания обоих шаров в лузы. Внизу импульсы сразу после удара.':
 'Длина подвеса 40 см. Шары по 100 г разделены зазорами по 2 мм. Коэффициент восстановления 0,99. Учитываем потери при ударах. Нити невесомы, трения в подвесе нет.'
 const create=()=>initialThrow(id)
 function guide(s){
  if(arcs)return 'При 30° и 60° равны синусы удвоенных углов. Какой мяч дольше остаётся в воздухе? Проверь, где он приземлится при сопротивлении.'
  if(target)return 'Нажми «В центр». Сравни траекторию и пунктир. За одинаковое время мяч и мишень опускаются от своих положений без тяжести на одну величину. Успеет ли медленный мяч?'
  if(spread)return 'Сравни среднее с зелёной отметкой. Смещение скорости сдвигает группу, разброс расширяет её. Нажми «100», чтобы увидеть картину яснее.'
  if(pool)return 'Посмотри сверху. В момент касания второй шар движется по линии центров, первый сохраняет касательную часть скорости. Начни со смещения около 75 %.'
  return 'Перемотай до 0,66 с. Сравни углы четвёртого и пятого шаров. Утрой массу среднего и снова коснись той же точки шкалы.'
 }
 function status(s){
  const m=model(s)
  if(arcs)return Math.abs(m.A.range-m.B.range)<.001?'Дальности совпали':'Разница · '+f(Math.abs(m.A.range-m.B.range))+' м'
  if(target)return s.finished?(m.hit?'Попадание':m.early?'Земля раньше встречи':'Мимо центра'):s.p.zero?'Без тяжести':'Оба ускоряются вниз'
  if(spread)return s.answer||(s.hidden?'Угадай скорость по серии':'Сдвиг среднего · '+f(m.mean-m.reference)+' м')
  if(pool)return m.sunk===2?'Оба шара в лузах!':s.finished?'Шар у борта':m.after?'Удар · '+f(m.contact,3)+' с':'Смести белый шар'
  return 'Ударов · '+m.hits+'   Потери · '+f(100*(1-m.energy/m.initial),1)+' %'
 }
 function bind(s,{$,refresh}){
  const host=$('labStage'),dock=$('editorDock')
  $('settingsTitle').textContent=arcs?'Начальные условия':target?'Наведение':spread?'Настройки бросков':pool?'Линия удара':'Подвес'
  $('editorHead').innerHTML='<h2>'+desc+'</h2><p>'+text+'</p>'
  dock.innerHTML='<div class="scRow">'+(spread?'':btn('play','Пуск')+btn('rewind','К началу'))+(cradle?'</div><div class="scRow">':'')+options.map((v,i)=>btn(i,v)).join('')+'</div>'+
   (spread?'<div id="throwGuess" class="scRow">'+btn('low','14,5 м/с')+btn('same','16 м/с')+btn('high','17,5 м/с')+'</div>':'')+
   '<div class="scFoot"><span id="scCheck" role="status"></span>'+btn('take','＋ Замер')+'</div>'
  $('controls').innerHTML=fields[id].map(([key,title,min,max,step])=>'<label><span>'+title+' <output id="mo-'+key+'"></output></span><input id="sc-'+key+'" aria-label="'+title+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')+'<div id="elCompare"></div><p>'+note+'</p>'
  function set(k,v){
   if(s.p[k]===v)return
   if(cradle&&k!=='middle')s.runs={}
   s.p[k]=v;s.answer='';rewind(s)
  }
  dock.onclick=e=>{
   const k=e.target.closest('button')?.dataset.school,p=s.p
   if(!k)return
   if(k==='take'){document.querySelector('#labBook:not([hidden]) [data-lab=take]')?.click();$('scCheck').textContent=$('labFlash').textContent;return}
   if(k==='play'){
    if(s.finished)rewind(s)
    s.playing=!s.playing
   }else if(k==='rewind')rewind(s)
   else if(arcs){
    if(k==='0'){p.a=30;p.b=60;rewind(s)}else set('drag',p.drag?0:.35)
   }else if(target){
    if(k==='0'){p.delta=0;rewind(s)}else set('zero',!p.zero)
   }else if(spread){
    if(k==='0'||k==='1')set('n',+k?100:5)
    else if(k==='2'){s.answer='';randomize(s)}
    else if(k==='3'){
     s.hidden=!s.hidden;s.answer=''
     if(s.hidden){p.bias=[-1.5,0,1.5][Math.floor(Math.random()*3)];p.noise=1;p.jitter=0;randomize(s)}
    }else{
     s.answer=({low:-1.5,same:0,high:1.5})[k]===p.bias?'Верно! '+f(16+p.bias)+' м/с':'Сравни со штриховой линией'
     if(s.answer.startsWith('Верно'))s.hidden=false
    }
   }else if(pool){
    if(k==='0'){seek(s,model(s).contact);s.playing=false}
    else{s.az=0;s.tilt=k==='1'?Math.PI/2:1.04}
   }else{
    if(k==='4'){
     seek(s,79/120);s.playing=false
     const m=model(s)
     s.runs??={};s.runs[p.middle]=[m.q[3]*180/Math.PI,m.q[4]*180/Math.PI,m.energy/m.initial*100]
    }
    else if(k==='3'){s.slow=!s.slow;s.rate=s.slow?.25:1}
    else if(k==='2')set('middle',p.middle===100?300:100)
    else set('count',+k+1)
   }
   refresh()
  }
  $('controls').oninput=e=>{
   const k=e.target.id.slice(3)
   if(k in s.p){set(k,+e.target.value);refresh()}
  }
  if(spread)return
  let drag=null
  const touch=e=>{
   if(drag?.id!==e.pointerId)return
   const r=host.getBoundingClientRect(),x=(e.clientX-r.left)*640/r.width,y=(e.clientY-r.top)*420/r.height
   if(arcs)set('a',clamp(Math.round(Math.atan2((306-y)/8.15,(x-50)/9)*180/Math.PI),10,80))
   else if(target){
    const base=Math.atan2(s.p.height,10)*180/Math.PI
    set('delta',clamp(Math.round(2*(Math.atan2(318-y,x-120)*180/Math.PI-base))/2,-15,15))
   }else if(drag.mode==='scrub'){s.playing=false;seek(s,4*(x-35)/570)}
   else if(drag.mode==='offset')set('offset',clamp(Math.round(drag.offset+(y-drag.y)*1.5),-95,95))
   else if(drag.mode==='bob')set('angle',clamp(Math.round(drag.angle+(drag.x-x)/4),10,32))
   else{
    s.az=clamp(drag.a+(x-drag.x)*.006,pool?-.09:-1.25,pool?.09:1.25)
    s.tilt=clamp(drag.b+(y-drag.y)*.006,pool?.5:-.08,pool?Math.PI/2:.38)
   }
   refresh()
  }
  host.style.touchAction='none'
  host.onpointerdown=e=>{
   if(drag)return
   const r=host.getBoundingClientRect(),x=(e.clientX-r.left)*640/r.width,y=(e.clientY-r.top)*420/r.height
   const mode=cradle&&y>335?'scrub':pool&&x<215?'offset':cradle&&x<280&&y>122?'bob':'view'
   drag={id:e.pointerId,x,y,a:s.az,b:s.tilt,offset:s.p.offset,angle:s.p.angle,mode}
   host.setPointerCapture(e.pointerId);touch(e)
  }
  host.onpointermove=touch
  host.onpointerup=host.onpointercancel=host.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null}
 }
 function math(s,$){$('equations').innerHTML='<p>'+note+'</p>'+equations(id,measurement(s).values)}
 function sync(s,$){
  const p=s.p,button=k=>$('editorDock').querySelector('[data-school="'+k+'"]')
  if(!spread)button('play').textContent=s.playing?'Пауза':s.finished?'Снова':'Пуск'
  const pressed=arcs?[p.a===30&&p.b===60,!!p.drag]:target?[!p.delta,p.zero]:spread?[p.n===5,p.n===100,false,s.hidden]:pool?[Math.abs(s.t-model(s).contact)<1e-8,s.tilt===Math.PI/2,s.tilt!==Math.PI/2]:[p.count===1,p.count===2,p.middle!==100,s.slow]
  pressed.forEach((v,i)=>button(i).setAttribute('aria-pressed',v))
  for(const [key,,,,,,unit] of fields[id]){
   const el=$('sc-'+key)
   el.value=p[key];$('mo-'+key).textContent=f(p[key],2)+' '+unit
   if(key==='bias')el.parentElement.style.display=s.hidden?'none':''
  }
  if(spread){
   $('throwGuess').style.display=s.hidden?'flex':'none';button(3).textContent=s.hidden?'Открыть ответ':'Загадка'
   $('elCompare').innerHTML='<table><caption>Одна серия · эталон '+f(model(s).reference)+' м</caption><thead><tr><th>Бросков</th><th>Среднее</th><th>σ</th></tr></thead><tbody>'+[5,100].map(n=>{
    const a=series(p,s.samples,n)
    return '<tr><td>'+n+'</td><td>'+f(a.mean)+' м</td><td>'+f(a.sigma)+' м</td></tr>'
   }).join('')+'</tbody></table>'
  }else if(cradle){
   const rows=Object.entries(s.runs||{})
   $('elCompare').innerHTML='Оттяни левый шар. Перематывай по нижней шкале. Нажми «Кадр 0,66 с» для сравнения разных масс.'+(rows.length?'<table><caption>При t ≈ 0,66 с</caption><thead><tr><th>Центр</th><th>Шар 4</th><th>Шар 5</th><th>Энергия</th></tr></thead><tbody>'+rows.map(([mass,[a,b,E]])=>'<tr><td>'+mass+' г</td><td>'+f(a,1)+'°</td><td>'+f(b,1)+'°</td><td>'+f(E,1)+' %</td></tr>').join('')+'</tbody></table>':'')
  }else $('elCompare').textContent=arcs?'Веди пальцем над стартом для изменения угла А. Пунктир — прогноз.':target?'Веди пальцем по небу. Нажми «В центр» для точного наведения.':'Потяни белый шар вверх или вниз. Поверни стол пальцем за правую часть.'
  $('scCheck').textContent=status(s);math(s,$)
 }
 return {id,name,tagline:desc,icon:'chart-spline',editor:true,halls:[0],school:true,
  create,bind,sync,tick:(s,dt)=>seek(s,s.t+dt),measure:measurement,interval:s=>model(s).end/9,restart:s=>Object.assign(s,create()),
  paint(s,c,$){paintSchool(id,s,c);if(s.playing){$('scCheck').textContent=status(s);if($('theory').open)math(s,$)}},
  hello:text,prompt:'Как проверить результат?',quick:Array(2).fill([arcs?'Почему совпали?':target?'Куда целиться?':spread?'Как читать график?':pool?'Что за угол?':'Как сравнить?','Покажи расчёт','Запиши замер']),
  local:(q,s)=>({text:guide(s),action:{theory:/расч|формул/.test(q)}}),apply(){},snapshot(){return {}}}
}
export const throwStands=throwPages.map(make)
