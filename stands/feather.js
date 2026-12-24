import {fmt} from '../assistant.js';
import {chamber,tune,advanceDrop,resetDrop,properties,forecast,limits,g} from './feather-model.js';
import {drawChambers,plotChambers} from './feather-view.js';
import {localFeather} from './feather-agent.js';
import {byId} from './pages.js';

export function dropTabs(current){
 return '<div class="dropTabs">'+[['free-fall','Два шара'],['feather','Перо и ядро']].map(([id,name])=>
  '<a href="'+byId.get(id).path+'"'+(id===current?' aria-current="page"':'')+'>'+name+'</a>').join('')+'</div>'
}
const btn=(k,label)=>'<button data-drop="'+k+'">'+label+'</button>';
const fields={height:['Высота',' м'],density:['Плотность воздуха слева','%'],area:['Площадь пера',' см²']};
function measurement(s){
 const t=s.bodies.map(b=>b.landed);
 if(s.finished)return 'Слева · ядро '+fmt(t[0],4)+' с, перо '+fmt(t[1],4)+' с. Справа · оба '+fmt(t[2],4)+' с.';
 if(s.frozen)return s.bodies[1].landed===null?'Слева перо ещё на высоте '+fmt(Math.max(0,s.p.height-s.bodies[1].d),2)+' м.':'Перо слева уже на дне.';
 return 'Земля · '+s.p.height+' м · плотность слева '+s.p.density+'% · справа вакуум'
}
function formula(s){
 const p=s.p,t=Math.sqrt(2*p.height/g);
 const calc=(head,body)=>'<div class="calc blue"><strong>'+head+'</strong>'+body+'</div>';
 const eq=t=>'<div class="formula">'+t+'</div>';
 const air=[0,1].map(i=>{
  const {m,area,rho,cd,k}=properties(p,i);
  return calc((i?'Перо':'Ядро')+' · левая камера',
   eq('Fтяж = mg = '+fmt(m,3)+' × 9,81 ≈ <b>'+fmt(m*g,5)+' Н</b>')+
   eq('k = ρCᴅS / (2m) = '+fmt(rho,3)+' × '+fmt(cd)+' × '+fmt(area,4)+' / (2 × '+fmt(m,3)+') ≈ <b>'+fmt(k,7)+' м⁻¹</b>')+
   (k?eq('Предельная скорость √(g/k) ≈ <b>'+fmt(Math.sqrt(g/k),2)+' м/с</b>'):'')+
   eq('Время до касания ≈ <b>'+fmt(forecast(p,i),4)+' с</b>'))
 }).join('');
 return '<p>Расчёт для нового запуска с нулевой скоростью. Обе камеры на Земле, g = 9,81 м/с².</p>'+
 calc('Вакуум · перо и ядро',eq('a = mg / m = g')+eq('t = √(2H / g) = √(2 × '+p.height+' / 9,81) ≈ <b>'+fmt(t,4)+' с</b>'))+
 '<p>Сила сопротивления направлена вверх. Её модуль Fс = ρCᴅSv² / 2. Ускорение вниз a = g − kv². При 100% плотность ρ = 1,2 кг/м³. S — площадь поперечного сечения в м². Cᴅ — коэффициент сопротивления.</p>'+
 air+'<p>Для k > 0 путь от старта равен ln(cosh(t√(gk))) / k. Время находим численно. Площадь и коэффициенты сопротивления в этой учебной модели условные и постоянные при заданных настройках. Покачивание пера для наглядности, боковое движение и выталкивающая сила в расчёт не входят.</p>'
}
function play(s){
 if(s.finished)resetDrop(s);
 s.frozen=false;s.playing=!s.playing
}
function bind(s,{$,refresh}){
 $('settingsTitle').textContent='Условия опыта';$('choose').hidden=true;$('hint').hidden=true;
 $('editorHead').innerHTML=dropTabs('feather')+'<div class="dropInfo"><span>Земля · <b id="dropHeight"></b></span><span>Ядро 5 кг</span><span>Перо 2 г</span><b id="dropTime"></b></div>';
 $('editorDock').innerHTML='<div class="imgGroup dropBar">'+btn('play','Пуск')+btn('restart','Сначала')+btn('rate','0,5×')+btn('freeze','Стоп-кадр')+btn('pump','Откачать воздух')+'</div><p id="dropNote"></p>';
 $('controls').innerHTML='<div class="imgParams">'+Object.entries(fields).map(([k,[name]])=>
  '<label class="imgSlider"><span>'+name+' <output id="drop-'+k+'"></output></span><input aria-label="'+name+'" type="range" min="'+limits[k][0]+'" max="'+limits[k][1]+'" step="1" data-drop-field="'+k+'"></label>').join('')+
  '</div><div class="imgGroup">'+btn('trace','След')+btn('force','Силы')+btn('graph','График')+'</div>'+
  '<p class="forcePrinciple">Обе камеры находятся на Земле. Справа воздуха нет. Меняй плотность слева и площадь пера даже во время падения. Высота задаёт расстояние от старта до дна.</p>';
 $('result').hidden=false;
 const click=e=>{
  const b=e.target.closest('[data-drop]');if(!b)return;
  const k=b.dataset.drop;
  if(k==='play')play(s);
  else if(k==='restart')resetDrop(s);
  else if(k==='rate')s.rate=({.25:.5,.5:1,1:2,2:.25})[s.rate];
  else if(k==='pump')tune(s,{density:s.p.density?0:100});
  else if(k==='freeze')tune(s,{freeze:true});
  else tune(s,{[k]:!s.p[k]});
  refresh()
 };
 $('editorDock').onclick=$('controls').onclick=click;
 $('controls').oninput=e=>{
  const key=e.target.dataset.dropField;
  if(key){tune(s,{[key]:Number(e.target.value)});refresh()}
 }
}
const guesses=['Ядро','Вместе','Перо'];
function sync(s,$){
 const p=s.p;
 for(const el of $('controls').querySelectorAll('[data-drop-field]')){
  const k=el.dataset.dropField;el.value=p[k];$('drop-'+k).textContent=p[k]+fields[k][1]
 }
 for(const el of $('controls').querySelectorAll('[data-drop]'))el.setAttribute('aria-pressed',p[el.dataset.drop]);
 const button=k=>$('editorDock').querySelector('[data-drop="'+k+'"]');
 button('play').textContent=s.playing?'Пауза':s.finished?'Повторить':s.t?'Продолжить':'Пуск';
 button('rate').textContent=String(s.rate).replace('.',',')+'×';
 button('pump').textContent=p.density?'Откачать воздух':'Вернуть воздух';
 button('freeze').title='Остановить опыт в момент касания в вакууме';
 $('dropHeight').textContent=p.height+' м';
 $('dropNote').textContent=s.changed?'Условия изменились в полёте. Тела сохранили уже набранные скорости.':
  s.finished?(p.density?'Сопротивление замедляет лёгкое перо намного сильнее. В вакууме ускорения одинаковы.':'Теперь в обеих камерах вакуум. Все четыре тела упали одновременно.'):
  s.frozen?'Справа оба тела на дне. Слева до дна под пером ещё '+fmt(Math.max(0,s.p.height-s.bodies[1].d))+' м.':'Стоп-кадр остановит опыт, когда ядро и перо коснутся дна в вакууме.';
 if(p.force)$('dropNote').textContent+=' Стрелки показывают силы в долях mg каждого тела. Вниз — тяжесть, вверх — сопротивление.';
 $('plot').hidden=!p.graph;$('equations').innerHTML=formula(s);
 $('labStage').setAttribute('aria-label',measurement(s));
 const row=$('result');
 if(!s.t&&!s.playing){
  row.innerHTML='<b>Кто первым в вакууме?</b>'+guesses.map((name,i)=>'<button class="guess" data-pick="'+i+'">'+name+'</button>').join('');
  for(const b of row.querySelectorAll('button'))b.onclick=()=>{s.guess=+b.dataset.pick;button('play').click()}
 }else{
  const landed=s.bodies[2].landed!==null;
  const label=landed?'В вакууме — вместе'+(s.guess==null?'':s.guess===1?' · Верно!':' · Проверь свой прогноз'):s.playing?'В полёте':'Пауза';
  row.innerHTML='<div><b>'+label+'</b><small id="dropResult"></small></div>';
  if(s.finished||s.frozen)$('dropResult').textContent=measurement(s);
  else $('dropResult').textContent=s.guess==null?'Сравни движение в двух камерах.':'Твой прогноз · '+guesses[s.guess]
 }
}
function paint(s,c,$){
 drawChambers(c,s);$('dropTime').textContent=fmt(s.t,2)+' с';
 if(s.p.graph)plotChambers($('chart'),s)
}
export const feather={
 id:'feather',name:'Перо и ядро',tagline:'Воздух и вакуум на Земле',halls:[0],grades:[7,9],icon:'wind',editor:true,
 label:'Высота, м · вакуум пунктиром',
 create:chamber,tick:advanceDrop,bind,sync,paint,local:localFeather,
 restart(s){Object.assign(s,chamber())},
 guide(s){
  const hello=s.p.density?'В обеих камерах одинаковая гравитация. Слева есть воздух, справа его нет. Как думаешь, поможет ли ядру его масса в вакууме?':'В обеих камерах вакуум. Запусти опыт с начала, затем верни воздух слева. Что изменится?';
  const options=['Покажи стоп-кадр',s.p.density?'Откачай воздух':'Верни воздух','Запусти заново медленно','Покажи график'];
  return {key:'compare',hello,prompt:'Почему перо отстаёт в воздухе?',quick:[options,options]}
 },
 capture:s=>({p:s.p}),open(s,mode,query,visit){if(visit&&s.p!==visit.p){s.p=visit.p;resetDrop(s)}},
 apply(s,a){
  if(a.reset)this.restart(s);
  if(a.restart||s.finished&&a.playing)resetDrop(s);
  if(a.chamber)tune(s,a.chamber);
  if(a.playing)s.frozen=false;
  return a.chamber||a.restart?measurement(s):''
 },
 snapshot(s){return {settings:s.p,finished:s.finished,changed:s.changed,measurements:{left:s.bodies.slice(0,2),vacuum:s.bodies.slice(2)},forecast:[0,1,2,3].map(i=>forecast(s.p,i))}}
};
