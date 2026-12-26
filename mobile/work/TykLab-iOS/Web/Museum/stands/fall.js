import {dropTabs} from './feather.js';
import {fmt,explanationOnly} from '../assistant.js';
import {worlds} from '../physics.js';
import {adjust,launch,step,bullet,defaults,coefficients,prediction,remaining,ranges,validateFall,drag} from './fall-model.js';
import {drawFall,fallGraph} from './fall-view.js';

const fields={height:['Высота','м'],vx:['Б • По горизонтали →','м/с'],down:['Б • По вертикали ↓','м/с'],massA:['А • Масса','кг'],massB:['Б • Масса','кг']};
const names=['А','Б'];
function verdict([a,b]){
 return Math.abs(a-b)<1e-7?'Одновременно':(a<b?'А':'Б')+' первым';
}
function times(t){
 return names.map((name,i)=>name+' · '+fmt(t[i],3)+' с').join('    ');
}
// Resolve timing claims on the client after applying the command. During a
// network round trip one ball may already have hit the ground.
export function checkFallAnswer(text,s,question,action){
 const statements=text.split(/(?<=[.!?…])\s+/u);
 const timing=/(одновременн|синхронно|в одно (?:и то же )?время|раньше|позже|первым|быстрее (?:упад|косн)|(?:время|времена).{0,30}(?:совпад|одинаков|равн)|(?:упад|косн|падени).{0,35}\d[.,]?\d*\s*(?:с|секунд)(?![а-я/]))/iu;
 const asks=/кто (?:из них )?(?:упад[её]т |приземлится |косн[её]тся земли )?(?:перв|раньше)|когда (?:упад|приземл)|время падения|за сколько|сколько времени|кто побед/iu.test(question);
 const conditional=/если бы|представь|гипотетич|что (?:будет|было бы),? если/i.test(question);
 if(!action.fall&&conditional)return text;
 if(!asks&&!timing.test(text))return text;
 const landed=s.finished&&!s.pending;
 const t=s.pending?prediction(s.p):s.balls.map((b,i)=>b.landed??s.t+remaining(b,s.p,i));
 const outcome=verdict(t),same=outcome==='Одновременно';
 const decision=same?'Оба шара '+(landed?'коснулись':'коснутся')+' земли одновременно.':
  'Шар '+outcome[0]+(landed?' коснулся':' коснётся')+' земли первым.';
 let reason='';
 if(!s.changed||s.pending){
  if(!s.p.air||s.p.massA===s.p.massB){
   reason=s.p.down<0?' Шар Б сначала летит вверх.':s.p.down>0?' У Б уже на старте есть скорость вниз, а А начинает падать из покоя.':' По вертикали шары движутся одинаково. Бросок вперёд меняет только дальность.';
  }else{
   reason=' При одинаковой скорости сопротивление сильнее замедляет более лёгкий шар.'+(s.p.down?' У Б есть и начальная скорость вниз.':'');
  }
 }else reason=' Условия менялись в полёте. Здесь учтён уже пройденный путь каждого шара.';
 const label=landed?'Измерение':s.pending?'Прогноз нового запуска':'Прогноз при текущих условиях';
 const lead=statements.filter(sentence=>!timing.test(sentence)).join(' ');
 return [lead,label+' · '+times(t)+'\n'+decision+reason].filter(Boolean).join('\n\n');
}
function formulas(s){
 const p=s.p,H=p.height,T=prediction(p),g=worlds[p.world][1];
 const duration=(i)=>{
  const {mass,k}=coefficients(p,i),v=i?p.down:0,x=i?p.vx:0,t=T[i],u=k?-Math.expm1(-k*t)/k:t;
  let equation;
  if(k)equation=`<div class="formula">k = b / m = ${fmt(drag)} / ${fmt(mass,1)} ≈ <b>${fmt(k,4)} с⁻¹</b></div>
   <div class="formula">H = gt/k + (v₀ᵧ − g/k)(1 − e⁻ᵏᵗ)/k</div>
   <div class="formula">${H} = ${fmt(g)}t / ${fmt(k,4)} + (${fmt(v,1)} − ${fmt(g)} / ${fmt(k,4)}) × (1 − e<sup>−${fmt(k,4)}t</sup>) / ${fmt(k,4)}</div>
   Численное решение для времени падения <b>t ≈ ${fmt(t,3)} с</b>`;
  else equation=v?
   `<div class="formula">t = (√(v₀ᵧ² + 2gH) − v₀ᵧ) / g = (√((${fmt(v,1)})² + 2 × ${fmt(g)} × ${H}) − (${fmt(v,1)})) / ${fmt(g)} ≈ <b>${fmt(t,3)} с</b></div>`:
   `<div class="formula">t = √(2H / g) = √(2 × ${H} / ${fmt(g)}) ≈ <b>${fmt(t,3)} с</b></div>`;
  return `<div class="calc ${i?'blue':''}"><strong>${p.bullet?'Пуля':'Шар'} ${names[i]} · ${fmt(mass,2)} кг</strong>
    ${equation}
    <div class="formula">${k?'x = v₀ₓ (1 − e⁻ᵏᵗ) / k ≈ '+fmt(x,1)+' × (1 − e<sup>−'+fmt(k,4)+' × '+fmt(t,4)+'</sup>) / '+fmt(k,4):'x = v₀ₓ t ≈ '+fmt(x,1)+' × '+fmt(t,4)} ≈ <b>${fmt(x*u)} м</b></div>
    <div class="formula">F<sub>тяж</sub> = mg = ${fmt(mass,1)} × ${fmt(g)} ≈ <b>${fmt(mass*g,3)} Н</b></div></div>`
 };
 return `<p><b>${s.changed||s.pending?'Прогноз для нового запуска':'Расчёт от точки старта'} · ${worlds[p.world][0]}</b></p>
 <p>H — высота в метрах, g — ускорение в м/с². Вниз считаем положительным направлением. Шар А отпускаем, для Б отрицательные значения задают бросок влево и вверх.</p>
 <p>${p.air?'Модель воздуха упрощена. Сила сопротивления направлена против скорости, Fс = b · v. Для обоих шаров b = 0,35 кг/с. В такой модели горизонтальная скорость не влияет на движение вниз, а масса влияет.':'В вакууме H = v₀ᵧt + gt²/2. Когда начальная скорость вниз равна нулю, время зависит только от высоты и гравитации.'}</p>
 ${duration(0)}${duration(1)}
 <p>Если условия не менять, <b>${verdict(T)==='Одновременно'?'шары упадут одновременно':'шар '+verdict(T)[0]+' упадёт первым'}</b>. Дальность x отсчитывается от точки броска каждого шара.</p>
 <p id="actual"></p>
 <div class="calc live"><strong>Скорость в полёте</strong><p>Для коснувшегося земли шара показана скорость перед ударом.</p>
 <div id="speed0" class="formula"></div><div id="speed1" class="formula"></div></div>`;
}
function local(q,s){
 const str=q.toLowerCase().replaceAll('ё','е').replace(/(\d),(\d)/g,'$1.$2');
 const action={},p={};
 const isOff=target=>new RegExp('(?:выключи|убери|отключи|скрой|убрать|без)\\s+(?:'+target+')').test(str);
 const explain=s.finished?'Касание земли — '+times(s.balls.map(b=>b.landed))+'. ':'';
 const why=explain+(s.p.air?'Воздух тормозит движение. При одинаковой скорости лёгкий шар замедляется сильнее. В этой модели сопротивление пропорционально скорости.':'Без воздуха оба шара получают одинаковое ускорение вниз. Горизонтальная скорость меняет дальность, а начальная скорость вниз меняет время падения.');
 if(explanationOnly(q))return {text:why,action};
 if(/сатурн/.test(str))p.world='saturn';else if(/юпитер/.test(str))p.world='jupiter';else if(/лун/.test(str))p.world='moon';else if(/марс/.test(str))p.world='mars';else if(/земл/.test(str))p.world='earth';
 if(/воздух|сопротивлен|вакуум/.test(str))p.air=!isOff("воздух|сопротивлен")&&!/без (?:воздух|сопротивлен)|вакуум/.test(str);
 if(/график/.test(str))action.graph=!isOff("график");
 if(/траектор|следы/.test(str))action.trace=!isOff("траектор|след");
 if(/силы|силу|стрелк/.test(str))action.force=!isOff("сил|стрел");
 if(/формул|расч[её]т/.test(str))action.theory=!isOff("формул|расчет");
 if(/замедл|медлен/.test(str))action.rate=.25;
 if(/обычн.*скор/.test(str))action.rate=1;
 if(/сброс|исходн/.test(str))action.reset=true;
 if(/заново|сначала|повтор/.test(str)&&!/не (?:начинай|запускай|повторяй)|без перезапуска/.test(str))action.restart=true;
 if(/пауз|замри|останов/.test(str))action.playing=false;
 else if(!/не запуска/.test(str)&&/запус|продолж|брось|пускай|отпусти|повтор/.test(str))action.playing=true;
 if(/сравни масс|разн.*масс/.test(str)){p.massA=.2;p.massB=2}
 for(const m of str.matchAll(/(\d+(?:\.\d+)?)\s*(кг|м\/с|метров в секунду|метр|м)/g)){
  const context=str.slice(Math.max(0,m.index-24),m.index);
  const key=m[2]==='кг'?(/(?:б|второ[гй]|син|голуб)\S*\s*(?:шара?\s*)?(?:равн[ао]\s*)?$/u.test(context.trim())?'massB':'massA'):
    m[2]==='м/с'||m[2].endsWith('секунду')?(/вниз|вверх|вертикал/.test(context)?'down':'vx'):'height';
  p[key]=Number(m[1])*(key==='down'&&/вверх/.test(context)||key==='vx'&&/влево/.test(context)?-1:1)
 }
 if(Object.keys(p).length){
  try{action.fall=validateFall(p)}catch{return {text:'Проверь диапазоны на ползунках. Высота от 1 до 30 м, обе компоненты скорости от −20 до 20 м/с, масса от 0,1 до 10 кг.',action:{}}}
 }
 if(!Object.keys(action).length||/^почему/.test(str)&&!/покаж|включ/.test(str))return {text:why,action:{}};
 return {text:action.theory?'Открыл расчёт под настройками. Сравни, какие величины входят в формулу времени для каждого шара.':action.graph?'На графике высота зависит от времени. Голубой пунктир поверх оранжевой линии означает, что шары на одной высоте.':'Готово. Следи за высотой шаров и временем касания земли.',action};
}

