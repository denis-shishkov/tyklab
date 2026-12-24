import {createIcons,ArrowRight,ArrowUpRight,ArrowLeft,ArrowUp,Sparkles,Bookmark,MessageCircle,Hand,RotateCcw,MoveUpRight,ChartSpline,Columns2,Earth,Moon,Orbit,ChevronDown,MessageSquarePlus,X,Maximize,Minimize,Pause,Play} from 'lucide';
import {motion,worlds,example,clean,rad,clamp} from './physics.js';
import {drawHero,drawLab,stage,plot} from './renderer.js';
import {local,fmt,describe} from './assistant.js';
const $=id=>document.getElementById(id),all=sel=>document.querySelectorAll(sel);
const icons=()=>createIcons({icons:{ArrowRight,ArrowUpRight,ArrowLeft,ArrowUp,Sparkles,Bookmark,MessageCircle,Hand,RotateCcw,MoveUpRight,ChartSpline,Columns2,Earth,Moon,Orbit,ChevronDown,MessageSquarePlus,X,Maximize,Minimize,Pause,Play}});
const halls=[
 ['Механика','Маятник','Почему у длинных качелей другой ритм? Потяни шар, отпусти его и сравни два маятника. Вектор поможет провести опыт.',''],
 ['Электричество','Куда девается ток?','Если поставить в цепь две лампочки последовательно, получит ли вторая меньше тока?','В установившемся режиме сила тока одинакова во всей последовательной цепи. В лампочках электрическая энергия переходит в свет и тепло. Сами заряды продолжают движение.'],
 ['Оптика','Откуда в призме радуга?','Белый луч входит в стекло, а с другой стороны появляется цветная полоса. Призма создаёт новые цвета?','Цвета уже есть в белом свете. Стекло преломляет их по-разному. В обычной стеклянной призме фиолетовый свет отклоняется сильнее красного.'],
 ['Космос','Что держит кольца Сатурна?','Почему кольца не оседают на планете, если Сатурн притягивает их?','Кольца состоят из огромного числа частиц, в основном льда. Частицы движутся вбок так быстро, что при падении огибают планету. Каждая летит по своей орбите.']
];
const art=i=>`<div class="art" style="--pos:${(i/3*100)}%"></div>`;
$('halls').innerHTML=halls.map(([name],i)=>`<button class="hall">${art(i)}<span class="number">0${i+1}</span><strong>${name} <i data-lucide="arrow-up-right"></i></strong><small>${i?'Вопрос зала':'1 эксперимент'}</small></button>`).join('');
function modal(html){
 $('content').innerHTML=html;icons();$('dialog').showModal();$('content').querySelectorAll('a').forEach(el=>el.onclick=()=>$('dialog').close())
}
function hall(i){
 const [name,title,descr,explain]=halls[i];
 modal(art(i)+`<section><div class="kicker">${name}</div><h2>${title}</h2><p>${descr}</p>${i?`<details><summary>Узнать ответ <i data-lucide="chevron-down"></i></summary><div class="explain">${explain}</div></details><p>Интерактивный стенд ещё готовится.</p>`:'<a href="#pendulum" class="cta">К маятнику <i data-lucide="arrow-right"></i></a>'}</section>`)
}
all('.hall').forEach((el,i)=>el.onclick=()=>hall(i));
$('mechanics').onclick=()=>hall(0);
$('close').onclick=()=>$('dialog').close();
$('dialog').onclick=e=>{if(e.target===$('dialog'))$('dialog').close()};
$('about').onclick=()=>modal(`<div class="figure"></div><section><div class="kicker">Интерактивный музей физики</div><h2>ТыкЛаб</h2><p>Здесь можно трогать всё. Даже законы физики. Измени одно условие, сделай прогноз и проверь его на опыте.</p><p>В первом зале открыт маятник. Вектор умеет управлять стендом и сравнивать результаты. В трёх других залах тебя ждут короткие вопросы с объяснениями.</p><a class="cta" href="#pendulum">Начать эксперимент <i data-lucide="arrow-right"></i></a></section>`);
let saved=false,noticeTimeout;
try{saved=localStorage.getItem('tyklabStar')==='yes'}catch{}
function notify(msg){clearTimeout(noticeTimeout);$('notice').hidden=false;$('notice').textContent=msg;noticeTimeout=setTimeout(()=>$('notice').hidden=true,3400)}
function stars(){
 $('savedBody').innerHTML=saved?'<section class="savedItem"><a href="#pendulum">Маятник <i data-lucide="arrow-up-right"></i></a><button class="save square"><i data-lucide="bookmark"></i></button></section>':'<div class="empty"><i data-lucide="bookmark"></i><h2>Здесь будут любимые опыты</h2><p>Нажми на закладку рядом с экспериментом.</p><a class="cta" href="#home">В музей</a></div>';
 all('.save').forEach(el=>{el.classList.toggle('on',saved);el.setAttribute('aria-label',el.title=saved?'Убрать из избранного':'В избранное');el.setAttribute('aria-pressed',saved);el.onclick=()=>{saved=!saved;try{localStorage.setItem('tyklabStar',saved?'yes':'no')}catch{}stars();notify(saved?'Маятник в избранном':'Маятник убран из избранного')}});
 icons()
}
stars();
let page='home';
const hero=stage($('heroStage')),lab=stage($('labStage'));
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const s={p:[example()],m:[],active:0,playing:!reduced,rate:1,t:0,graph:false,force:false};
let revision=0,hits=[],drag=null,changed=false;
function refresh(){
 revision++;s.m=s.p.map(motion);
 const P=s.p[s.active],two=s.p.length>1;
 for(const k of ['L','M','A']){
  $(k).value=P[k];$('out'+k).textContent=k==='L'?fmt(P.L)+' м':k==='M'?fmt(P.M,1)+' кг':P.A+'°'
 }
 for(const name in worlds)$(name).setAttribute('aria-pressed',P.world===name);
 $('gravity').textContent=fmt(worlds[P.world][1])+' м/с²';
 $('choose').hidden=!two;$('selA').setAttribute('aria-pressed',!s.active);$('selB').setAttribute('aria-pressed',!!s.active);
 $('play').innerHTML=s.playing?'<i data-lucide="pause"></i>':'<i data-lucide="play"></i>';
 $('play').setAttribute('aria-label',$('play').title=s.playing?'Пауза':'Пуск');
 $('rate').textContent=String(s.rate).replace('.',',')+'×';
 for(const key of ['force','graph','pair'])$(key).setAttribute('aria-pressed',key==='pair'?two:s[key]);
 $('plot').hidden=!s.graph;$('hint').hidden=two||changed||s.force;
 $('periodTitle').textContent=two?'Периоды А / Б':'Период';
 $('period').innerHTML=s.m.map((m,i)=>`<span class="${i?'pb':'pa'}">${s.p[i].A?fmt(m.T)+' с':'Покой'}</span>`).join(' / ');
 const m=s.m[s.active];
 $('approx').textContent='Для выбранной нити и планеты приближение даёт '+fmt(m.small,3)+' с. '+(P.A?'С учётом амплитуды '+Math.abs(P.A)+'° получаем '+fmt(m.T,3)+' с.':'Сейчас шар неподвижен.');
 icons();paint();
}
function paint(){
 if(page!=='lab')return;
 hits=drawLab(lab,s);$('timer').textContent=fmt(s.t)+' с';
 if(s.graph)plot($('chart'),s)
}
function update(k,v){
 s.p[s.active][k]=v;s.t=0;changed=true;refresh()
}
for(const key of ['L','M','A'])$(key).oninput=()=>update(key,Number($(key).value));
for(const key in worlds)$(key).onclick=()=>update('world',key);
$('selA').onclick=()=>{s.active=0;refresh()};$('selB').onclick=()=>{s.active=1;refresh()};
$('play').onclick=()=>{s.playing=!s.playing;refresh()};
$('restart').onclick=()=>{s.t=0;refresh()};
$('reset').onclick=()=>{Object.assign(s,{p:[example()],active:0,t:0,playing:true,graph:false,force:false,rate:1});changed=false;refresh()};
$('rate').onclick=()=>{const rates=[1,.5,.25,2];s.rate=rates[(rates.indexOf(s.rate)+1)%4];refresh()};
for(const key of ['force','graph'])$(key).onclick=()=>{s[key]=!s[key];refresh()};
$('pair').onclick=()=>{if(s.p.length>1){s.p=[s.p[0]];s.active=0}else{s.p.push({...s.p[0],L:s.p[0].L>1.5?.75:2});s.active=1}s.t=0;refresh()};
const inst=document.querySelector('.instrument');
function full(){
 const on=document.fullscreenElement||inst.classList.contains('full');
 $('expand').innerHTML=on?'<i data-lucide="minimize"></i>':'<i data-lucide="maximize"></i>';
 $('expand').setAttribute('aria-label',$('expand').title=on?'Свернуть':'На весь экран');icons();requestAnimationFrame(paint)
}
$('expand').onclick=async()=>{
 if(document.fullscreenElement)await document.exitFullscreen();
 else if(inst.classList.contains('full'))inst.classList.remove('full');
 else try{await inst.requestFullscreen()}catch{inst.classList.add('full')}
 full()
};
document.addEventListener('fullscreenchange',full);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){inst.classList.remove('full');full()}if(e.code==='Space'&&page==='lab'&&e.target===document.body&&!$('dialog').open){e.preventDefault();$('play').click()}});
const stageEl=$('labStage');
function point(e){let r=stageEl.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
function pick(x,y){return hits.find(hit=>Math.hypot(x-hit.X,y-hit.Y)<Math.max(hit.size+17,34))}
stageEl.onpointerdown=e=>{
 const [x,y]=point(e),hit=pick(x,y);if(!hit)return;
 e.preventDefault();stageEl.setPointerCapture(e.pointerId);drag=hit;s.active=hit.i;s.playing=false;changed=true;
 s.p[hit.i].A=Math.round(s.m[hit.i].at(s.t).angle/rad);s.t=0;refresh()
};
stageEl.onpointermove=e=>{const [x,y]=point(e);stageEl.style.cursor=drag?'grabbing':pick(x,y)?'grab':'default';if(!drag)return;
 update('A',clamp(Math.round(Math.atan2(x-drag.x,Math.max(1,y-drag.y))/rad),-65,65))
};
stageEl.onpointerup=stageEl.onpointercancel=stageEl.onlostpointercapture=()=>{if(drag){drag=null;s.playing=true;refresh()}};
stageEl.style.touchAction='none';
let last=0,start=0,lastHero=0;
function frame(now){
 const dt=Math.max(0,(now-last)/1000);last=now;
 if(!document.hidden){
  if(page==='home'&&(!lastHero||(!reduced&&now-lastHero>=32))){start+=Math.min(.07,(now-lastHero)/1000);drawHero(hero,start);lastHero=now}
  if(page==='lab'&&s.playing&&!drag&&!$('dialog').open){s.t+=Math.min(.2,dt)*s.rate;paint()}
 }
 requestAnimationFrame(frame)
}
document.addEventListener('visibilitychange',()=>last=performance.now());
new ResizeObserver(()=>{lastHero=0;paint()}).observe($('view'));
new ResizeObserver(()=>lastHero=0).observe($('heroStage'));
function route(){
 page=location.hash==='#pendulum'?'lab':location.hash==='#saved'?'saved':'home';
 for(const id of ['lab','home','saved'])$(id).hidden=page!==id;
 for(const id of ['home','saved'])$(id+'Tab').classList.toggle('active',page===id);
 document.title=page==='lab'?'Маятник · ТыкЛаб':'ТыкЛаб — музей физики';
 if($('dialog').open)$('dialog').close();
 window.scrollTo(0,0);lastHero=0;last=performance.now();paint()
}
addEventListener('hashchange',route);
function guide(){const focus=()=>{if(innerWidth<=880)$('assistant').scrollIntoView({block:'center'});$('question').focus({preventScroll:true})};
 if(page!=='lab'){addEventListener('hashchange',focus,{once:true});location.hash='pendulum'}else focus()
}
$('introBtn').onclick=$('guideBtn').onclick=guide;
let backend=null,log=[],turn=0,controller=null;
function status(){
 $('mode').textContent=backend?'Сообщения и настройки опыта получает '+backend.provider+'. Не вводи личные данные.':'Локальный режим · без подключения к ИИ';
 $('status').textContent=backend?'Модель настроена':'Помощник музея';
}
status();
if(location.protocol.startsWith('http'))fetch('/api/status').then(r=>r.json()).then(b=>{if(b.enabled)backend=b;status()}).catch(()=>{});
function bubble(text,me=false){
 const el=document.createElement('div');el.className='bubble'+(me?' me':'');el.textContent=text;$('messages').append(el);
 $('messages').scrollTop=$('messages').scrollHeight;return el
}
function quick(next=false){
 const texts=next?['Почему так?','Покажи силы','Сравни две длины','Сбрось опыт']:['Что будет на Луне?','Влияет ли масса груза?','Сравни два угла','Замедли время'];
 $('quick').replaceChildren();for(const t of texts){const b=document.createElement('button');b.textContent=t;b.onclick=()=>ask(t);$('quick').append(b)}
}
function resetChat(){
 turn++;controller?.abort();log=[];$('messages').replaceChildren();$('ask').querySelector('button').disabled=false;
 const hello='Привет! Я Вектор из ТыкЛаба. Могу менять условия опыта и объяснять, что происходит.\n\nКак думаешь, если взять груз в 10 раз тяжелее, он будет качаться быстрее?';
 bubble(hello);log.push({role:'assistant',content:hello});
 quick()
}
$('clearChat').onclick=resetChat;
function apply(act={}){
 let detail='';
 if(Array.isArray(act.pendulums)&&act.pendulums.length){
  s.p=act.pendulums.slice(0,2).map((p,i)=>clean({...s.p[i]||s.p[0],...p}));
  s.active=s.p.length-1;s.t=0;changed=true;detail='\n\n'+describe(s.p);
 }
 if([.25,.5,1,2].includes(act.rate))s.rate=act.rate;
 for(const k of ['graph','force','playing'])if(typeof act[k]==='boolean')s[k]=act[k];
 if(typeof act.theory==='boolean')$('theory').open=act.theory;
 refresh();return detail;
}
async function ask(q){
 q=q.trim();if(!q)return;
 const submit=$('ask').querySelector('button');if(submit.disabled)return;
 submit.disabled=true;$('question').value='';
 const id=++turn,rev=revision;controller=new AbortController();
 bubble(q,true);const thinking=bubble('Думаю…');let answer,warning='';
 if(backend){
  try{
   const state={pendulums:s.p,selected:s.active,time:s.t,rate:s.rate,playing:s.playing,graph:s.graph,force:s.force,values:s.m.map((m,i)=>({period:s.p[i].A?m.T:null,...m.at(s.t)}))};
   const res=await fetch('/api/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q,state,history:log.slice(-8)}),signal:controller.signal});
   const data=await res.json();
   if(!res.ok){
    const reason={disabled_key:'Ключ API отключён у провайдера.',invalid_key:'Провайдер отклонил ключ API.',billing:'Проверь баланс API.',forbidden:'Провайдер запретил доступ.',model_missing:'Проверь название модели и адрес API.',rate_limit:'Превышен лимит запросов.',timeout:'Модель не успела ответить.'};
    if(data.error==='ip_limit')warning='Лимит ИИ для этого IP исчерпан. Попробуй через '+(data.retry<60?data.retry+' с':Math.ceil(data.retry/60)+' мин')+'.';
    else warning=reason[data.error]||(data.error==='busy'?'Сейчас много вопросов. Попробуй чуть позже.':'ИИ недоступен.');
   }else answer=data;
  }catch{warning='Сервер недоступен.'}
 }else await new Promise(resolve=>setTimeout(resolve,300));
 if(id!==turn)return;
 if(backend){
  $('status').textContent=warning?'Локальный ответ':answer?.model||'Ответ ИИ';
  if(warning)warning+=' Отвечаю локально.\n\n';
 }
 answer??=local(log.length===1&&/^(да|нет|наверное|не знаю|быстрее|медленнее|так же|давай|одинаково)[!.? ]*$/i.test(q)?'Влияет ли масса груза?':q,s);
 let info=rev===revision?apply(answer.action):'\n\nНастройки уже изменились. Оставил их как есть.';
 const text=answer.text+info;
 thinking.textContent=warning+text;log.push({role:'user',content:q},{role:'assistant',content:text});
 submit.disabled=false;quick(true);$('messages').scrollTop=$('messages').scrollHeight;
 if(innerWidth<=880&&info&&rev===revision-1){
  const b=document.createElement('button');b.textContent='К опыту ↑';b.onclick=()=>inst.scrollIntoView({block:'start'});$('quick').prepend(b)
 }
}
$('ask').onsubmit=e=>{e.preventDefault();ask($('question').value)};
resetChat();refresh();route();requestAnimationFrame(frame);
