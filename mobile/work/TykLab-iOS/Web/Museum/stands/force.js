import {laws,limits,gravity,equilibrium,create,restart,changeForce,advance,forces} from './force-model.js';
import {localForce,lessons} from './force-agent.js';
import {drawForce} from './force-view.js';
import {screen} from './pages.js';
import {fmt} from './image-model.js';
const tasks={
 inertia:['Что будет со скоростью 3 м/с без трения и тяги?',['Сохранится','Упадёт до нуля'],0,'Сила нужна для изменения скорости. Горизонтальные силы здесь равны нулю.',{drag:0,thrust:0,initial:3,compare:false}],
 acceleration:['Тяга 4 Н. Кто быстрее наберёт скорость?',['А · 1 кг','Б · 2 кг','Одинаково'],0,'Ускорения 4 и 2 м/с². Сравни наклоны линий на графике.',{mass:1,massB:2,thrust:4,drag:0,initial:0,compare:true}],
 interaction:['Кто при толчке действует с большей силой?',['А · 1 кг','Б · 2 кг','Силы равны'],2,'Каждая тележка действует на другую с силой 4 Н. Скорости разные из-за разницы масс.',{mass:1,massB:2,thrust:4}],
 spring:['Груз увеличили с 200 до 400 г. Что станет с удлинением в равновесии?',['Не изменится','Удвоится','Утроится'],1,'При той же жёсткости удлинение выросло с 4,905 до 9,81 см. Две зелёные точки лежат на одной прямой.',{load:.4,stiffness:40,world:'earth',mark:true}]
};
const button=(k,t)=>'<button data-op="'+k+'">'+t+'</button>';
const slider=(key,title,step)=>'<label class="imgSlider"><span>'+title+' <output id="out-'+key+'"></output></span><input aria-label="'+title+'" type="range" min="'+limits[key][0]+'" max="'+limits[key][1]+'" step="'+step+'" data-field="'+key+'"></label>';
const principles={
 inertia:'В инерциальной системе отсчёта тело сохраняет скорость, если сумма сил равна нулю. Проверь это с трением и без него.',
 acceleration:'Ускорение равно сумме сил, делённой на массу. Убери тягу во время движения и проследи за наклоном графика скорости.',
 interaction:'Тележки действуют друг на друга с равными по модулю и противоположными силами. Каждая сила приложена к своей тележке.',
 spring:'В пределах упругой деформации сила упругости пропорциональна удлинению и направлена против смещения. Меняй груз и отмечай точки равновесия.'
};
function ui(s,$){
 const p=s.p,mode=p.mode,spring=mode==='spring',pair=mode==='interaction';
 const tabs=spring?'<strong>Лаборатория пружин</strong>':Object.entries(laws).map(([m,t])=>'<a href="'+screen('newton',m).path+'" data-law="'+m+'" '+(m===mode?'aria-current="page"':'')+'>'+t+'</a>').join('');
 $('editorHead').innerHTML='<div class="forceTabs">'+tabs+'</div><div id="forceData"></div>';
 $('editorDock').innerHTML='<div class="imgGroup playForce">'+button('play','Пуск')+button('restart','Сначала')+button('rate','1×')+
 (spring?button('stretch','Оттянуть')+button('settle','Равновесие')+button('mark','Отметить точку'):pair?button('slow','Медленный толчок'):button('coast','Убрать тягу'))+
 '</div><p id="forceHint"></p>';
 const settings=spring?slider('load','Масса груза',.05)+slider('stiffness','Жёсткость',5):
 slider('thrust',pair?'Сила толчка':'Тяга',.5)+slider('mass','Масса А',.5)+slider('massB','Масса Б',.5)+
 (pair?'':slider('drag','Трение',.5)+slider('initial','Скорость на старте',.5));
 const [question,answers]=tasks[mode];
 $('controls').innerHTML='<p class="forcePrinciple">'+principles[mode]+'</p><div class="imgParams">'+settings+'</div><div class="imgGroup">'+
 (spring?button('earth','Земля')+button('moon','Луна')+button('mars','Марс')+button('saturn','Сатурн')+button('jupiter','Юпитер')+button('damping','Затухание')+button('clear','Стереть точки'):pair?'':button('compare','Две тележки'))+'</div>'+
 '<section class="forceTask"><strong>Проверь себя</strong><p>'+question+'</p><div class="imgGroup">'+answers.map((a,i)=>button('guess'+i,a)).join('')+'</div><p id="forceFeedback" aria-live="polite"></p></section>'+
 '<a class="imLink" href="'+(spring?'/mechanics/newton/':'/mechanics/hooke/')+'">'+(spring?'К законам Ньютона':'К закону Гука')+' ↗</a>';
 s.lastMode=mode
}
function values(s){
 const p=s.p;
 if(p.mode==='spring'){
  const mg=p.load*gravity[p.world],elastic=-p.stiffness*s.x;
  return {x:s.x,v:s.v,mg,elastic,equilibrium:equilibrium(p)}
 }
 return s.carts.map((c,i)=>({...c,...forces(s,i)}))
}
function summary(s){
 const m=values(s);
 if(s.p.mode==='spring')return 'Удлинение в равновесии '+fmt(m.equilibrium*100,2)+' см · mg = '+fmt(m.mg,3)+' Н';
 return m.slice(0,s.p.compare||s.p.mode==='interaction'?2:1).map((a,i)=>(i?'Б':'А')+' · '+fmt(a.net)+' Н · '+fmt(a.a)+' м/с²').join('\n')
}
function calculate(s){
 const p=s.p,m=values(s);
 const box=(head,lines)=>'<div class="calc blue"><strong>'+head+'</strong>'+lines.map(l=>'<div class="formula">'+l+'</div>').join('')+'</div>';
 if(p.mode==='spring')return box('Вниз — положительное направление',[
  'Fтяж = mg = '+fmt(p.load)+' × '+fmt(gravity[p.world])+' = <b>'+fmt(m.mg,3)+' Н</b>',
  'Fупр = −kx = −'+fmt(p.stiffness)+' × ('+fmt(s.x,5)+') ≈ <b>'+fmt(m.elastic,3)+' Н</b>',
  'x₀ = mg / k = '+fmt(m.mg,3)+' / '+fmt(p.stiffness)+' ≈ <b>'+fmt(m.equilibrium*100,2)+' см</b>'])+
  '<p>Зелёный пунктир — равновесие. Прямая на графике показывает закон Гука для модулей. Наклон задаёт жёсткость. Идеальная пружина закреплена с обоих концов, её масса не учитывается. При затухании действует ещё сопротивление, пропорциональное скорости.</p>';
 return m.slice(0,p.compare||p.mode==='interaction'?2:1).map((a,i)=>box('Тележка '+(i?'Б':'А'),[
  'ΣF = '+fmt(a.thrust)+' − '+fmt(a.drag)+' = <b>'+fmt(a.net)+' Н</b>',
  'a = ΣF / m = '+fmt(a.net)+' / '+fmt(a.m)+' = <b>'+fmt(a.a,3)+' м/с²</b>',
  'v = '+fmt(a.v,3)+' м/с · x = '+fmt(a.x,3)+' м'])).join('')+
  '<p>Вправо — положительное направление. Сила тяжести и реакция опоры уравновешены. '+(p.mode==='interaction'?'Первые 0,6 с силы взаимодействия равны по модулю и противоположны. Дальше тележки движутся свободно.':'На старте трение покоя не превышает тягу. При движении тормозящая сила постоянна. Масштаб дорожки меняется, смотри на деления.')+'</p>'
}
function paint(s,c,$){
 const p=s.p,m=values(s),spring=p.mode==='spring';
 drawForce(s,c);
 const stable=v=>v.toFixed(2).replace('.',',');
 const out=spring?['x = '+fmt(s.x*100,2)+' см','Fупр = '+fmt(m.elastic,2)+' Н','mg = '+fmt(m.mg,2)+' Н']:
 m.slice(0,p.compare||p.mode==='interaction'?2:1).map((v,i)=>(i?'Б':'А')+' · '+stable(v.v)+' м/с · '+stable(v.a)+' м/с²');
 $('forceData').innerHTML=out.map(t=>'<span>'+t+'</span>').join('');
 $('editorDock').querySelector('[data-op=play]').textContent=s.playing?'Пауза':s.finished?'Повторить':'Пуск';
 $('editorDock').querySelector('[data-op=rate]').textContent=fmt(s.rate)+'×';
 $('forceHint').textContent=spring?'Синяя стрелка — упругость, красная — тяжесть. '+(p.load?'Потяни груз.':'Добавь груз.')+' Точек на графике · '+s.points.length:
 't = '+fmt(s.t,1)+' с · '+(p.mode==='interaction'?(s.t<.6?'А ← '+fmt(p.thrust)+' Н  ·  '+fmt(p.thrust)+' Н → Б':'Толчок завершён. Силы равны нулю.'):p.mode==='acceleration'?'А · a = '+fmt(m[0].net)+' Н / '+fmt(p.mass)+' кг = '+fmt(m[0].a)+' м/с²':'ΣF = '+fmt(m[0].net)+' Н · '+(m[0].a?'Скорость меняется':'Скорость постоянна'));
 if($('theory').open)$('equations').innerHTML=calculate(s)
}
function sync(s,$){
 const p=s.p;
 if(s.lastMode!==p.mode)ui(s,$);
 const coast=$('editorDock').querySelector('[data-op=coast]');
 if(coast)coast.textContent=p.thrust?'Убрать тягу':p.mode==='inertia'?(p.drag?'Убрать трение':'Добавить трение'):'Вернуть тягу';
 for(const input of $('controls').querySelectorAll('[data-field]')){
  const k=input.dataset.field;input.value=p[k];
  input.closest('label').hidden=k==='massB'&&!p.compare&&p.mode!=='interaction';
  $('out-'+k).textContent=fmt(p[k])+' '+({thrust:'Н',drag:'Н',initial:'м/с',stiffness:'Н/м'}[k]||'кг')
 }
 for(const b of $('controls').querySelectorAll('[data-op]')){
  const k=b.dataset.op;
  if(['damping','compare'].includes(k)||Object.hasOwn(gravity,k))b.setAttribute('aria-pressed',k===p.world||p[k]===true)
 }
 $('forceFeedback').textContent=s.guess==null?'':(s.guess===tasks[p.mode][2]?'Верно! ':'Посмотри на опыт. ')+tasks[p.mode][3];
 $('equations').innerHTML=calculate(s);
 $('labStage').setAttribute('aria-label',summary(s))
}
function bind(s,{$,refresh,feedback}){
 $('settingsTitle').textContent='Условия опыта';$('choose').hidden=true;$('hint').hidden=true;
 s.lastMode='';
 const host=$('labStage');
 function click(e){
  const b=e.target.closest('[data-op],[data-law]');if(!b||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
  e.preventDefault();
  const {law,op:k}=b.dataset,p=s.p;
  if(k&&!k.startsWith('guess')&& !['play','rate','restart'].includes(k))s.guess=null;
  if(law){changeForce(s,{mode:law});s.rate=1}
  else if(k==='play'){
   if(s.finished)restart(s);
   if(p.mode==='spring'&&!s.playing&&s.v===0&&Math.abs(s.x-equilibrium(p))<.0001)changeForce(s,{stretch:true});
   else s.playing=!s.playing
  }else if(k==='restart')restart(s);
  else if(k==='rate')s.rate=({1:.5,.5:.25,.25:2,2:1})[s.rate];
  else if(k==='slow'){restart(s);s.rate=.25;s.playing=true}
  else if(k==='coast')changeForce(s,p.thrust?{thrust:0}:p.mode==='inertia'?{drag:p.drag?0:1}:{thrust:4});
  else if(k==='clear')s.points=[];
  else if(k.startsWith('guess')){
   if(p.mode==='spring'){s.points=[];changeForce(s,{load:.2,stiffness:40,world:'earth',mark:true})}
   changeForce(s,tasks[p.mode][4]);restart(s);s.rate=p.mode==='interaction'?.25:1;s.playing=p.mode!=='spring';s.guess=+k.slice(-1)
  }else if(Object.hasOwn(gravity,k))changeForce(s,{world:k});
  else changeForce(s,{[k]:!p[k]});
  refresh()
 }
 for(const id of ['editorHead','controls','editorDock'])$(id).onclick=click;
 $('controls').oninput=e=>{
  const k=e.target.dataset.field;if(!k)return;
  changeForce(s,{[k]:+e.target.value});s.guess=null;refresh()
 };
 if(s.p.mode!=='spring')return;
 host.style.touchAction='none';host.style.cursor='ns-resize';
 let drag;
 host.onpointerdown=e=>{
  const r=host.getBoundingClientRect(),a=s.springHit;
  if(drag||e.button!==0||!a||!s.p.load||Math.abs(e.clientX-r.left-a.x)>45||Math.abs(e.clientY-r.top-a.y-18)>40)return;
  drag={id:e.pointerId,y:e.clientY,x:s.x,scale:a.scale,cue:feedback.range(s.x,0,equilibrium(s.p)+.3)};host.setPointerCapture(e.pointerId);s.playing=false;refresh()
 };
 host.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  s.x=Math.max(0,Math.min(equilibrium(s.p)+.3,drag.x+(e.clientY-drag.y)/drag.scale));s.v=0;drag.cue(s.x);refresh()
 };
 host.onpointerup=host.onpointercancel=host.onlostpointercapture=e=>{
  if(drag?.id!==e.pointerId)return;
  drag=null;s.playing=true;refresh()
 }
}
function make(kind,name,mode){
 return {id:kind,name,editor:true,halls:[0],grades:[7,9],icon:kind==='hooke'?'spline':'move-up-right',tags:name,tagline:name,
  create:()=>create(mode),capture:s=>({p:s.p}),open(s,mode,query,visit){
   if(visit){s.p=visit.p;restart(s);s.points=[];s.guess=null}
   else if(mode!==s.p.mode)Object.assign(s,create(mode))
  },
  guide(s){
   const [hello,prompt,items]=lessons[s.p.mode],q=[...items,'Покажи формулы'];
   return {key:s.p.mode,hello,prompt,quick:[q,q]}
  },
  restart(s){Object.assign(s,create(s.p.mode))},bind,sync,paint,tick:advance,
  apply(s,a){
   try{
    if(a.reset)this.restart(s);
    if(a.mechanics){changeForce(s,a.mechanics);s.guess=null}
    if(a.restart||s.finished&&a.playing)restart(s);
    return a.mechanics||a.restart?summary(s):''
   }catch{return 'Параметр за пределами шкалы. Проверь значения.'}
  },
  local:localForce,snapshot(s){return {settings:s.p,measurements:values(s),finished:s.finished,points:s.points}}
 }
}
export const newton=make('newton','Законы Ньютона','inertia'),hooke=make('hooke','Закон Гука','spring');
