import {tour,item} from './tour-data.js';
import {fields,fmt,staticScene,spatial,step,create,restart,observe,setValue,circuit,clamp} from './tour-model.js';
import {draw} from './tour-view.js';
import {progress} from './tour-progress.js';
import {task,record,inRoute} from './pilot.js';
const locked=s=>inRoute(s.n)&&s.pre==null;
const $=id=>document.getElementById(id);
const button=(op,label,i='',extra='')=>'<button type="button" data-op="'+op+'" data-i="'+i+'" '+extra+'>'+label+'</button>';
const config=s=>Object.entries(fields[s.n]).map(([k,f])=>{
 const name=f.label;
 return '<div class="tg-param"><label for="tg-'+k+'">'+name+' <output id="tg-out-'+k+'"></output></label>'+
 (f.choices?'<div role="group" aria-label="'+name+'" class="tg-row">'+f.choices.map((v,i)=>button('set',v,i,'data-key="'+k+'"')).join('')+'</div>':
 '<input type="range" id="tg-'+k+'" aria-label="'+name+'" data-k="'+k+'" min="'+f.min+'" max="'+f.max+'" step="'+f.step+'">')+'</div>'
}).join('');
const example={
 8:['Потяни с силой 14 Н',{pull:14}],9:['Уравняй ускорения',{mass:3,force:3}],11:['Подвесь 200 г',{load:2}],
 15:['Ускорь ленту',{belt:2}],16:['Отключи связь',{link:0}],19:['Откачай воздух',{air:0}],24:['Включи сцепку',{elastic:0}],
 39:['Собери цепь',{sockets:2,power:1}],40:['Переключи на параллельную',{parallel:1}],57:['Выключи красный',{red:0}],
 80:['Круговая орбита',{speed:7.06}],89:['Сделай лодку',{shape:1}],93:['Уравновесь водолаза',{squeeze:125}],
 101:['Освободи конец',{fixed:0}],103:['Включи противофазу',{phase:2}],115:['Поставь 800 Вт',{watts:800}]
};
function local(q,s){
 const d=item(s.n),[demo,params]=example[s.n],obs=observe(s),l=q.toLowerCase(),action={};
 s.help=true;
 if(locked(s))return {text:'Сначала выбери прогноз над установкой. Потом я помогу проверить догадку.',action:{}};
 if(q===demo){action.params=params;action.playing=!staticScene(s.n);if(s.n===80||s.finished)action.restart=true}
 else if(/сброс|заново|сначала/.test(l))action.restart=true;
 else if(/пауз|стой|стоп/.test(l))action.playing=false;
 else if(/замедл/.test(l))action.rate=.25;
 else if(/запус|пуск|старт|продолж/.test(l))action.playing=true;
 else if(/формул|расч[её]т/.test(l))action.theory=true;
 else if(/почему|объясни|как это/.test(l))return {text:d.why+' '+obs.equation,action};
 else{
  for(const [k,f] of Object.entries(fields[s.n])){
   const match=f.choices?.findIndex(c=>l===c.toLowerCase());
   if(match>=0){action.params={[k]:match};break}
   const value=l.match(/-?\d+(?:[.,]\d+)?/);
   if(value&&!f.choices&&l.includes(f.label.toLowerCase().split(' ')[0].slice(0,4)))action.params={[k]:Number(value[0].replace(',','.'))}
  }
 }
 return {text:action.params?'Проверь, что изменилось. '+d.text:action.theory?obs.equation:action.restart?'Начинаем с исходного положения.':action.rate?'Включаю замедление.':action.playing!=null?(action.playing?'Наблюдай за показаниями.':'Пауза. ')+obs.labels.join(' · '):'Сейчас '+obs.labels.join(' · ')+'. '+d.text+' Можешь попросить «'+demo+'» или «Объясни».',action}
}
function start(s){
 if(s.finished)restart(s);
 if(!s.t)s.trials=(s.trials||0)+1;
 s.playing=true
}
function change(s,k,v){
 if((s.n===24&&s.after||s.n===19&&s.finished||s.n===80&&s.t||s.n===115&&k==='ice'&&s.t)){
  s.note='Начальные условия меняются перед пуском. Нажми «Сначала». Замеры останутся в журнале.';return
 }
 if(s.n===16&&k==='link'&&!v)s.freeze=false;
 if(s.n===89&&k==='cargo'&&!s.p.shape){s.note='Сначала сделай из шара лодку.';return}
 setValue(s,k,v);s.changes=(s.changes||0)+1;
 if(s.n===39&&s.p.power&&s.p.sockets===2&&k==='probe')s.probes[v]=circuit(s.p).ia;
 if(staticScene(s.n))s.seen=true;
 if(s.n===93&&!s.playing)start(s);
 if(s.n===89&&s.playing&&!s.t)s.trials=(s.trials||0)+1
}
function keep(s){
 const obs=observe(s),settings=Object.entries(fields[s.n]).map(([k,f])=>f.label+' '+(f.choices?.[s.p[k]]??fmt(s.p[k])+' '+f.unit));
 const line=settings.join(' · ')+' → '+obs.labels.join(' · ')+(staticScene(s.n)?'':' · '+fmt(s.t)+' с')+(s.mixed?' · условия менялись':'');
 if(s.records.at(-1)!==line){
  s.records.push(line);if(s.records.length>6)s.records.shift();
  if(s.n===80&&s.path.length){s.traces.push({v:fmt(s.p.speed),points:s.path.slice()});if(s.traces.length>3)s.traces.shift()}
 }
 s.note='Записано. Сравни результаты в журнале.'
}
function act(s,op,i,k){
 s.note='';
 if(op==='set')change(s,k,i);
 if(op==='pre'&&s.pre==null){s.pre=i;s.note=''}
 if(op==='skip')s.skipped=true;
 if(op==='post'&&s.post==null)s.post=i;
 if(op==='ease'&&s.post!=null){s.ease=i;record(s)}
 if(op==='start'){if(s.playing)s.playing=false;else start(s)}
 if(op==='restart'){restart(s);s.seen=false;s.freeze=false}
 if(op==='rate')s.rate=s.rate===1?.25:s.rate===.25?.5:1;
 if(op==='view'){s.view3=!s.view3;s.az=.35;s.tilt=s.n===15?.62:.23}
 if(op==='save')keep(s);
 if(op==='clear'){s.records=[];s.traces=[]}
 if(op==='mark'){
  if(s.p.load>0&&s.p.load<4){if(!s.marks.includes(s.p.load*100))s.marks.push(s.p.load*100);s.note='Отметка нанесена.'}
  else s.note='Выбери известную гирю от 100 до 300 г.'
 }
 if(op==='weigh'){
  const value=Number($('tg-weight').value);
  if(s.p.load!==4||s.marks.length!==3)s.note='Сначала отметь три гири, затем выбери коробку.';
  else if(value>0){s.note=value===s.secret?'Точно! Коробка весит '+value+' г.':'Сравни соседние риски. Коробка весит '+s.secret+' г.';s.reveal=true;s.seen=true}
  else s.note='Введи массу в граммах.'
 }
 if(op==='orbit')change(s,'speed',7.06)
 if(op==='stopAt'){
  if(s.n===16&&!s.p.link){s.note='Сначала включи связь маятников.';return}
  s.freeze=!s.freeze;
  if(s.freeze&&s.n===24&&s.after){restart(s);start(s)}
  else if(s.freeze&&!s.playing)start(s)
 }
}
function bind(s,{$,refresh,paint,feedback}){
 const d=item(s.n),host=$('labStage');
 $('choose').hidden=true;$('hint').hidden=true;$('settingsTitle').textContent='Настройки установки';
 $('editorHead').innerHTML='<div class="tg-head"><a href="/pilot/">← Маршруты</a><span>'+d.grade+' класс · опыт '+d.n+'</span></div><h2>'+d.name+'</h2><p>'+d.text+'</p><div id="tg-predict"></div>';
 $('editorDock').innerHTML='<div id="tg-meter"></div><div class="tg-row">'+(!staticScene(s.n)?button('start','Пуск')+button('restart','Сначала')+button('rate','1×'):'')+
  (spatial(s.n)?button('view','Вид в 3D'):'')+(s.n===103?'<button id="listenWave" type="button" aria-pressed="false">Слушать 8 с</button>':'')+button('save','Записать замер')+'</div><div id="tg-note" role="status"></div><div class="tg-params">'+config(s)+'</div>'+
  (s.n===11?'<div class="tg-row">'+button('mark','Нанести риску')+'<input id="tg-weight" type="number" aria-label="Масса коробки, г" min="1" max="500" inputmode="numeric" placeholder="Масса, г">'+button('weigh','Проверить')+'</div>':'')+
  ([16,24].includes(s.n)?'<div class="tg-row">'+button('stopAt',s.n===24?'Стоп-кадр удара':'Поймать размах Б')+'</div>':'')+
  (s.n===80?'<div class="tg-row">'+button('orbit','Задать круговую скорость')+'</div>':'')+
  '<p id="tg-drag"></p>';
 $('controls').innerHTML='<div id="tg-check"></div><details id="tg-log"><summary>Журнал замеров</summary><div id="tg-lines"></div>'+button('clear','Очистить журнал')+'</details>';
 $('settingsTitle').textContent='Проверка и замеры';
 for(let id of ['editorHead','controls','editorDock'])$(id).onclick=e=>{
  const b=e.target.closest('button[data-op]');if(!b)return;
  act(s,b.dataset.op,Number(b.dataset.i),b.dataset.key);refresh()
 };
 $('editorDock').oninput=e=>{const el=e.target;if(el.dataset.k){s.note='';change(s,el.dataset.k,+el.value);refresh()}};
 let drag;
 function point(e){
  const r=host.getBoundingClientRect();return [(e.clientX-r.left)*720/r.width,(e.clientY-r.top)*376/r.height]
 }
 const field={57:'offset',93:'squeeze',101:'height',103:'pos'}[s.n];
 function position(){
  if(s.view3)return [s.az/(2*Math.PI), (s.tilt+.15)/1.37];
  if(!field)return [(s.ang+.35)/.7];
  const {min,max}=fields[s.n][field];
  return [(s.p[field]-min)/(max-min)]
 }
 function move(e){
  if(!drag||drag.id!==e.pointerId)return;
  const [x,y]=point(e);
  if(s.view3){s.az=drag.a+(x-drag.x)*.008;s.tilt=clamp(drag.b+(y-drag.y)*.009,-.15,1.22)}
  else if(s.n===57)change(s,'offset',x-360);
  else if(s.n===103)change(s,'pos',(x-360)/280);
  else if(s.n===93)change(s,'squeeze',100+Math.max(0,175-Math.abs(x-245)));
  else if(s.n===101)change(s,'height',(188-y)/9);
  else if([15,16].includes(s.n)){s.angle=clamp((x-(s.n===15?360:203))/180,-.35,.35);restart(s)}
  drag.cue?.(...position());
  paint()
 }
 host.onpointermove=move;
 function toggle(key,value){
  feedback.tap(key);
  change(s,key,value);
  refresh()
 }
 host.onpointerdown=e=>{
  if(e.button!==0||drag||locked(s))return;
  const [x,y]=point(e);
  if(!s.view3&&[39,40].includes(s.n)){
   if(s.n===40)return toggle('bulb',1-s.p.bulb);
   if(y<140&&Math.abs(x-342)<42)return toggle('sockets',s.p.sockets?0:1);
   if(y<140&&Math.abs(x-535)<42)return toggle('sockets',s.p.sockets===2?1:2);
   if(x>221&&x<293&&y<131)return toggle('power',1-s.p.power);
   return toggle('probe',x<295?0:x<530?1:2)
  }
  if(!s.view3&&s.n===57&&y>268){let i=Math.round((x-112)/248);if(i>=0&&i<3&&Math.abs(x-112-i*248)<48){let k=['red','green','blue'][i];return toggle(k,1-s.p[k])}}
  if(!s.view3&&![15,16,57,93,101,103].includes(s.n))return;
  if(!s.view3&&s.n===101)restart(s);
  drag={id:e.pointerId,x,y,a:s.az,b:s.tilt};host.setPointerCapture(e.pointerId);move(e);
  drag.cue=feedback.drag(...position())
 };
 host.onpointerup=host.onpointercancel=host.onlostpointercapture=e=>{
  if(!drag||drag.id!==e.pointerId)return;drag=null;
  if(!s.view3&&[15,16,101].includes(s.n)){restart(s);start(s)}
  refresh()
 }
}
function syncLive(s){
 const obs=observe(s);
 $('tg-meter').textContent=obs.labels.join('     ·     ')+(!staticScene(s.n)&&s.n!==80?'     ·     '+fmt(s.t,1)+' с':'');
 $('equations').textContent=obs.equation;
 for(const [k,f] of Object.entries(fields[s.n]))if(!f.choices){
  $('tg-'+k).value=s.p[k];$('tg-out-'+k).textContent=fmt(s.p[k])+' '+f.unit
 }
}
function quiz(s){
 const lock=locked(s);
 $('editorDock').inert=lock;
 $('theory').hidden=lock;
 $('editorDock').classList.toggle('tg-locked',lock);
 const top=$('tg-predict'),end=$('tg-check'),html=task(s);
 top.innerHTML=s.pre==null?html:'';
 end.innerHTML=s.pre!=null?html:'Сделай прогноз над установкой, чтобы перейти к задаче.';
}
function sync(s){
 const d=item(s.n);
 $('mechanics').href=['/mechanics/','/electricity/','/optics/','/space/','/fluids/','/waves/','/heat/'][d.hall];
 $('mechanics').textContent=['Механика','Электричество','Оптика','Космос','Жидкости и газы','Волны и звук','Тепло и вещество'][d.hall];
 for(let b of $('editorDock').querySelectorAll('button')){
  const {op,key,i}=b.dataset;
  if(op==='start')b.textContent=s.playing?'Пауза':s.finished?'Повторить':'Пуск';
  if(op==='view'){b.textContent=s.view3?'К схеме':'Вид в 3D';b.disabled=!!s.no3}
  if(op==='stopAt')b.setAttribute('aria-pressed',!!s.freeze);
  if(op==='rate')b.textContent=fmt(s.rate)+'×';
  if(op==='set')b.setAttribute('aria-pressed',+i===s.p[key])
 }
 const hint={15:'Потяни груз в сторону и отпусти.',16:'Потяни левый груз и отпусти.',39:'Коснись пустых гнёзд, ключа и контактов 1, 2, 3.',40:'Коснись схемы, чтобы снять или вернуть лампу Б.',57:'Веди ладонь по экрану или коснись прожектора.',93:'Сдвинь палец от края к центру бутылки.',101:'Потяни край вверх или вниз и отпусти.',103:'Веди микрофон вдоль оси. При прослушивании слышен сигнал в этой точке. В минимуме он может исчезнуть.'};
 $('tg-drag').textContent=s.view3?'Поверни установку пальцем. Для измерений вернись к схеме.':hint[s.n]||'';
 $('touchGuide').textContent=$('tg-drag').textContent;$('touchGuide').hidden=!$('tg-drag').textContent||locked(s);
 $('labStage').style.pointerEvents='auto';$('labStage').style.touchAction=s.view3||hint[s.n]?'none':'pan-y';
 $('labStage').setAttribute('aria-label',d.name+'. '+d.text);
 $('tg-note').textContent=s.no3?'WebGL 2 недоступен. Открыта схема.':s.note||'';
 $('tg-lines').innerHTML=s.records.map((r,i)=>'<p>'+(i+1)+'. '+r+'</p>').join('')||'Запиши два замера при разных условиях.';
 if(s.records.length&&s.recordCount!==s.records.length)$('tg-log').open=true;s.recordCount=s.records.length;
 syncLive(s);quiz(s)
}
export const tourStand={
 id:'tour',name:'Маршрут',editor:true,icon:'sparkles',grades:[7,8,9],halls:[0],
 create:()=>({bank:new Map()}),
 open(s,mode){
  const bank=s.bank;if(s.n){const {bank:_,...state}=s;bank.set(s.n,state)}
  for(const k of Object.keys(s))if(k!=='bank')delete s[k];
  const d=tour.find(t=>t.mode===mode);Object.assign(s,bank.get(d.n)||create(d.n));s.playing=false;
 },
 capture:()=>({}),tick(s,dt){
  if(!s.freeze)return step(s,dt);
  for(let i=0;i<24;i++){
   const prev=s.w;
   step(s,dt/24);
   if(s.n===24&&s.after||s.n===16&&Math.abs(s.ang2)>.12&&prev*s.w<0||s.finished){
    s.freeze=false;s.playing=false;keep(s);sync(s);break
   }
  }
 },bind,sync,local,
 paint(s,c){
  draw(s,c);
  if(!s.seen&&s.t>.1){s.seen=true;quiz(s)}
  if(inRoute(s.n)&&!locked(s)&&s.post==null){
   const [count,total,hint]=progress(s);
   if(s.done!==count){s.done=count;quiz(s)}
   const msg=count>=total||s.skipped?'Теперь ответь на вопрос под установкой ↓':count+' / '+total+' · '+hint;
   if(!s.note&&$('tg-note').textContent!==msg)$('tg-note').textContent=msg
  }
  if(s.n===115||!s.lastSync||performance.now()-s.lastSync>70||!s.playing){syncLive(s);s.lastSync=performance.now()}
  if((s.finished||s.plateau)&&!s.logged&&[19,80,24,115].includes(s.n)){keep(s);s.logged=true;sync(s)}
 },
 restart(s){
  const {bank,n,pre,post,ease,help,records,events,trials,changes,skipped}=s;
  for(let k of Object.keys(s))delete s[k];
  Object.assign(s,create(n),{bank,pre,post,ease,help,records,events,trials,changes,skipped})
 },
 guide(s){
  const d=item(s.n),options=[example[s.n][0],'Покажи формулу','Объясни'];
  return {key:d.mode,hello:d.text,prompt:'Спроси про опыт «'+d.name+'»',quick:[options,options]}
 },
 apply(s,a){
  if(a.reset)this.restart(s);if(a.restart||s.finished&&a.playing)restart(s);
  for(let [k,v] of Object.entries(a.params||{}))if(Object.hasOwn(fields[s.n],k))change(s,k,v);
  if(a.playing&&!staticScene(s.n))start(s);
  if(staticScene(s.n))delete a.playing;
  if(a.params)return observe(s).labels.join(' · ')
 },
 snapshot(s){const d=item(s.n);return {number:s.n,title:d.name,experiment:d.text,principle:d.why,controls:fields[s.n],values:s.p,measurements:observe(s),finished:s.finished}}
}
