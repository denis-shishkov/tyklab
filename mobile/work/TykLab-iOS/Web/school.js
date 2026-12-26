import {makeStand} from './exhibit-ui.js'
import {labs} from './exhibits.js'
import {throwStands} from './throws.js'
import {flightStands} from './flight.js'
import {elasticStands} from './elastic.js'
import {motionStands} from './motion.js'
import {school,initial,trace,place,clamp,tick,motion,paper,measureSchool} from './school-model.js'
import {equations} from './school-math.js'
import {fmt,paintSchool} from './school-art.js'
const btn=(k,v)=>'<button data-school="'+k+'">'+v+'</button>'
const group=(label,content)=>'<div class="scRow"><b>'+label+'</b>'+content+'</div>'
const range=(key,title,max)=>'<label>'+title+'<input aria-label="'+title+'" type="range" min="0" max="'+max+'" id="sc-'+key+'"></label>'
function setup({id,name,desc,text}){
 const scale=id==='scale',stack=id==='stack',robot=id==='robot'
 const create=()=>initial(id)
 const explain=s=>{
  if(scale)return 'На участке от 0 до 10 мм '+(10/s.step)+' '+(s.step===5?'промежутка':'промежутков')+'. Цена деления равна 10 ÷ '+(10/s.step)+' = '+s.step+' мм. Длина между метками равна '+s.right+' − '+s.left+' = '+(s.right-s.left)+' мм.'
  if(stack){const {N,h,d,error}=paper(s);return 'Высота стопки округлена до 1 мм. Толщина листа h / N = '+h+' / '+N+' = '+fmt(d)+' мм. Нижний край у нуля, поэтому ошибка отсчёта на лист не больше 0,5 / '+N+' = '+fmt(error)+' мм. Считаем листы одинаковыми, без зазоров и сжатия.'}
  const i=Math.min(5,Math.floor(s.t)),{v,distance}=motion(s)
  return 'От '+i+' до '+(i+1)+' с скорость v = Δx / Δt = ('+fmt(s.points[i+1])+' − '+fmt(s.points[i])+') / 1 = '+fmt(v)+' м/с. Пройдено '+fmt(+distance.toFixed(2))+' м. На изломе показана скорость следующего отрезка, в конце — последнего.'
 }
 const guide=s=>{
  if(scale)return 'Посчитай промежутки между двумя подписями, а не сами риски. Попробуй лупу и сравни три шкалы.'
  if(stack)return 'При 10 листах ошибка отсчёта на лист до 0,05 мм. При 100 листах она в десять раз меньше. Сравни, попадает ли один результат в интервал другого.'
  const stops=[],changes=[]
  let prev=0
  for(let i=0;i<6;i++){const dir=Math.sign(s.points[i+1]-s.points[i]);if(!dir)stops.push(i+'–'+(i+1)+' с');else{if(prev&&dir!==prev)changes.push(i+' с');prev=dir}}
  return 'Остановка — горизонтальный участок. '+(stops.length?'Сейчас это '+stops.join(', ')+'. ':'Пока остановок нет. ')+(changes.length?'Смена направления при t = '+changes.join(', ')+'.':'Чтобы развернуть робота, смени подъём на спуск или наоборот.')
 }
 function bind(s,{$,refresh}){
  $('settingsTitle').textContent=robot?'Редактор движения':scale?'Указатели шкалы':'Сравни стопки'
  $('editorHead').innerHTML='<h2>'+desc+'</h2><p>'+text+'</p>'
  const dock=$('editorDock'),controls=$('controls')
  dock.innerHTML=(scale?group('Деление',[1,2,5].map(x=>btn(x,x+' мм')).join(''))+group('',btn('zoom','Лупа')+btn('blind','Скрыть числа')):
   stack?group('Листов',[10,20,50,100].map(n=>btn(n,n)).join('')):
   group('',btn('play','Пуск')+btn('rewind','К началу')+btn('flat','Прямая'))) +
   '<div class="scFoot"><span id="scCheck" role="status"></span>'+btn('take','＋ Замер')+'</div>'
  controls.innerHTML=scale?range('left','Левый край',60)+range('right','Правый край',60):
   stack?'<div id="scCompare"></div><p>Полосы показывают интервал измерения, оранжевая метка — толщину листа в модели. Стопка начинается от нуля.</p>':
   range('time','Момент, с',6)+range('value','Координата, м',6)+'<p>Проведи пальцем по сетке. Можно также выбрать секунду и задать высоту точки ползунком.</p>'
  if(robot)$('sc-value').step=.5
  const stop=()=>{s.playing=s.finished=false;s.t=0}
  const take=()=>{const el=document.querySelector('#labBook:not([hidden]) [data-lab=take]');if(el){el.click();$('scCheck').textContent=$('labFlash').textContent}}
  dock.onclick=e=>{
   const k=e.target.closest('button')?.dataset.school;if(!k)return
   if(k==='take'){take();return}
   if(k==='play'){if(s.finished)stop();s.playing=!s.playing}
   else if(k==='rewind')stop()
   else if(k==='flat'){stop();s.points.fill(3)}
   else if(k==='blind'||k==='zoom')s[k]=!s[k]
   else if(scale){s.step=+k;s.left=Math.min(60-s.step,Math.round(s.left/s.step)*s.step);s.right=clamp(Math.round(s.right/s.step)*s.step,s.left+s.step,60)}
   else s.nSheets=+k
   refresh()
  }
  controls.oninput=e=>{
   const k=e.target.id.slice(3),v=+e.target.value
   if(scale)place(s,k,v)
   if(k==='time'){s.playing=false;s.selected=s.t=v;s.finished=v===6}
   if(k==='value')trace(s,s.selected,s.selected,v)
   refresh()
  }
  if(stack)return
  const host=$('labStage');host.style.touchAction='none'
  let active=null
  function move(e){
   if(active===null||e.pointerId!==active.id)return
   const r=host.getBoundingClientRect(),x=(e.clientX-r.left)*640/r.width,y=(e.clientY-r.top)*420/r.height
   if(scale){const v=(x-50)/9;active.side??=Math.abs(s.left-v)<Math.abs(s.right-v)?'left':'right';place(s,active.side,v)}
   else{const i=clamp(Math.round((x-70)/86),0,6);trace(s,active.prev??i,i,(363-y)/34);active.prev=i}
   refresh()
  }
  host.onpointerdown=e=>{if(active||robot&&(e.clientY-host.getBoundingClientRect().top)<.33*host.clientHeight)return;host.setPointerCapture(e.pointerId);active={id:e.pointerId};move(e)}
  host.onpointermove=move
  host.onpointerup=host.onpointercancel=host.onlostpointercapture=e=>{if(active?.id===e.pointerId)active=null}
 }
 function math(s,$){
  const i=Math.min(5,Math.floor(s.t)),box=$('equations')
  const values=robot?[i,s.points[i],i+1,s.points[i+1]]:measureSchool(id,s).values
  const key=id+'-'+values.join('-')
  if(box.dataset.schoolCalc===key&&box.querySelector('.scEq'))return
  box.dataset.schoolCalc=key
  const note=scale?'Считай промежутки между соседними рисками на отрезке 10 мм. Для длины вычти левый отсчёт из правого.':
   stack?'Высоту округляем до миллиметра. Нижний край у нуля. Считаем листы одинаковыми, без зазоров и сжатия.':
   'Проекция скорости от '+i+' до '+(i+1)+' с. Минус означает движение влево. В точке излома показан следующий отрезок, в конце — последний.'
  box.innerHTML='<p>'+note+'</p>'+equations(id,values)
 }
 function sync(s,$){
  const button=n=>$('editorDock').querySelector('[data-school="'+n+'"]')
  
  if(scale){
   for(const k of ['left','right']){$('sc-'+k).step=s.step;$('sc-'+k).value=s[k]}
   for(const n of [1,2,5])button(n).setAttribute('aria-pressed',n===s.step)
   for(const k of ['zoom','blind'])button(k).setAttribute('aria-pressed',s[k])
   button('blind').textContent=s.blind?'Показать числа':'Скрыть числа'
   const aligned=Math.abs(s.left-11)<=s.step/2&&Math.abs(s.right-48)<=s.step/2
   $('scCheck').textContent=aligned?'Края найдены · '+(s.right-s.left)+' ± '+s.step+' мм':'Совмести метки с краями'
  }else if(stack){
   for(const n of [10,20,50,100])button(n).setAttribute('aria-pressed',n===s.nSheets)
   const {N,h,d,error}=paper(s)
   $('scCheck').textContent=h+' мм ÷ '+N+' = '+fmt(d)+' мм'
   $('scCompare').innerHTML=[10,100].map(n=>{const p=paper({...s,nSheets:n});return '<div><strong>'+n+' листов</strong><span>'+fmt(p.d-p.error)+' … '+fmt(p.d+p.error)+' мм</span><div class="scBar"><i style="left:'+((p.d-p.error)*600)+'%;width:'+p.error*1200+'%"></i></div></div>'}).join('')
  }else{
   button('play').textContent=s.playing?'Пауза':s.finished?'Снова':'Пуск'
   $('sc-time').value=s.selected;$('sc-value').value=s.points[s.selected]
   $('scCheck').textContent='Точка '+s.selected+' с · '+fmt(s.points[s.selected])+' м'
  }
  math(s,$)
 }
 return {id,name,tagline:desc,icon:robot?'chart-spline':'ruler',editor:true,halls:[0],school:true,
  create,bind,sync,tick,measure:s=>measureSchool(id,s),restart:s=>Object.assign(s,create()),
  paint(s,c,$){paintSchool(id,s,c);if(robot&&$('theory').open)math(s,$)},
  hello:text,prompt:'Как проверить результат?',quick:Array(2).fill([robot?'Где разворот?':scale?'Как считать риски?':'Зачем 100 листов?','Покажи расчёт','Запиши замер']),
  local:(q,s)=>({text:/расч|формул|вычисл|сколько/i.test(q)?explain(s):guide(s)}),apply(){},snapshot(){return {}}}
}
export const schoolStands=school.filter(d=>![...motionStands,...elasticStands,...flightStands,...throwStands,...labs].some(m=>m.id===d.id)).map(setup).concat(motionStands,elasticStands,flightStands,throwStands,labs.map(makeStand))
