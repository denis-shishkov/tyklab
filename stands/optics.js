import {screen} from './pages.js';
import {W,H,kindNames,palette,colors,presets,preset,angle,objectAt,trace,localPoint,fits,editScene,rad} from './optics-model.js';
import {drawBench} from './optics-view.js';
import {localOptics} from './optics-agent.js';
const fmt=(n,d=1)=>Number(n.toFixed(d)).toString().replace('.',',');
const title=p=>kindNames[p.type]+(p.id?' №'+p.id:'');
const key='tyklab.optics.1';
const copy=o=>JSON.parse(JSON.stringify(o));
const icon=name=>'<i data-lucide="'+name+'"></i>';
function remember(s,prev,mode=s.mode){
 if(s.mode===mode&&JSON.stringify(s.scene)===JSON.stringify(prev))return;
 if(prev){s.undo.push({scene:prev,mode});if(s.undo.length>35)s.undo.shift()}
 try{localStorage.setItem(key,JSON.stringify({...s.scene,mode:s.mode}))}catch{}
}
function restore(){
 try{
  const {source,items,selected,color,count,normals,grid}=JSON.parse(localStorage.getItem(key));
  const edits=[{id:0,x:source.x,y:source.y,angle:source.angle}];
  for(const {id,type,...attrs} of items)edits.push({add:type,...attrs});
  return editScene(preset('empty'),{edits,color,count,normals,grid,select:Math.max(0,items.findIndex(o=>o.id===selected)+1)})
 }catch{return preset('spectrum')}
}
function change(s,op){
 const prev=s.scene,mode=s.mode;
 if(op.undo){
  if(!s.undo.length)throw Error('undo');
  Object.assign(s,s.undo.pop());remember(s,null);
 }else{
  s.scene=editScene(prev,op);if(op.preset)s.mode=op.preset;remember(s,prev,mode)
 }
}
function problem(e){
 return e.message==='space'?'Недостаточно места. Раздвинь приборы или отступи от края стола.':e.message==='undo'?'Пока нечего отменять.':e.message==='missing'?'Такого прибора на столе нет.':'Не удалось применить эту настройку. Проверь номер прибора и значения.'
}
function readings(s){
 const q=s.scene.selected;
 const order=s.paths.slice().sort((a,b)=>Math.abs(a.nm-535)-Math.abs(b.nm-535));
 const main=order.find(p=>p.legs.some(l=>l.event?.id===q))||order[0];
 return main.legs.filter(l=>l.event).map(l=>{
  const {normal,...data}=l.event;return {...data,nm:main.nm}
 })
}
function equations(s){
 const scene=s.scene,p=objectAt(scene,scene.selected),values=readings(s);
 const relevant=values.filter(e=>!p.id||p.id===e.id);
 let html='<p>Стол 100 × 64 см. Большая клетка — 10 см. Углы падения и отражения отсчитываются от перпендикуляра к поверхности. '+(scene.color==='white'?'Белый источник представлен семью длинами волн. ':'')+'</p>';
 if(!relevant.length)return html+'<p>Луч проходит мимо '+(p.id?'выбранного прибора':'приборов')+'. Перетащи прибор на светящуюся линию.</p>';
 for(const e of relevant.slice(0,6)){
  const obj=objectAt(scene,e.id),a=fmt(e.incidence,2),b=fmt(e.exit,2);
  html+='<div class="calc blue"><strong>'+title(obj)+' · '+e.nm+' нм</strong>';
  if(e.kind==='lens'){
   html+='<div class="formula">D = 1 / f = 1 / ('+fmt(obj.f/100,4)+') ≈ <b>'+fmt(100/obj.f,2)+' дптр</b></div>'+
    '<div class="formula">tg β = tg α − h / f ≈ '+fmt(e.slope,3)+' − ('+fmt(e.h,2)+') / ('+fmt(obj.f)+') ≈ <b>'+fmt(e.exitSlope,3)+'</b></div>Модель тонкой линзы для малых углов. h — смещение от центра в см, α и β — углы к оси со знаком. Сила линзы считается по f в метрах.'
  }else if(e.kind==='prism'){
   html+='<div class="formula">n₁ sin α = n₂ sin β</div><div class="formula">β = arcsin('+fmt(e.n1,4)+' × sin '+a+'° / '+fmt(e.n2,4)+') ≈ <b>'+b+'°</b></div>Показатель преломления стекла зависит от цвета. На ползунке указано значение при 550 нм.'
  }else{
   if(e.kind==='tir')html+='<p>Полное внутреннее отражение</p><div class="formula">αкр = arcsin(n₂ / n₁) = arcsin(1 / '+fmt(e.n1,4)+') ≈ <b>'+fmt(Math.asin(1/e.n1)/rad,2)+'°</b></div>';
   html+='<div class="formula">Угол отражения β = α = <b>'+a+'°</b></div>'
  }
  html+='</div>'
 }
 return html+'<p>Показаны первые пересечения одного луча с выбранным прибором. Зеркала отражают с двух сторон. Учитываем геометрический ход лучей без потерь яркости, дифракции и частичных отражений. Для замкнутого пути показываем до 36 участков.</p>'
}
function toolbar(){
 return `<div class="optTools">
 <button data-add="mirror"><span class="opticSymbol mirror"></span>Зеркало</button>
 <button data-add="lens"><span class="opticSymbol lens"></span>Линза</button>
 <button data-add="prism"><span class="opticSymbol prism"></span>Призма</button>
 <button id="undoOpt" title="Отменить действие" aria-label="Отменить действие">${icon('undo-2')}</button>
 <button id="deleteOpt" title="Удалить прибор" aria-label="Удалить прибор">${icon('trash-2')}</button>
 </div>
 <div class="optRotate"><select id="device" aria-label="Выбрать прибор"></select><button id="less" aria-label="Повернуть влево">−</button><input id="rotation" aria-label="Угол поворота" type="range" min="-180" max="180" step="1"><button id="more" aria-label="Повернуть вправо">+</button><output id="outAngle"></output></div>
 <div id="optNotice" role="status" hidden></div>`
}
function controls(){
 return `<div class="optProps">
 <label id="focalRow">Фокус <output id="outFocal"></output><input id="focal" type="range" min="8" max="60" step="1"></label>
 <button id="lensType" class="world"></button>
 <label id="indexRow">Показатель преломления <output id="outIndex"></output><input type="range" id="glassIndex" min="1.3" max="1.8" step=".01"></label>
 </div>
 <div class="optLine"><button id="source" class="world">${icon('flashlight')} Источник</button>
 <div id="swatches">${Object.entries(colors).map(([k,v])=>`<button title="${v}" aria-label="${v}" data-color="${k}" style="--swatch:${palette[k]}"></button>`).join('')}</div>
 <select id="count" aria-label="Число лучей"><option value="1">1 луч</option><option value="3">3 луча</option><option value="5">5 лучей</option><option value="7">7 лучей</option></select></div>
 <div class="optLine"><button id="normals" class="world">${icon('ruler')} Нормали</button><button id="grid" class="world">${icon('grid-2x2')} Сетка</button><button id="clearBench" class="reset">Очистить стол</button></div>
 <p class="optHint">Добавь прибор и перетащи его на луч. Потяни оранжевую ручку для поворота или задай угол ползунком. Нажатие на свободное место перемещает выбранный прибор.</p><a class="imLink" href="#imaging">Собрать проектор, бинокль или очки ↗</a>`
}
function bind(s,{$,refresh,feedback}){
 const host=$('labStage');
 $('choose').hidden=true;$('hint').hidden=true;
 $('controls').innerHTML=controls();$('editorDock').innerHTML=toolbar();
 $('editorHead').innerHTML=Object.entries(presets).filter(([k])=>k!=='empty').map(([k,v])=>'<a href="'+screen('optics',k).path+'" data-preset="'+k+'">'+v+'</a>').join('');
 const redraw=()=>refresh(true);
 let timer;
 function warn(e){
  const n=$('optNotice');clearTimeout(timer);n.textContent=problem(e);n.hidden=false;
  timer=setTimeout(()=>n.hidden=true,2600)
 }
 function commit(op){
  try{change(s,op);$('optNotice').hidden=true;redraw()}catch(e){warn(e);redraw()}
 }
 const select=id=>{s.scene.selected=id;redraw()};
 for(const b of document.querySelectorAll('[data-add]'))b.onclick=()=>commit({edits:[{add:b.dataset.add}]});
 for(const b of document.querySelectorAll('[data-preset]'))b.onclick=e=>{
  if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||e.button)return;
  e.preventDefault();commit({preset:b.dataset.preset})
 };
 for(const b of document.querySelectorAll('[data-color]'))b.onclick=()=>commit({color:b.dataset.color});
 $('device').onchange=e=>select(+e.target.value);
 $('count').onchange=e=>commit({count:+e.target.value});
 $('source').onclick=()=>select(0);
 $('clearBench').onclick=()=>commit({preset:'empty'});
 $('undoOpt').onclick=()=>commit({undo:true});
 $('deleteOpt').onclick=()=>commit({edits:[{id:s.scene.selected,remove:true}]});
 const edit=patch=>commit({edits:[{id:s.scene.selected,...patch}]});
 $('more').onclick=()=>edit({rotate:1});$('less').onclick=()=>edit({rotate:-1});
 const selected=()=>objectAt(s.scene,s.scene.selected);
 $('lensType').onclick=()=>edit({f:-selected().f});
 for(const k of ['normals','grid'])$(k).onclick=()=>commit({[k]:!s.scene[k]});
 for(const [id,k] of [['rotation','angle'],['focal','f'],['glassIndex','n']]){
  let initial=null;
  $(id).oninput=e=>{
   initial??=copy(s.scene);
   const p=selected(),value=+e.target.value;
   const candidate={...p,[k]:k==='f'?Math.sign(p.f)*value:value};
   if(fits(s.scene,candidate))Object.assign(p,candidate);else warn(Error('space'));
   redraw()
  };
  $(id).onchange=()=>{if(initial)remember(s,initial);initial=null;redraw()}
 }
 host.style.touchAction='none';host.style.cursor='grab';
 function point(e){
  const r=host.getBoundingClientRect(),{x,y,k}=s.view;
  return {x:(e.clientX-r.left-x)/k,y:(e.clientY-r.top-y)/k}
 }
 function hit(q){
  const candidates=[s.scene.source,...s.scene.items].reverse();
  return candidates.find(p=>{
   const {x,y}=localPoint(p,q),pad=Math.max(2,17/s.view.k);
   if(p.type==='laser')return Math.abs(x)<6+pad*.4&&Math.abs(y)<Math.max(6,pad);
   return p.type==='prism'?Math.hypot(x,y)<14:Math.abs(x)<Math.max(4,pad)&&Math.abs(y)<12+pad*.4
  })
 }
 let drag=null;
 host.onpointerdown=e=>{
  if(!s.view||drag||e.button!==0)return;
  const q=point(e),h=s.view.handle;
  const rotate=h&&Math.hypot(q.x-h.x,q.y-h.y)*s.view.k<21;
  const p=rotate?selected():hit(q);
  const target=p||selected();
  drag={id:e.pointerId,q,x:target.x,y:target.y,angle:target.angle,rotate,blank:!p,prev:copy(s.scene)};
  if(p)drag.cue=rotate?feedback.range(p.angle,-180,180):feedback.drag(p.x/W,p.y/H);
  host.setPointerCapture(e.pointerId);e.preventDefault();select(target.id);host.style.cursor='grabbing'
 };
 function move(q,place=false){
  const p=selected(),next={...p};
  if(drag.rotate){
   const delta=Math.atan2(q.y-p.y,q.x-p.x)-Math.atan2(drag.q.y-p.y,drag.q.x-p.x);
   next.angle=angle(Math.round(drag.angle+delta/rad))
  }else{
   next.x=Math.round((place?q.x:drag.x+q.x-drag.q.x)*10)/10;
   next.y=Math.round((place?q.y:drag.y+q.y-drag.q.y)*10)/10
  }
  if(fits(s.scene,next)){
   if(next.angle===p.angle&&next.x===p.x&&next.y===p.y)return;
   Object.assign(p,next);
   if(place)feedback.tap();
   else if(drag.rotate)drag.cue(p.angle);
   else drag.cue(p.x/W,p.y/H);
   redraw()
  }
  else if(place)warn(Error('space'))
 }
 host.onpointermove=e=>{if(drag?.id===e.pointerId&&!drag.blank)move(point(e))};
 host.onpointerup=host.onpointercancel=host.onlostpointercapture=e=>{
  if(drag?.id!==e.pointerId)return;
  if(e.type==='pointerup'){
   const q=point(e);
   if(drag.blank&&Math.hypot(q.x-drag.q.x,q.y-drag.q.y)*s.view.k<9)move(q,true);
   else if(!drag.blank)move(q)
  }
  remember(s,drag.prev);drag=null;host.style.cursor='grab';redraw()
 }
}

