import {measure} from './lab-data.js';
import {fmt,number,esc,pairs,chart,insight,paper,paperStyle,csv} from './lab-chart.js';
import {staticScene} from './tour-model.js';

const $=id=>document.getElementById(id);
const limit=60;
const goal=(labels,x,y)=>'Исследовать зависимость «'+labels[y]+'» от «'+labels[x]+'».';
const sources=['Стенд','Вручную','Исправлено','Условия менялись'];
function download(name,content,type){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}));
 a.download=name;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function restore(raw,count){
 const d=JSON.parse(raw);
 if(!d||!Array.isArray(d.rows)||d.rows.length>limit||
  ![d.x,d.y].every(i=>Number.isInteger(i)&&i>=0&&i<count)||d.x===d.y||
  ![d.goal,d.idea,d.notes,d.conclusion].every(t=>typeof t==='string'&&t.length<=2500)||
  !d.rows.every(r=>sources.includes(r.source)&&r.values.length===count&&r.values.every(v=>v===null||Number.isFinite(v))))return;
 return d
}
const btn=(op,text)=>'<button type="button" data-lab="'+op+'">'+text+'</button>';
const field=(key,label,hint)=>'<label>'+label+'<textarea id="lab-'+key+'" rows="2" maxlength="2500" placeholder="'+hint+'"></textarea></label>';
export function notebook(ask){
 const host=$('labBook'),cache=new Map();
 let current,state,stand,key,labels,plan,d,auto,editing,version=0;
 const read=()=>measure(stand,state);
 function mount(page,active,s,pilot){
  state=s;stand=active;
  if(pilot){host.hidden=true;host.replaceChildren();current=auto=null;return}
  host.hidden=false;
  if(current===page){
   if(auto&&(state.t<auto.last||state.finished)){stop();tell('Серия завершена.')}
   return
  }
  current=page;auto=null;version++;
  key='tyklab-lab-v1-'+page.id;
  const schema=read();({labels,plan}=schema);
  d=cache.get(key);
  if(!d)try{d=restore(localStorage.getItem(key),labels.length)}catch{}
  d??=fresh(schema.axes);
  const timed=labels.includes('Время, с')||stand.id==='tour'&&!staticScene(s.n);
  host.innerHTML='<div class="labBar"><button id="labToggle" aria-expanded="false" aria-controls="labBody" data-lab="toggle"><span class="labIcon">▤</span><span>Лабораторная работа<small id="labCount"></small></span><span class="labChevron">⌄</span></button>'+btn('take','＋ Замер')+'</div>'+
   '<div id="labFlash" role="status"></div><div id="labBody" hidden>'+
   '<div class="labSection"><div class="labHeading"><b>01</b> План опыта</div><p>'+esc(plan)+'</p>'+
   field('goal','Цель','Что я хочу проверить?')+field('idea','Гипотеза','Если я изменю …, то …')+'</div>'+
   '<div class="labSection"><div class="labHeading"><b>02</b> Измерения</div>'+
   '<div class="labTools">'+btn('take','Записать замер')+btn('manual','Ввести вручную')+(timed?btn('auto','Снять серию'):'')+btn('back','К установке ↑')+'</div>'+
   '<p id="labNotice" role="status"></p><div id="labEntry" hidden></div><div id="labGrid"></div>'+
   '<p>Значения со стенда рассчитаны моделью. Прочерк означает, что значения пока нет.</p>'+
   field('notes','Ход работы и наблюдения','Что менялось, а что оставалось постоянным?')+'</div>'+
   '<div class="labSection" id="labPlot"><div class="labHeading"><b>03</b> График</div><div class="labAxes">'+['x','y'].map(k=>'<label>'+k.toUpperCase()+'<select id="lab-'+k+'">'+labels.map((l,i)=>'<option value="'+i+'">'+esc(l)+'</option>').join('')+'</select></label>').join('')+'</div>'+
   '<label class="labLine"><input type="checkbox" id="lab-line"> Соединить точки по возрастанию X</label><div id="labDrawing"></div>'+
   '<div class="labCoach"><div class="labHeading"><span class="avatar"></span>Вектор</div><p id="labInsight"></p>'+
   '<div class="labTools">'+btn('help','Помоги с выводом')+btn('plan','Что дальше?')+'</div>'+
   '<p>Для разбора с ИИ отправлю вопрос, названия величин и числа из таблицы. Текст отчёта останется здесь.</p>'+
   '<div class="labQuestion"><input id="labQ" maxlength="500" aria-label="Вопрос Вектору по таблице" placeholder="Почему точки так легли?">'+btn('query','Спросить')+'</div><p id="labReply" role="status"></p></div></div>'+
   '<div class="labSection"><div class="labHeading"><b>04</b> Отчёт</div>'+field('conclusion','Мой вывод','Что показал опыт? Подтверди вывод числами. Совпал ли он с гипотезой?')+
   '<div class="labTools">'+btn('html','Скачать отчёт')+btn('print','Печать / PDF')+btn('csv','Таблица CSV')+'</div><p id="labSave"></p><p id="labCheck" role="status"></p>'+btn('clear','Новая работа')+'</div></div>';
  for(const k of ['goal','idea','notes','conclusion']){
   const el=$('lab-'+k);el.value=d[k];el.oninput=()=>{d[k]=el.value;save()}
  }
  for(const k of ['x','y'])$('lab-'+k).onchange=e=>{
   const follow=d.goal===goal(labels,d.x,d.y),other=k==='x'?'y':'x',i=+e.target.value;
   if(d[other]===i)d[other]=d[k];d[k]=i;
   if(follow)$('lab-goal').value=d.goal=goal(labels,d.x,d.y);
   tell('');update()
  };
  $('lab-line').onchange=e=>{d.line=e.target.checked;update()};
  $('labQ').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)query()};
  render();if(cache.has(key)||d.rows.length||d.idea||d.notes||d.conclusion)save()
 }
 function fresh([x,y]=[0,1]){return {rows:[],x,y,line:false,goal:goal(labels,x,y),idea:'',notes:'',conclusion:''}}
 function save(){
  cache.set(key,d);
  try{localStorage.setItem(key,JSON.stringify(d));$('labSave').textContent='Черновик сохранён в этом браузере. Отчёт скачивается в HTML и открывается без интернета.'}
  catch{$('labSave').textContent='Хранилище недоступно. Скачай отчёт до закрытия страницы.'}
  check()
 }
 function check(){
  const todo=[];
  if(!d.goal.trim())todo.push('укажи цель');
  if(pairs(d).length<2)todo.push('собери хотя бы две точки');
  if(!d.conclusion.trim())todo.push('добавь вывод');
  $('labCheck').textContent=todo.length?'Для полного отчёта '+todo.join(', ')+'.':'В отчёте есть цель, таблица, график и вывод.';
  for(const op of ['csv','html','print'])host.querySelector('[data-lab="'+op+'"]').disabled=!d.rows.length
 }
 function render(){
  const n=d.rows.length;
  $('labCount').textContent=n?'Замеры · '+n+' из '+limit:'Таблица, график и отчёт';
  $('lab-x').value=d.x;$('lab-y').value=d.y;$('lab-line').checked=d.line;
  const grid=$('labGrid'),left=grid.scrollLeft;
  grid.innerHTML=n?'<table aria-label="Таблица измерений"><thead><tr><th>№</th>'+labels.map(l=>'<th>'+esc(l)+'</th>').join('')+'<th>Источник</th><th>Строка</th></tr></thead><tbody>'+
   d.rows.map((r,i)=>'<tr><th><button data-lab="edit" aria-label="Изменить строку '+(i+1)+'">'+(i+1)+' ✎</button></th>'+r.values.map(v=>'<td>'+fmt(v)+'</td>').join('')+'<td>'+r.source+'</td><td>'+btn('remove','Удалить')+'</td></tr>').join('')+'</tbody></table>':
   '<p class="labEmpty">Нажми «Записать замер», чтобы перенести показания в таблицу.</p>';
  grid.scrollLeft=left;
  $('labDrawing').innerHTML=chart(d,labels);
  $('labInsight').textContent=insight(d,labels);$('labReply').textContent='';
  $('labSave').textContent='Черновик сохраняется в этом браузере. Скачай HTML, чтобы открыть отчёт без интернета.';
  check()
 }
 function update(){version++;render();save()}
 function tell(text){$('labFlash').textContent=$('labNotice').textContent=text;return text}
 function open(on=true){
  $('labBody').hidden=!on;$('labToggle').setAttribute('aria-expanded',on)
 }
 function take(){
  if(!current)return;
  if(state.pending)return tell('Параметры уже изменились. Запусти новый бросок перед замером.');
  if(d.rows.length>=limit){stop();return tell('В таблице 60 строк. Скачай отчёт или удали лишнюю строку.')}
  const {values}=read();
  if(stand.id==='optics'&&values[0]==null)return tell('Направь луч на выбранный прибор, чтобы записать углы.');
  const mixed=state.mixed||(['feather','free-fall'].includes(stand.id)&&state.changed);
  d.rows.push({values,source:mixed?'Условия менялись':'Стенд'});update();
  const grid=$('labGrid');grid.scrollTop=grid.scrollHeight;
  return tell('Замер №'+d.rows.length+' · '+[d.x,d.y].map(i=>labels[i]+' = '+fmt(values[i])).join(' · ')+(mixed?' · Условия менялись':''))
 }
 function stop(){
  auto=null;
  const b=host.querySelector('[data-lab="auto"]');if(b)b.textContent='Снять серию'
 }
 function series(){
  if(auto){stop();return tell('Запись серии остановлена.')}
  if(state.finished||state.pending)return tell('Сначала запусти новый опыт.');
  if(d.rows.length>=limit)return take();
  const step=state.n===80?450:state.n===115?10:stand.id==='free-fall'?.1:.25;
  if(!d.rows.length&&d.x===0&&d.y===1&&d.goal===goal(labels,0,1)){
   const y={pendulum:7,hooke:0,'free-fall':5,feather:8,newton:state.p.mode==='acceleration'?5:1}[stand.id]??
    ({8:2,9:3,15:1,19:1,24:1,89:1,93:3}[state.n]);
   const x=labels.indexOf('Время, с');
   if(x>=0&&y!=null&&y!==x){d.x=x;d.y=y;$('lab-goal').value=d.goal=goal(labels,x,y)}
  }
  if(d.rows.length===limit-1)return take();
  auto={step,last:state.t,left:9};
  host.querySelector('[data-lab="auto"]').textContent='Остановить серию';
  take();
  return tell('Серия до 10 точек с шагом ≈ '+fmt(step)+' с опыта. '+(state.playing?'Запись идёт.':'Нажми пуск на установке.'))
 }
 function advance(dt){
  // Split a frame at the sampling time. The orbit and heater accelerate model time.
  const scale=state?.n===80?900:state?.n===115?10:1;
  while(auto&&dt>0){
   const part=Math.min(dt,Math.max(0,(auto.last+auto.step-state.t)/scale));
   if(part>0)stand.tick(state,part);
   dt-=part;
   tick();
   if(!state.playing||state.finished)return;
   if(!part)break
  }
  if(dt>0)stand.tick(state,dt)
 }
 function tick(){
  if(!auto)return;
  if(state.t<auto.last){stop();return tell('Опыт начат заново. Серия завершена.')}
  if(!state.finished&&state.t-auto.last<auto.step-1e-8)return;
  auto.last=state.t;auto.left--;
  const result=take();
  if(auto&&(!auto.left||state.finished||d.rows.length===limit)){stop();tell(result+' · Серия завершена.')}
 }
 function edit(i){
  stop();editing=i;
  const box=$('labEntry');box.hidden=false;
  box.innerHTML='<strong>'+(i<0?'Свой замер':'Строка №'+(i+1))+'</strong><div class="labFields">'+labels.map((l,j)=>'<label>'+esc(l)+'<input inputmode="decimal" maxlength="24" value="'+(d.rows[i]?.values[j]!=null?fmt(d.rows[i].values[j]):'')+'"></label>').join('')+'</div><div class="labTools">'+btn('commit','Сохранить строку')+btn('cancel','Отмена')+'</div>';
  box.querySelector('input').focus()
 }
 function commit(){
  const inputs=[...$('labEntry').querySelectorAll('input')],values=inputs.map(el=>number(el.value));
  const bad=values.findIndex(Number.isNaN);
  if(bad>=0){inputs[bad].focus();return tell('Нужно число с точкой или запятой. Можно оставить поле пустым.')}
  if(values.filter(Number.isFinite).length<2)return tell('Заполни хотя бы две величины.');
  if(editing<0&&d.rows.length>=limit)return tell('Достигнут предел в 60 строк.');
  d.rows[editing<0?d.rows.length:editing]={values,source:editing<0?'Вручную':'Исправлено'};
  $('labEntry').hidden=true;update();tell('Строка сохранена.')
 }
 function output(op){
  const date=new Date().toLocaleDateString('ru-RU'),file='TykLab-'+current.id+'-'+date;
  if(op==='csv')return download(file+'.csv',csv(d.rows,labels),'text/csv');
  const body=paper(d,labels,current.name,date);
  if(op==='html')return download(file+'.html','<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(current.name)+' · ТыкЛаб</title><style>'+paperStyle+'</style><body>'+body+'</body></html>','text/html');
  const page=document.createElement('div');page.id='labPrint';page.innerHTML='<style>'+paperStyle+'</style>'+body;
  document.body.append(page);window.print();page.remove()
 }
 function query(){
  const q=$('labQ').value.trim();
  if(!q){$('labQ').focus();return}
  if(!d.rows.length){$('labReply').textContent=plan;return}
  ask(q,false,null,true)
 }
 function guidance(q,explicit=false){
  if(!current)return;
  const local=d.rows.length?insight(d,labels)+' '+plan:plan+' До старта запиши гипотезу. Затем можешь попросить «Запиши замер».';
  if(!explicit&&/^(?:сними|запиши|запусти|начни) (?:автоматическую )?серию/i.test(q)){
   open();return {text:host.querySelector('[data-lab="auto"]')?(auto?'Серия уже записывается.':series()):'Здесь меняй настройки вручную и говори «Запиши замер» после каждого изменения.'}
  }
  if(!explicit&&stand.id==='pendulum'&&/^(?:покажи|построй).*график.*(?:квадрат.*период|период.*квадрат|период.*длин)/i.test(q)){
   const follow=d.goal===goal(labels,d.x,d.y);
   d.x=0;d.y=/квадрат/i.test(q)?2:1;
   if(follow)$('lab-goal').value=d.goal=goal(labels,d.x,d.y);
   tell('');update();open();$('labPlot').scrollIntoView();return {text:'По горизонтали длина, по вертикали '+(d.y===2?'квадрат периода':'период')+'. '+insight(d,labels)}
  }
  if(!explicit&&/^(?:вектор[,! ]+)?(?:запиши|записать|добавь|сними|сделай|зафиксируй) (?:текущи[ейя]+ )?(?:замер|измерени|показани|результат|точку|данные)/i.test(q))return {text:take()};
  if(!explicit&&/^(?:открой|покажи|построй|начни) (?:мне )?(?:лабораторн|таблиц|отч[её]т|график (?:по|из) (?:таблиц|замер|измерен))/i.test(q)){
   open();(/график/i.test(q)?$('labPlot'):host).scrollIntoView();return {text:local}
  }
  if(!explicit&&!/вывод[а-я]* (?:по|для)|помоги (?:с |сделать |написать |сформулировать )?вывод|мо[ие][мх]? (?:замер|измерен)|по (?:таблиц|замер|измерен)|лабораторн(?:ой|ую) работ/i.test(q))return;
  const id=version,reply=$('labReply');
  reply.textContent='Разбираю данные…';
  return {text:local,lab:d.rows.length?{name:current.name,labels,x:d.x,y:d.y,rows:d.rows.map(r=>r.values),sources:d.rows.map(r=>r.source)}:null,
   show(text){if(id!==version||!reply.isConnected)return false;reply.textContent=text;return true}}
 }
 host.onclick=e=>{
  const b=e.target.closest('button[data-lab]');if(!b)return;
  const i=b.closest('tr')?.sectionRowIndex,op=b.dataset.lab;
  switch(op){
  case 'toggle':open($('labBody').hidden);break;
  case 'back':document.querySelector('.instrument').scrollIntoView();break;
  case 'take':take();break;
  case 'auto':series();break;
  case 'manual':edit(-1);break;
  case 'edit':edit(i);break;
  case 'cancel':$('labEntry').hidden=true;break;
  case 'commit':commit();break;
  case 'remove':if(confirm('Удалить строку №'+(i+1)+'?')){stop();$('labEntry').hidden=true;d.rows.splice(i,1);update();tell('Строка удалена.')}break;
  case 'clear':if(confirm('Удалить замеры и текст этой работы? Скачанные файлы сохранятся.')){
   cache.delete(key);try{localStorage.removeItem(key)}catch{}
   const page=current;current=null;mount(page,stand,state,false);open();host.scrollIntoView()
  }break;
  case 'plan':$('labReply').textContent=plan;break;
  case 'help':$('labReply').textContent=insight(d,labels)+' Сформулируй своими словами, что ты менял, какие два числа это подтверждают и совпал ли результат с гипотезой.';break;
  case 'query':query();break;
  default:output(op)
  }
 };
 return {mount,take,recording:()=>!!auto,advance,guidance,leave(){current=auto=null;host.replaceChildren();version++}}
}
