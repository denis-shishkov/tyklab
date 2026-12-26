import {flightPages,initialFlight,fields,model,rewind,seek,tickFlight,measurement,fpsList} from './flight-model.js'
import {paintSchool} from './school-art.js'
import {equations} from './school-math.js'
import {nice as f} from './motion-art.js'
const btn=(k,v)=>'<button data-school="'+k+'">'+v+'</button>'
function make({id,name,desc,text}){
 const chaos=id==='chaos',movie=id==='film'
 const presets=chaos?['Большие углы','Малые углы']:movie?fpsList.map(n=>n+' кадр/с'):['Раскрыть сейчас','Поймать торможение']
 const note=chaos?'Две пары грузов по 1 кг на невесомых стержнях длиной 1 м. Углы от вертикали вниз. Для обзора плоскости слегка раздвинуты. На графике расстояние в общей плоскости движения.':
 movie?'Модельная видеозапись падения в вакууме из покоя. Шар отпускают через 0,5 с. Высота измеряется от нижней точки шара. По условию делим удвоенную полную высоту на квадрат времени до последнего кадра перед касанием. Так проявляется ошибка округления времени.':
 'Учебная модель груза. Вниз — положительное направление. Стрелки показывают направление, длины условны. Плотность воздуха 1,225 кг/м³. До раскрытия S = 0,7 м² и C = 1, после C = 1,5. Произведение CS плавно растёт в течение 3 с. Сопротивление пропорционально квадрату скорости.'
 const create=()=>initialFlight(id)
 function guide(s){
  if(chaos)return 'Выбери большие углы и сравни следы через 6 с. Повтори для малых углов. Теперь обнули разницу стартовых углов. Откуда берётся расхождение?'
  if(movie)return 'Для метки А найди кадр '+model(s).zero+'. Для Б вернись на кадр назад от касания. Измеренное время чуть меньше настоящего. В какую сторону это меняет оценку g?'
  return 'Коснись «Поймать торможение». Груз продолжает двигаться вниз, но сопротивление стало больше силы тяжести. Через несколько секунд сравни показания сил. Как меняется ускорение?'
 }
 function status(s){
  const m=model(s)
  if(chaos)return 'Расстояние · '+f(m.gap,4)+' м'
  if(movie)return m.correct?'Обе метки на месте':m.valid?'Проверь положение меток':s.A===null?'Найди кадр отпускания':'Поставь Б после А'
  return m.deployed?(m.a>.05?'Купол наполняется':m.a<-.05?'Скорость ↓   Ускорение ↑':'Скорость близка к предельной'):'До раскрытия · '+f(s.p.open-s.t,1)+' с'
 }
 function bind(s,{$,refresh}){
  const host=$('labStage'),dock=$('editorDock')
  $('settingsTitle').textContent=chaos?'Начальные углы':movie?'Видеозапись':'Настройки купола'
  $('editorHead').innerHTML='<h2>'+desc+'</h2><p>'+text+'</p>'
  dock.innerHTML='<div class="scRow">'+btn('play','Пуск')+btn('rewind','К началу')+(movie?btn('prev','−1')+btn('next','+1')+btn('A','А')+btn('B','Б'):'')+'</div><div class="scRow">'+presets.map((v,i)=>btn(i,v)).join('')+'</div><div class="scFoot"><span id="scCheck" role="status"></span>'+btn('take','＋ Замер')+'</div>'
  $('controls').innerHTML=fields[id].map(([key,title,min,max,step])=>'<label><span>'+title+' <output id="mo-'+key+'"></output></span><input id="sc-'+key+'" aria-label="'+title+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')+'<div id="elCompare"></div><p>'+note+'</p>'
  function jump(t){s.playing=false;seek(s,t)}
  dock.onclick=e=>{
   const k=e.target.closest('button')?.dataset.school
   if(!k)return
   if(k==='take'){document.querySelector('#labBook:not([hidden]) [data-lab=take]')?.click();$('scCheck').textContent=$('labFlash').textContent;return}
   const m=model(s)
   if(k==='play'){
    if(s.finished)seek(s,0)
    s.playing=!s.playing
   }else if(k==='rewind'){rewind(s);s.az=.15;s.tilt=.1}
   else if(chaos){
    Object.assign(s.p,k==='0'?{angle:125,lower:-60}:{angle:8,lower:-4});rewind(s)
   }else if(movie){
    if(k==='prev'||k==='next')jump((m.index+(k==='prev'?-1:1))/s.p.fps)
    else if(k==='A'||k==='B'){
     jump(m.index/s.p.fps);s[k]=m.index
     const r=model(s)
     if(r.correct)s.runs[s.p.fps]=r
    }else{s.p.fps=fpsList[+k];rewind(s)}
   }else if(k==='0'){
    if(s.t<2||s.t>=s.p.open){$('scCheck').textContent=s.t<2?'Сначала дай грузу падать 2 с':'Купол уже открыт';return}
    s.p.open=+s.t.toFixed(5);seek(s,s.p.open);s.playing=true
   }else jump(s.p.open+1.25)
   refresh()
  }
  $('controls').oninput=e=>{
   const k=e.target.id.slice(3)
   if(!(k in s.p))return
   s.p[k]=+e.target.value;s.runs={};rewind(s);refresh()
  }
  let drag=null
  const touch=e=>{
   if(drag?.id!==e.pointerId)return
   const r=host.getBoundingClientRect(),x=(e.clientX-r.left)*640/r.width,y=(e.clientY-r.top)*420/r.height
   if(drag.orbit){
    s.az=drag.a+(x-drag.x)*.012;s.tilt=Math.max(-1.25,Math.min(1.25,drag.b+(y-drag.y)*.01))
   }else if(movie)jump(Math.round((x-39)/562*(model(s).last+1))/s.p.fps)
   else jump(chaos?(x-58)/540*16:(x-308)/292*20)
   refresh()
  }
  host.style.touchAction='none'
  host.onpointerdown=e=>{
   const r=host.getBoundingClientRect(),x=(e.clientX-r.left)*640/r.width,y=(e.clientY-r.top)*420/r.height
   if(drag||movie&&y<302||!movie&&!chaos&&(x<260||y<165))return
   drag={id:e.pointerId,x,y,orbit:chaos&&y<276,a:s.az,b:s.tilt};host.setPointerCapture(e.pointerId);touch(e)
  }
  host.onpointermove=touch
  host.onpointerup=host.onpointercancel=host.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null}
 }
 function math(s,$){$('equations').innerHTML='<p>'+note+'</p>'+equations(id,measurement(s).values)}
 function sync(s,$){
  const button=k=>$('editorDock').querySelector('[data-school="'+k+'"]')
  button('play').textContent=s.playing?'Пауза':s.finished?'Снова':'Пуск'
  if(chaos||movie)presets.forEach((v,i)=>button(i).setAttribute('aria-pressed',chaos?s.p.angle===[125,8][i]&&s.p.lower===[-60,-4][i]:s.p.fps===fpsList[i]))
  for(const [key,,,,,,unit] of fields[id]){
   $('sc-'+key).value=s.p[key];$('mo-'+key).textContent=f(s.p[key],3)+' '+unit
  }
  if(movie){
   $('elCompare').innerHTML='<table><caption>По верным меткам</caption><thead><tr><th>Кадр/с</th><th>Δt, с</th><th>g, м/с²</th><th>Ошибка</th></tr></thead><tbody>'+fpsList.map(n=>{
    const r=s.runs[n]
    return '<tr><td>'+n+'</td><td>'+(r?f(r.dt,4):'—')+'</td><td>'+(r?f(r.estimate,3):'—')+'</td><td>'+(r?f(r.error)+' %':'—')+'</td></tr>'
   }).join('')+'</tbody></table>Проведи по киноленте. Кнопки −1 и +1 сдвигают запись на один кадр.'
  }else $('elCompare').textContent=chaos?'Поверни установку пальцем. Проведи по графику, чтобы выбрать момент.':'Коснись графика для перемотки. Пунктиром показан предел скорости с куполом · '+f(model(s).after)+' м/с.'
  $('scCheck').textContent=status(s);math(s,$)
 }
 return {id,name,tagline:desc,icon:'chart-spline',editor:true,halls:[0],school:true,
  create,bind,sync,tick:tickFlight,measure:measurement,interval:s=>model(s).end/9,restart:s=>Object.assign(s,create()),
  paint(s,c,$){paintSchool(id,s,c);if(s.playing){$('scCheck').textContent=status(s);if($('theory').open)math(s,$)}},
  hello:text,prompt:'Как проверить результат?',quick:Array(2).fill([chaos?'Откуда разница?':movie?'Где поставить метки?':'Куда направлено ускорение?','Покажи расчёт','Запиши замер']),
  local:(q,s)=>({text:guide(s),action:{theory:/расч|формул/.test(q)}}),apply(){},snapshot(){return {}}}
}
export const flightStands=flightPages.map(make)