function sync(s,$){
 const scene=s.scene,p=objectAt(scene,scene.selected);
 s.paths=trace(scene);
 const list=[scene.source,...scene.items].map(o=>'<option value="'+o.id+'">'+title(o)+'</option>').join('');
 if(s.list!==list||!$('device').options.length){$('device').innerHTML=list;s.list=list}
 $('device').value=p.id;
 $('rotation').value=p.angle;$('outAngle').textContent=fmt(p.angle)+'°';
 $('undoOpt').disabled=!s.undo.length;$('deleteOpt').disabled=!p.id;
 $('count').value=scene.count;
 for(const k of ['normals','grid'])$(k).setAttribute('aria-pressed',scene[k]);
 $('source').setAttribute('aria-pressed',p.id===0);
 for(const b of $('swatches').children)b.setAttribute('aria-pressed',b.dataset.color===scene.color);
 for(const b of $('editorHead').children){if(b.dataset.preset===s.mode)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
 $('focalRow').hidden=$('lensType').hidden=p.type!=='lens';$('indexRow').hidden=p.type!=='prism';
 if(p.type==='lens'){
  $('focal').value=Math.abs(p.f);$('outFocal').textContent=fmt(p.f)+' см';
  $('lensType').textContent=p.f>0?'Собирающая ⇄':'Рассеивающая ⇄'
 }
 if(p.type==='prism'){$('glassIndex').value=p.n;$('outIndex').textContent=fmt(p.n,2)}
 const r=readings(s).find(e=>!p.id||p.id===e.id);
 $('optReadout').textContent=r&&p.id?'α '+fmt(r.incidence)+'°   ·   β '+fmt(r.exit)+'°':p.id?'Вне луча':colors[scene.color]+' · '+scene.count;
 $('equations').innerHTML=equations(s)
}
export const optics={
 id:'optics',name:'Лазерная лаборатория',grades:[8,11],halls:[2],icon:'triangle',editor:true,
 tagline:'Отражение, фокус и спектр',tags:'оптика лазер линзы зеркало призма свет луч цвет радуга преломление отражение',
 guide(s){
  const [hello,prompt,buttons]={
   spectrum:['Белый свет проходит через призму. Попробуй заменить его красным и проверь, останется ли радуга.','Откуда берётся радуга?',['Красный свет','Белый свет','Поверни призму на 10°']],
   mirrors:['Проследи луч от первого зеркала до второго. Углы падения и отражения отсчитывают от нормали.','Почему углы равны?',['Включи нормали','Поверни зеркало на 10°','Три луча']],
   focus:['Собирающая линза сводит параллельные лучи в одну точку. Измени фокусное расстояние и найди её снова.','Где встретятся лучи?',['Фокус 15 см','Семь лучей','Покажи рассеяние']],
   diverge:['После рассеивающей линзы лучи расходятся. Где пересеклись бы их продолжения назад?','Где мнимый фокус?',['Фокус -15 см','Пять лучей','Покажи фокус']],
   empty:['На этом столе можно построить свой путь света. С какого прибора начнём?','Что добавить на стол?',['Добавь зеркало','Добавь призму','Добавь линзу']]
  }[s.mode];
  const quick=[...buttons,'Покажи формулы'];
  return {key:s.mode,hello,prompt,quick:[quick,quick]}
 },
 capture:s=>({mode:s.mode,scene:copy(s.scene)}),
 open(s,mode,query,visit){
  if(visit){s.mode=mode;s.scene=copy(visit.scene)}
  else if(mode!==s.mode){s.mode=mode;s.scene=preset(mode)}
 },
 local:localOptics,
 create(){
  let mode='spectrum';
  try{const id=JSON.parse(localStorage.getItem(key))?.mode;if(Object.hasOwn(presets,id))mode=id}catch{}
  return {mode,scene:restore(),undo:[],paths:[],t:0,rate:1,playing:false}
 },
 bind,sync,paint:(s,c)=>drawBench(c,s),
 restart(s){change(s,{preset:s.mode})},
 snapshot(s){return {preset:s.mode,scene:s.scene,readings:readings(s).slice(0,8),undoAvailable:!!s.undo.length}},
 apply(s,act){
  s.warning='';
  try{
   if(act.reset||act.restart)change(s,{preset:'spectrum'});
   if(!act.optics)return '';
   change(s,act.optics);
   const p=objectAt(s.scene,s.scene.selected);
   return title(p)+' · ('+fmt(p.x)+'; '+fmt(p.y)+') см · '+fmt(p.angle)+'°'+(p.f?' · f = '+fmt(p.f)+' см':p.n?' · n = '+fmt(p.n,2):'')+'\n'+colors[s.scene.color]+' свет · '+s.scene.count+' '+(s.scene.count===1?'луч':s.scene.count===3?'луча':'лучей');
  }catch(e){s.warning=problem(e);return ''}
 },
 answer(text,s){return s.warning||text}
};
