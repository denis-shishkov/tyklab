import {elasticPages,fields,initialElastic,layouts,rewind,model,measurement,tickElastic} from './elastic-model.js'
import {paintSchool} from './school-art.js'
import {equations} from './school-math.js'
import {nice as f} from './motion-art.js'
const btn=(k,v)=>'<button data-school="'+k+'">'+v+'</button>'
function make({id,name,desc,text}){
 const impact=id==='sensors',rig=id==='springs',push=id==='launcher',clocks=id==='clocks'
 const options=rig?layouts:impact?['Пик удара']:push?['2 см','4 см']:['250 г','1 кг','4×']
 const note=impact?'Упругий бампер с жёсткостью 800 Н/м. Трение и потери энергии отсутствуют. Горизонтальная ось направлена вправо. Удар показан в замедлении.':
  rig?'Пунктир отмечает нижний край подвеса без груза. Пружины невесомые и одинаковые. Удлинение измеряем в равновесии.':
  push?'Пружина только толкает тележку. После распрямления они расходятся. Трения нет, движение замедлено. Белая точка показывает текущую силу.':
  'Идеальные модели без трения. Для нити используем приближение малых углов. Каждый таймер замирает после десятого цикла. Режим 4× ускоряет показ, время на приборах остаётся физическим.'
 const create=()=>initialElastic(id)
 function guide(s){
  const m=model(s)
  if(impact)return 'Нажми «Пик удара». Каждый датчик покажет по '+f(m.peak,1)+' Н по модулю. Силы приложены к разным тележкам. Раздели каждую силу на массу её тележки и сравни ускорения.'
  if(rig)return 'В цепочке обе пружины несут весь груз, а удлинения складываются. Рядом они растянуты одинаково, каждая держит половину веса. Сравни общие удлинения под одним грузом.'
  if(push)return 'Высота треугольника равна kx. При переходе от 2 к 4 см его основание и высота удваиваются. Как изменилась площадь?'
  return 'Сравни времена десяти циклов в таблице под ползунками. Раздели каждое на 10. У пружины период зависит от корня из массы, у нити — от длины и ускорения свободного падения.'
 }
 function status(s){
  const m=model(s)
  if(impact)return Math.abs(m.f-m.peak)<1e-5?'Пик · ±'+f(m.f,1)+' Н':s.finished?'Контакт завершён':m.f>0?'Датчики · ±'+f(m.f,1)+' Н':'Пик силы · '+f(m.peak,1)+' Н'
  if(rig)return 'На одной пружине · '+f(m.each,3)+' Н  /  '+f(m.stretch*100,2)+' см'
  if(push)return 'Запас · '+f(1000*m.E,2)+' мДж'
  return s.finished?'Оба таймера остановлены':'Масса каждого · '+s.p.mass+' г'
 }
 function bind(s,{$,refresh}){
  const host=$('labStage'),dock=$('editorDock')
  $('settingsTitle').textContent=impact?'Тележки':rig?'Нагрузка':push?'Параметры старта':'Длина и жёсткость'
  $('editorHead').innerHTML='<h2>'+desc+'</h2><p>'+text+'</p>'
  dock.innerHTML='<div class="scRow">'+(rig?'':btn('play','Пуск')+btn('rewind','К началу'))+options.map((v,i)=>btn(i,v)).join('')+'</div><div class="scFoot"><span id="scCheck" role="status"></span>'+btn('take','＋ Замер')+'</div>'
  $('controls').innerHTML=fields[id].map(([key,title,min,max,step])=>'<label><span>'+title+' <output id="mo-'+key+'"></output></span><input id="sc-'+key+'" aria-label="'+title+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'"></label>').join('')+
   '<div id="elCompare"></div><p>'+note+'</p>'
  function set(k,v){
   if(k==='take'){document.querySelector('#labBook:not([hidden]) [data-lab=take]')?.click();$('scCheck').textContent=$('labFlash').textContent;return}
   if(k==='play'){if(s.finished)rewind(s);s.playing=!s.playing}
   else if(k==='rewind')rewind(s)
   else if(k==='peak'){s.playing=s.finished=false;s.t=model(s).span}
   else if(k==='fast'){s.fast=!s.fast;s.rate=s.fast?4:1}
   else{
    if(!(push&&k==='cm'||clocks&&k==='mass'))s.runs={}
    s.p[k]=v;rewind(s)
   }
   refresh()
  }
  dock.onclick=e=>{
   const k=e.target.closest('button')?.dataset.school
   if(!k)return
   if(['play','take','rewind'].includes(k))set(k)
   else if(impact)set('peak')
   else if(rig)set('layout',+k)
   else if(push)set('cm',+k?4:2)
   else if(k==='2')set('fast')
   else set('mass',+k?1000:250)
  }
  $('controls').oninput=e=>{const key=e.target.id.slice(3);if(key in s.p)set(key,+e.target.value)}
  if(clocks)return
  let finger=null
  const touch=e=>{
   if(finger!==e.pointerId)return
   const r=host.getBoundingClientRect(),x=(e.clientX-r.left)*640/r.width
   if(rig)set('layout',Math.min(2,Math.max(0,Math.floor(x/214))))
   else if(push)set('cm',Math.min(5,Math.max(1,Math.round((230-x)/11)/2)))
   else{
    s.playing=false
    const m=model(s)
    s.t=m.end*Math.min(1,Math.max(0,(x-86)/495));s.finished=s.t>=m.end
    refresh()
   }
  }
  host.style.touchAction=rig?'pan-y':'none'
  host.onpointerdown=e=>{
   const r=host.getBoundingClientRect(),y=(e.clientY-r.top)*420/r.height
   if(finger!==null||impact&&y<205||push&&y>155)return
   finger=e.pointerId;host.setPointerCapture(finger);touch(e)
  }
  host.onpointermove=touch
  host.onpointerup=host.onpointercancel=host.onlostpointercapture=e=>{if(finger===e.pointerId)finger=null}
 }
 function math(s,$){$('equations').innerHTML='<p>'+note+'</p>'+equations(id,measurement(s).values)}
 function sync(s,$){
  const button=k=>$('editorDock').querySelector('[data-school="'+k+'"]')
  if(!rig)button('play').textContent=s.playing?'Пауза':s.finished?'Снова':'Пуск'
  options.forEach((v,i)=>button(i).setAttribute('aria-pressed',rig?s.p.layout===i:push?s.p.cm===[2,4][i]:clocks?(i===2?s.fast:s.p.mass===[250,1000][i]):Math.abs(s.t-model(s).span)<1e-8))
  for(const [key,,,,,,unit] of fields[id]){
   $('sc-'+key).value=s.p[key];$('mo-'+key).textContent=f(s.p[key])+' '+unit
  }
  const header=clocks?['Груз','Пружина · 10T','Нить · 10T']:['Сжатие','Энергия','Сравнение']
  const rows=(clocks?[250,1000]:[2,4]).map(m=>{
   const r=s.runs[m]
   return clocks?[m+' г',r?f(r[0],3)+' с':'—',r?f(r[1],3)+' с':'—']:[m+' см',r?f(1000*r)+' мДж':'—',r&&s.runs[2]?f(r/s.runs[2])+'×':'—']
  })
  $('elCompare').innerHTML=clocks||push?'<table><caption>Завершённые запуски</caption><thead><tr>'+header.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>':
    impact?'Проведи пальцем по графику, чтобы выбрать момент удара.':guide(s)
  $('scCheck').textContent=status(s);math(s,$)
 }
 return {id,name,tagline:desc,icon:rig?'ruler':'chart-spline',editor:true,halls:[0],school:true,
  create,bind,sync,tick:tickElastic,measure:measurement,interval:s=>model(s).end/(impact?8:9),restart:s=>Object.assign(s,create()),
  paint(s,c,$){paintSchool(id,s,c);if(s.playing){$('scCheck').textContent=status(s);if($('theory').open)math(s,$)}},
  hello:text,prompt:'Как проверить результат?',quick:Array(2).fill([impact?'Чей удар сильнее?':rig?'Где жёстче?':push?'Почему вчетверо?':'Что меняет масса?','Покажи расчёт','Запиши замер']),
  local:(q,s)=>({text:guide(s),action:{theory:/расч|формул/.test(q)}}),apply(){},snapshot(){return {}}}
}
export const elasticStands=elasticPages.map(make)
