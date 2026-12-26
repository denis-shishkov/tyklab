import {settings,startMotion,interval,motionPages,stepMotion,stateAt,observe} from './motion-model.js'
import {nice} from './motion-art.js'
import {paintSchool} from './school-art.js'
import {equations} from './school-math.js'
const btn=(k,v)=>'<button data-school="'+k+'">'+v+'</button>'
const clip=(x,l,h)=>Math.max(l,Math.min(x,h))
function setup({id,name,desc,text}){
 const race=id==='chase',roll=id==='strobe',boat=id==='ferry'
 const mode=race?'Прогноз':roll?'Стробоскоп':boat?'Траектория':'Сменить камеры'
 const create=()=>startMotion(id)
 function hint(s){
  const m=stateAt(s),{p}=s
  if(race)return m.meet<=12?'Б выигрывает по '+nice(p.b-p.a)+' м за секунду. Встреча через '+nice(m.meet)+' с. Сравни наклоны линий в точке пересечения.':p.b<=p.a?'Б не быстрее А. Увеличь скорость Б, чтобы разрыв сокращался.':'Встреча только через '+nice(m.meet)+' с. Уменьши фору, чтобы уложиться в 12 с.'
  if(roll)return 'Сравни отрезки между метками. За каждую секунду шар набирает ещё '+nice(m.a)+' м/с. На графике выбери по X квадрат времени, по Y путь. Какую линию ты видишь?'
  if(boat)return Math.abs(m.vx)<.001?'Две горизонтальные составляющие уравновешены. Снос равен нулю.':Math.abs(p.flow)>=3?'При таком течении скорости лодки не хватит для переправы без сноса. Уменьши течение.':Math.abs(p.flow)>2.598?'Здесь курс ограничен 60°. Ослабь течение.':'Поверни нос '+(p.flow>0?'влево':p.flow<0?'вправо':'прямо к пристани')+'. Синий вектор показывает скорость относительно воды, жёлтый — течение, зелёный — их сумму.'
  return 'Тормоз действует только на тележку. Шайба сохраняет скорость '+nice(p.speed)+' м/с относительно земли. Вычти скорость тележки, чтобы перейти к её камере.'
 }
 function status(s){
  const m=stateAt(s)
  if(race)return s.finished?(m.meet<=12?'Встреча · '+nice(m.x)+' м':'За 12 с не догнал'):'Разрыв · '+nice(m.x-m.y)+' м'
  if(roll)return s.finished?'Пути за секунды · 1 : 3 : 5':'Ускорение · '+nice(m.a)+' м/с²'
  if(boat)return (s.finished?Math.abs(m.x)<=1?'У пристани · ':'Промах · ':'Снос у берега · ')+nice(m.drift)+' м'
  return s.p.brake===0?'Без торможения':s.t<1?'Торможение через 1 с':s.t>=m.stop?'Тележка остановилась':'Тележка тормозит'
 }
 function rewind(s){s.t=0;s.playing=s.finished=false}
 function bind(s,{$,refresh}){
  $('settingsTitle').textContent=race?'Условия гонки':roll?'Жёлоб':boat?'Лодка и течение':'Тележка · 2 кг'
  $('editorHead').innerHTML='<h2>'+desc+'</h2><p>'+text+'</p>'
  const dock=$('editorDock'),host=$('labStage')
  dock.innerHTML='<div class="scRow">'+btn('play','Пуск')+btn('rewind','К началу')+btn('option',mode)+'</div><div class="scFoot"><span id="scCheck" role="status"></span>'+btn('take','＋ Замер')+'</div>'
  $('controls').innerHTML=settings[id].map(([key,label,min,max,step])=>'<label><span>'+label+' <output id="mo-'+key+'"></output></span><input id="sc-'+key+'" aria-label="'+label+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')+
   '<p>'+(race?'Тяни А вдоль верхней дорожки, чтобы задать фору. Обе скорости постоянны.':roll?'Сплошной шар катится без проскальзывания. Масштаб линейки подстраивается под наклон.':boat?'Лодка идёт со скоростью 3 м/с относительно воды. Курс отсчитывается от направления поперёк реки.': 'Тормоз включается через секунду после старта и выключается при остановке. Платформа длинная, трения с шайбой нет.')+' Изменение условий начинает новый опыт.</p>'
  dock.onclick=e=>{
   const k=e.target.closest('button')?.dataset.school;if(!k)return
   if(k==='take'){document.querySelector('#labBook:not([hidden]) [data-lab=take]')?.click();$('scCheck').textContent=$('labFlash').textContent;return}
   if(k==='option')s.option=!s.option
   if(k==='rewind')rewind(s)
   if(k==='play'){if(s.finished)rewind(s);s.playing=!s.playing}
   refresh()
  }
  $('controls').oninput=e=>{const key=e.target.id.slice(3);if(!(key in s.p))return;rewind(s);s.p[key]=+e.target.value;refresh()}
  if(!boat&&!race)return
  host.style.touchAction='none'
  let active=null,scale
  const drag=e=>{
   if(active!==e.pointerId)return
   const r=host.getBoundingClientRect(),x=(e.clientX-r.left)*640/r.width,y=(e.clientY-r.top)*420/r.height
   if(race)s.p.lead=clip(Math.round((x-60)/scale),4,24)
   else s.p.angle=clip(Math.round(Math.atan2(x-320,Math.max(1,334-y))*360/Math.PI)/2,-60,60)
   refresh()
  }
  host.onpointerdown=e=>{
   if(active!==null)return
   const r=host.getBoundingClientRect()
   if(race&&(e.clientY-r.top)/r.height>.35)return
   rewind(s);const {end}=stateAt(s)
   scale=462/Math.max(s.p.lead+s.p.a*end,s.p.b*end)
   active=e.pointerId;host.setPointerCapture(active);drag(e)
  }
  host.onpointermove=drag
  host.onpointerup=host.onpointercancel=host.onlostpointercapture=e=>{if(active===e.pointerId)active=null}
 }
 function math(s,$){
  $('equations').innerHTML='<p>'+(race?'Обе координаты отсчитываем от старта Б. Встреча произойдёт при равных координатах.':roll?'Для однородного шара без проскальзывания часть энергии уходит на вращение. Ускорение постоянно.':boat?'Вправо вдоль берега — плюс. Время переправы зависит от поперечной скорости.':'Скорость шайбы относительно тележки равна разности скоростей относительно земли.')+'</p>'+equations(id,observe(s).values)
 }
 function sync(s,$){
  for(const [key,,,,,,unit] of settings[id]){
   $('sc-'+key).value=s.p[key];$('mo-'+key).textContent=nice(s.p[key])+' '+unit
  }
  const button=k=>$('editorDock').querySelector('[data-school="'+k+'"]')
  button('play').textContent=s.playing?'Пауза':s.finished?'Снова':'Пуск'
  button('option').setAttribute('aria-pressed',s.option)
  $('scCheck').textContent=status(s);math(s,$)
 }
 return {id,name,tagline:desc,icon:roll?'ruler':'chart-spline',editor:true,halls:[0],school:true,
  create,bind,sync,tick:stepMotion,measure:observe,interval,restart:s=>Object.assign(s,create()),
  paint(s,c,$){paintSchool(id,s,c);if(s.playing&&$('theory').open)math(s,$)},
  hello:text,prompt:'Как проверить результат?',quick:Array(2).fill([race?'Когда встреча?':roll?'Почему 1, 3, 5?':boat?'Куда повернуть?':'Что видит камера?','Покажи расчёт','Запиши замер']),
  local:(q,s)=>({text:hint(s),action:{theory:/расч|формул/.test(q)}}),apply(){},snapshot(){return {}}}
}
export const motionStands=motionPages.map(setup)