export const fall={
 id:'free-fall',name:'Кто упадёт первым?',grades:[9,10],halls:[0],icon:'move-down-right',
 tagline:'Свободное падение и горизонтальный бросок',tags:'механика скорость воздух масса ускорение гравитация траектория два шара планета земля луна',
 prompt:'Спроси про падение…',hello:'Оранжевый шар А отпустим, голубой Б бросим вперёд. Как думаешь, какой коснётся земли раньше? Сделай прогноз или сразу нажми пуск.',
 destination(q){return /^(?:покажи|запусти|сравни|урони|отпусти|открой|брось).*?(?:перо|пёрышко|перышко|пером|ядро|ядром)/iu.test(q)?'feather':null},
 quick:[['Покажи перо и ядро','Запусти в замедлении','Включи воздух','Покажи формулы'],['Почему так?','Покажи график','Сравни массы','Запусти заново']],
 answer:checkFallAnswer,label:'Высота над землёй, м',extra:['trace','spline','След'],local,
 create(){return {...launch(),playing:false,rate:.5,graph:false,force:false,trace:true}},
 tick:step,
 restart(s){Object.assign(s,launch(s.p),{guess:null,last:null})},
 bind(s,{$,refresh,feedback}){
  $('editorHead').innerHTML=dropTabs('free-fall')+'<div class="labOptions"><button id="ballsMode">Шары</button><button id="bulletMode">Две пули</button><span id="throwReading"></span></div>';
  $('choose').hidden=true;
  $('controls').innerHTML='<div id="throwBox"><canvas id="throwVector" width="328" height="328" role="img" aria-label="Направление броска Б"></canvas><div><b>Вектор броска Б</b><p>Потяни стрелку в любую сторону. Чем она длиннее, тем больше скорость.</p><output id="throwOut"></output></div></div><div class="params fallParams">'+Object.entries(fields).map(([key,[title]])=>{
   const [min,max,step]=ranges[key];
   return `<label>${title}<output id="out${key}"></output><input type="range" id="${key}" min="${min}" max="${max}" step="${step}"></label>`
  }).join('')+'<button id="air" class="world"><i data-lucide="wind"></i> Воздух <span id="airState"></span></button></div><p id="liveNote"></p>';
  const change=patch=>{if(s.finished&&!s.pending)s.last={p:s.p};adjust(s,patch);refresh()};
  const mode=p=>{Object.assign(s,launch(p),{guess:null,last:null,playing:false,trace:true,rate:.5});refresh()};
  $('bulletMode').onclick=()=>mode(bullet());$('ballsMode').onclick=()=>mode(defaults());
  const pad=$('throwVector');let drag;
  function move(e){
   if(e.pointerId!==drag?.id)return;
   const r=pad.getBoundingClientRect(),value=v=>Math.max(-20,Math.min(20,Math.round((v-.5)*96)/2));
   change({vx:value((e.clientX-r.left)/r.width),down:value((e.clientY-r.top)/r.height)});
   drag.cue((s.p.vx+20)/40,(s.p.down+20)/40)
  }
  pad.onpointerdown=e=>{
   if(drag||e.button!==0)return;
   pad.setPointerCapture(e.pointerId);drag={id:e.pointerId,cue:feedback.drag((s.p.vx+20)/40,(s.p.down+20)/40)};move(e)
  };
  pad.onpointermove=move;
  pad.onpointerup=pad.onlostpointercapture=pad.onpointercancel=e=>{if(e.pointerId===drag?.id)drag=null};
  for(const key in fields)$(key).oninput=()=>change({[key]:Number($(key).value)});
  for(const world in worlds)$(world).onclick=()=>change({world});
  $('air').onclick=()=>change({air:!s.p.air});
  $('extra').onclick=()=>{s.trace=!s.trace;refresh()};
  $('result').hidden=false;
 },
 sync(s,$){
  const {vx,down,bullet:fast}=s.p;
  for(const id of ['throwBox','air'])$(id).hidden=!!fast;
  for(const id of ['massA','massB','vx','down'])$(id).parentNode.hidden=!!fast;
  $('bulletMode').setAttribute('aria-pressed',!!fast);$('ballsMode').setAttribute('aria-pressed',!fast);
  const info=fmt(Math.hypot(vx,down))+' м/с · '+Math.round(Math.atan2(-down,vx)*180/Math.PI)+'°';
  $('throwReading').textContent=fast?'А падает · Б летит со скоростью 300 м/с →':info;
  $('throwOut').textContent=info;
  if(!fast){
   const g=$('throwVector').getContext('2d');g.clearRect(0,0,328,328);
   g.strokeStyle='#405879';g.lineWidth=2;
   for(let i=0;i<3;i++){g.beginPath();g.arc(164,164,(i+1)*45,0,2*Math.PI);g.stroke()}
   g.beginPath();g.moveTo(6,164);g.lineTo(322,164);g.moveTo(164,6);g.lineTo(164,322);g.stroke();
   const x=164+vx*6.8,y=164+down*6.8;
   g.strokeStyle='#75e6fb';g.lineWidth=7;g.beginPath();g.moveTo(164,164);g.lineTo(x,y);g.stroke();
   g.save();g.translate(x,y);g.rotate(Math.atan2(down,vx));g.fillStyle='#ffbd60';g.beginPath();g.moveTo(15,0);g.lineTo(-12,13);g.lineTo(-12,-13);g.fill();g.restore()
  }
  for(const [key,[,unit]] of Object.entries(fields)){
   $(key).value=s.p[key];$('out'+key).textContent=String(s.p[key]).replace('.',',')+' '+unit;
  }
  $('hint').hidden=true;$('periodTitle').textContent=s.finished?'Касание А / Б':'Высота А / Б';
  $('air').setAttribute('aria-pressed',s.p.air);$('airState').textContent=s.p.air?'вкл':'выкл';
  $('extra').setAttribute('aria-pressed',s.trace);
  $('liveNote').textContent=fast?'Две одинаковые пули по 10 г в вакууме. Первую отпускаем, вторую запускаем горизонтально. Сравни времена. Сопротивление воздуха и кривизну Земли не учитываем.':s.pending?'На экране и графике — прошлый финиш. Новые условия применятся при следующем запуске.':'В полёте высота сдвигает землю, минус по горизонтали означает влево, по вертикали — вверх. Масштаб осей различается.';
  $('equations').innerHTML=formulas(s);
  const row=$('result');
  if(s.finished){
   const t=s.balls.map(b=>b.landed),v=verdict(t),diff=Math.abs(t[1]-t[0]);
   row.innerHTML='<div><b>'+v+'</b><small>'+times(t)+(diff>1e-7?' · Разница '+fmt(diff,4)+' с':'')+'</small></div><button class="soft" id="again">'+(s.pending?'Новый запуск':'Ещё раз')+'</button>';
   $('again').onclick=()=>$('play').click()
  }else if(!s.t&&!s.playing){
   row.innerHTML='<b>Твой прогноз</b>'+['А первым','Одновременно','Б первым'].map(v=>'<button class="guess">'+v+'</button>').join('');
   for(const b of row.querySelectorAll('button'))b.onclick=()=>{s.guess=b.textContent;$('play').click()}
  }else row.innerHTML='<b>'+(s.playing?'В полёте':'Пауза')+'</b><small>'+(s.guess?'Твой прогноз — '+s.guess:'А падает вертикально · Б движется по заданному вектору')+'</small>';
  if(s.guess&&s.finished)row.firstChild.firstChild.textContent+=' · '+(s.guess===verdict(s.balls.map(b=>b.landed))?'Прогноз верный':'Прогноз был другим');
  return s.p.world;
 },
 paint(s,c,$){
  drawFall(c,s);if(s.graph)fallGraph($('chart'),s);
  $('period').innerHTML=s.balls.map((b,i)=>'<span class="'+(i?'pb':'pa')+'">'+(s.finished?fmt(b.landed,3)+' с':fmt(b.landed===null?s.p.height-b.d:0)+' м')+'</span>').join(' / ');
  if($('theory').open){
   s.balls.forEach(({vx,vy},i)=>{
    $('speed'+i).textContent=names[i]+' · v = √(vₓ² + vᵧ²) ≈ √('+fmt(vx,3)+'² + '+fmt(vy,3)+'²) ≈ '+fmt(Math.hypot(vx,vy),2)+' м/с'
   });
   $('actual').textContent=s.finished?'Фактическое время до касания — '+times(s.balls.map(b=>b.landed)):(s.changed?'Условия изменены в полёте. Прогноз выше рассчитан для броска с нуля.':'');
  }
 },
 snapshot(s){return {fall:s.p,balls:s.balls,finished:s.finished,pending:s.pending,trace:s.trace,changed:s.changed,previousSettings:s.pending?s.last.p:undefined,forecast:prediction(s.p)}},
 apply(s,a){
  if(typeof a.trace==='boolean')s.trace=a.trace;
  if(!a.fall)return '';
  if(s.p.bullet&&['down','vx','massA','massB','air'].some(k=>k in a.fall))Object.assign(s,launch({...defaults(),world:s.p.world,height:s.p.height}),{playing:false,guess:null,last:null});
  if(s.finished&&!s.pending)s.last={p:s.p};
  adjust(s,a.fall);
  const p=s.p;
  return worlds[p.world][0]+' · '+p.height+' м · '+(p.air?'с воздухом':'вакуум')+'\nБ → '+fmt(p.vx,1)+' м/с · ↓ '+fmt(p.down,1)+' м/с\nА '+fmt(p.massA,1)+' кг · Б '+fmt(p.massB,1)+' кг'
 }
};
