import {notebook} from './stands/report.js';
import {gallery} from './stands/gallery.js';
import {worksheet} from './stands/worksheet.js';
import {installVoice} from './voice.js';
import {options,labels,identify,demonstrate} from './stands/demonstrations.js';
import {installSound} from './sound.js';
import {dashboard,participating} from './stands/pilot.js';
import {origin,home,byPath,byId,screen,reading,pageTitle} from './stands/pages.js';
import {createIcons,Mic,AudioLines,Clapperboard,Square,Volume2,ArrowRight,ArrowUpRight,ArrowLeft,ArrowUp,Sparkles,Bookmark,MessageCircle,Hand,RotateCcw,MoveUpRight,ChartSpline,Columns2,Earth,Moon,Orbit,ChevronDown,MessageSquarePlus,X,Maximize,Minimize,Pause,Play,Wind,Spline,MoveDownRight,Search,Triangle,Undo2,Trash2,Flashlight,Grid2x2,Ruler,Download,ScanEye} from 'lucide';
import {worlds} from './physics.js';
import {stage} from './renderer.js';
import {fmt} from './assistant.js';
const $=id=>document.getElementById(id),all=sel=>document.querySelectorAll(sel);
const icons=()=>createIcons({icons:{Mic,AudioLines,Clapperboard,Square,Volume2,ArrowRight,ArrowUpRight,ArrowLeft,ArrowUp,Sparkles,Bookmark,MessageCircle,Hand,RotateCcw,MoveUpRight,ChartSpline,Columns2,Earth,Moon,Orbit,ChevronDown,MessageSquarePlus,X,Maximize,Minimize,Pause,Play,Wind,Spline,MoveDownRight,Search,Triangle,Undo2,Trash2,Flashlight,Grid2x2,Ruler,Download,ScanEye}});
import {museum,stands} from './museum.js';
import {drawSpectrum as drawHero} from './stands/optics-view.js';

const sound=installSound();
const book=notebook(ask);
const catalog=museum($,icons),sessions=new Map();
const hero=stage($('heroStage')),lab=stage($('labStage'));
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let disposeGallery=()=>{};
let page='home',stand,s,revision=0;
function refresh(manual=true){
 if(manual){
  revision++;
  if(!$('narration').hidden)interrupt(true)
 }
 const world=stand.sync(s,$);
 if(stand.guide){syncGuide();trackScreen()}
 book.mount(currentPage,stand,s,participating());
 if(stand.editor){paint();return}
 for(const name in worlds)$(name).setAttribute('aria-pressed',world===name);
 $('gravity').textContent=fmt(worlds[world][1])+' м/с²';
 $('play').innerHTML=s.playing?'<i data-lucide="pause"></i>':'<i data-lucide="play"></i>';
 $('play').setAttribute('aria-label',$('play').title=s.playing?'Пауза':s.finished?'Запустить снова':'Пуск');
 $('rate').textContent=String(s.rate).replace('.',',')+'×';
 for(const key of ['force','graph'])$(key).setAttribute('aria-pressed',s[key]);
 $('plot').hidden=!s.graph;
 icons();paint();
}
function paint(){
 if(page!=='lab')return;
 stand.paint(s,lab,$);sound.updateScene(stand.id,s);if(!stand.editor)$('timer').textContent=fmt(s.t)+' с';
}
function mount(){
 s=sessions.get(stand.id)??stand.create(reduced);
 if(stand.open)stand.open(s,currentPage.mode,params,visits.get(history.state?.visit));
 sessions.set(stand.id,s);
 $('lab').dataset.stand=stand.id;$('labTitle').textContent=currentPage.name;
 $('lab').querySelector('.save').dataset.save=currentPage.id;
 $('question').value='';conversations.clear();
 $('labStage').setAttribute('aria-label',stand.name+'. '+stand.tagline);
 const host=$('labStage');
 host.onpointerdown=host.onpointerup=host.onpointermove=host.onpointercancel=host.onlostpointercapture=null;
 host.style.cssText='';
 $('editorDock').inert=false;$('editorDock').classList.remove('tg-locked');$('theory').hidden=false;
 $('result').hidden=true;$('result').replaceChildren();$('theory').open=false;
 catalog.setHall(stand.halls[0]);
 for(const id of ['editorHead','editorDock','controls'])$(id).onclick=null;
 $('controls').oninput=$('editorDock').oninput=null;
 $('editorDock').replaceChildren();$('editorHead').replaceChildren();$('plot').hidden=true;
 $('settingsTitle').textContent=stand.editor?'Свет и оптика':'Условия опыта';
 if(!stand.editor)$('extra').innerHTML='<i data-lucide="'+stand.extra[1]+'"></i> '+stand.extra[2];
 $('extra').dataset.action=stand.extra?.[0]||'';$('graphLabel').textContent=stand.label||'';$('graphTypes').hidden=stand.id!=='pendulum';
 stand.bind(s,{$,refresh,paint,feedback:sound.feedback});catalog.stars();resetChat();refresh()
}
$('play').onclick=()=>{if(stand.editor)return;if(s.finished)stand.restart(s);s.playing=!s.playing;refresh()};
$('restart').onclick=()=>{stand.restart(s);refresh()};
$('reset').onclick=()=>{if(stand.editor){stand.restart(s);refresh();return}Object.assign(s,stand.create(reduced),{changed:false,guess:null,last:null});refresh()};
$('rate').onclick=()=>{const rates=[1,.5,.25,2];s.rate=rates[(rates.indexOf(s.rate)+1)%4];refresh()};
for(const key of ['force','graph'])$(key).onclick=()=>{s[key]=!s[key];refresh()};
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
document.addEventListener('keydown',e=>{if(e.key==='Escape'){inst.classList.remove('full');full()}if(e.code==='Space'&&page==='lab'&&!stand.editor&&e.target===document.body&&!$('dialog').open){e.preventDefault();$('play').click()}});
let last=0,start=0,lastHero=0;
function frame(now){
 const dt=Math.max(0,(now-last)/1000);last=now;
 if(!document.hidden){
  if(page==='home'&&(!lastHero||(!reduced&&now-lastHero>=32))){start+=Math.min(.07,(now-lastHero)/1000);drawHero(hero,start);lastHero=now}
  if(page==='lab'&&s.playing&&!$('dialog').open){advance(Math.min(.2,dt)*s.rate)}
 }
 requestAnimationFrame(frame)
}
document.addEventListener('visibilitychange',()=>last=performance.now());
new ResizeObserver(()=>{lastHero=0;paint()}).observe($('view'));
new ResizeObserver(()=>{if(stand?.editor&&page==='lab')paint()}).observe($('editorHead'));
new ResizeObserver(()=>lastHero=0).observe($('heroStage'));

const visits=new Map(),fileMode=location.protocol==='file:';
let currentPage,params;
function address(d,search='',replace=false){
 const url=(fileMode?'#':'')+d.path+search;
 history[replace?'replaceState':'pushState']({visit:crypto.randomUUID?.()??Math.random().toString(36)},'',url)
 window.dispatchEvent(new Event('tyklab-navigation'))
}
function describePage(d){
 currentPage=d;
 document.title=pageTitle(d);
 $('about').classList.toggle('active',d.id==='about');
 for(const id of ['home','saved']){
  const title=$(id).querySelector('h1,h2'),tag=id===d.id?'H1':'H2';
  if(title.tagName!==tag){
   const el=document.createElement(tag);el.innerHTML=title.innerHTML;title.replaceWith(el)
  }
 }
 document.querySelector('link[rel=canonical]').href=origin+d.path;
 document.querySelector('meta[name=description]').content=d.desc;
 document.querySelector('meta[name=robots]').content=d.id==='saved'?'noindex':'index,follow';
 $('reading').innerHTML=d===home?'':reading(d);
 if(stand){
  $('labTitle').textContent=d.name;
  $('lab').querySelector('.save').dataset.save=d.id
 }
}
// Preserve individual visits without serialising photos or conversations into the URL.
function trackScreen(){
 const d=screen(stand.id,activeGuide.key);
 if(d&&d!==currentPage){
  address(d);describePage(d);catalog.stars()
 }
 visits.set(history.state?.visit,stand.capture(s));
 if(visits.size>80)visits.delete(visits.keys().next().value)
}
function route(){
 disposeGallery();
 interrupt();sound.leave();book.leave();
 turn++;controller?.abort();
 if(inst.classList.contains('full'))inst.classList.remove('full');
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 const [hash,legacyQuery='']=location.hash.slice(1).split('?');
 const legacy=hash==='imaging'?screen('imaging',new URLSearchParams(legacyQuery).get('mode'))||byId.get('projector'):byId.get(hash);
 const d=legacy||(fileMode?byPath.get(hash):byPath.get(location.pathname))||home;
 params=legacy||fileMode?legacyQuery:location.search.slice(1);
 if(legacy||!history.state?.visit)address(d,params?'?'+params:'',true);
 stand=stands.find(item=>item.id===d.stand);
 page=stand?'lab':d===home?'home':d.id==='saved'?'saved':'room';
 for(const id of ['lab','home','saved'])$(id).hidden=page!==id;
 for(const id of ['home','saved'])$(id+'Tab').classList.toggle('active',page===id);
 document.body.dataset.page=page;
 if($('dialog').open)$('dialog').close();
 describePage(d);
 if(d.id==='pilot')dashboard($('reading'),next=>{address(next);route()},()=>sessions.delete('tour'));
 if(stand)mount();
 full();window.scrollTo(0,0);lastHero=0;last=performance.now();paint()
}
addEventListener('popstate',route);
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href]');
 if(!a||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||a.target||a.download||a.origin!==location.origin)return;
 const d=byPath.get(fileMode?a.getAttribute('href'):a.pathname);
 if(!d)return;
 e.preventDefault();
 if(d!==currentPage||a.search!==location.search){address(d,a.search);route()}
 else window.scrollTo(0,0)
});
function guide(){
 const focus=()=>{if(innerWidth<=880)$('assistant').scrollIntoView({block:'center'});$('question').focus({preventScroll:true})};
 if(stand)focus();
 else{
  catalog.guide();
  for(const a of $('content').querySelectorAll('a'))a.addEventListener('click',()=>requestAnimationFrame(focus))
 }
}
$('introBtn').onclick=$('guideBtn').onclick=guide;
let backend=null,log=[],turn=0,controller=null,activeGuide,greeting;
const conversations=new Map();
function status(){
 if(participating()){$('mode').textContent='Маршрут группы · ответы Вектора на устройстве';$('status').textContent='Локальный помощник';return}
 $('mode').textContent=backend?'Сообщения и настройки опыта получает '+backend.provider+'. Не вводи личные данные.':'Локальный режим · без подключения к ИИ';
 $('status').textContent=backend?'Модель настроена':'Помощник музея';
}
status();
async function connect(){
 if(!location.protocol.startsWith('http')||!navigator.onLine){backend=null;status();return}
 try{
  const result=await fetch('/api/status');
  const conf=await result.json();backend=conf.enabled?conf:null;
 }catch{backend=null}
 status()
}
connect();addEventListener('online',connect);addEventListener('offline',connect);
function bubble(text,me=false){
 const el=document.createElement('div');el.className='bubble'+(me?' me':'');el.textContent=text;$('messages').append(el);
 $('messages').scrollTop=$('messages').scrollHeight;return el
}
function quick(next=false){
 const texts=activeGuide.quick[+next];
 $('quick').replaceChildren();for(const t of participating()?texts:[...texts,'Открой лабораторную работу']){const b=document.createElement('button');b.textContent=t;b.onclick=()=>ask(t);$('quick').append(b)}
}
function resetChat(history=[]){
 interrupt();voice.remember('');mountVoice();worksheet(stand,s);
 disposeGallery();disposeGallery=gallery(stand.id==='imaging'?s.p.mode:'',$('gallery'));
 const help={pendulum:'Перетащи шар и отпусти его',hooke:'Потяни оранжевый груз вверх или вниз',optics:'Перетащи прибор. Поверни его за оранжевую ручку','free-fall':'Под полем можно задать направление броска стрелкой'};
 const tips={binoculars:'Веди пальцем по левой картинке, чтобы навести бинокль',telescope:'Наведи телескоп по левой картинке или двигай окуляр',microscope:'Перетащи препарат на левой картинке или двигай окуляр',camera:'Сдвинь сенсор на схеме',projector:'Передвигай слайд, линзу и экран на схеме',bench:'Сдвигай предмет, линзы и экран за вертикальные линии',mirror:'Передвигай предмет по горизонтали на схеме'};
 const hint=help[stand.id]||(stand.id==='imaging'?tips[s.p.mode]:stand.id==='tour'?$('tg-drag')?.textContent:'');
 $('touchGuide').hidden=!hint;$('touchGuide').textContent=hint||'';
 turn++;controller?.abort();$('messages').replaceChildren();$('ask').querySelector('button').disabled=false;
 activeGuide=stand.guide?.(s)??stand;
 $('question').placeholder=activeGuide.prompt;
 status();log=history.slice();
 for(const entry of log)bubble(entry.content,entry.role==='user');
 greeting=bubble(activeGuide.hello);quick();
 if(!stand.guide)log.push({role:'assistant',content:activeGuide.hello})
}
function syncGuide(){
 const next=stand.guide(s);
 if(next.key!==activeGuide.key){
  conversations.set(activeGuide.key,log.slice(-16));
  resetChat(conversations.get(next.key));
  return
 }
 const changed=next.quick[0].join('\n')!==activeGuide.quick[0].join('\n');
 if(next.hello!==activeGuide.hello)greeting.textContent=next.hello;
 $('question').placeholder=next.prompt;
 activeGuide=next;
 if(changed)quick(log.length>0)
}
$('clearChat').onclick=()=>resetChat();
$('theory').ontoggle=()=>{if($('theory').open)paint()};
function apply(act={},scripted=false){
 if(act.reset&&!stand.editor)Object.assign(s,stand.create(reduced),{changed:false,guess:null,last:null});
 const detail=stand.apply(s,act);
 if(!stand.editor&&(act.restart||s.finished&&act.playing))stand.restart(s);
 if([.25,.5,1,2].includes(act.rate))s.rate=act.rate;
 for(const k of ['graph','force','playing'])if(typeof act[k]==='boolean')s[k]=act[k];
 if(typeof act.theory==='boolean')$('theory').open=act.theory;
 refresh(!scripted);
 return (detail?'\n\n'+detail:'')+(s.pending?'\nНажми «Новый запуск», чтобы проверить новые условия.':'');
}
const voice=installVoice({sound,locked:participating,send:q=>ask(q,true),interrupt});
let running=false,waiting=null;
function interrupt(keepPlaying=false){
 if(!$('narration').hidden)status();
 if(keepPlaying!==true&&running&&s?.playing){s.playing=false;refresh(false)}
 if($('ask').querySelector('[type=submit]').disabled){
  controller?.abort();turn++;
  $('ask').querySelector('[type=submit]').disabled=false;
  const last=$('messages').lastElementChild;
  if(last?.textContent==='Думаю…')last.textContent='Остановлено.';
  if($('labReply')?.textContent==='Разбираю данные…')$('labReply').textContent='Разбор остановлен.'
 }
 running=false;waiting=null;
 document.querySelector('.vectorFocus')?.classList.remove('vectorFocus');
 $('narration').hidden=true;$('demoList').hidden=true;
 voice.cancel()
}
function mountVoice(){
 const list=$('demoList');list.replaceChildren();
 for(const key of options(stand.id,s)){
  const b=document.createElement('button');b.textContent=labels[key];
  b.onclick=()=>ask('Покажи опыт «'+labels[key]+'»',false,key);list.append(b)
 }
 voice.render()
}
$('showDemo').onclick=()=>{$('demoList').hidden=!$('demoList').hidden};
$('endDemo').onclick=interrupt;
function waitForStep(step,signal){
 return new Promise(resolve=>{
  function done(){
   signal.removeEventListener('abort',done);clearTimeout(timer);waiting=null;resolve()
  }
  signal.addEventListener('abort',done,{once:true});
  let timer;
  if(step.land||step.until){
   waiting={until:step.until,done};s.playing=true;refresh(false)
  }else timer=setTimeout(done,Math.min(8500,Math.max(2400,step.say.length*48)))
 })
}
function advance(dt){
 if(waiting?.until)dt=Math.min(dt,Math.max(0,waiting.until-s.t));
 if(book.recording())book.advance(dt);
 else stand.tick(s,dt);
 if(waiting&&(s.finished||waiting.until!==undefined&&s.t>=waiting.until-1e-8)){
  s.playing=false;refresh(false);waiting.done()
 }else if(s.finished)refresh(false);else paint()
}
async function present(key,q,thinking,signal){
 running=true;voice.setBusy(true);
 $('endDemo').title=$('endDemo').ariaLabel='Остановить показ';
 $('narration').hidden=false;$('cue').textContent='Вектор  /  '+labels[key];
 $('status').textContent='Показываю опыт';
 let lines=[];
 for(const step of demonstrate(key,s)){
  if(signal.aborted)return;
  document.querySelector('.vectorFocus')?.classList.remove('vectorFocus');
  if(step.action)apply(step.action,true);
  if(step.focus)$(step.focus)?.classList.add('vectorFocus');
  if(step.say){
   $('caption').textContent=step.say;lines.push(step.say);
   thinking.textContent=lines.join('\n\n');$('messages').scrollTop=$('messages').scrollHeight;
   if(lines.length===1)inst.scrollIntoView({block:'start'});
   const spoken=await voice.say(step.say,signal);
   if(signal.aborted)return;
   if(spoken)continue
  }
  await waitForStep(step,signal);
  if(signal.aborted)return
 }
 log.push({role:'user',content:q},{role:'assistant',content:lines.join('\n')});
 running=false;$('ask').querySelector('[type=submit]').disabled=false;
 $('endDemo').title=$('endDemo').ariaLabel='Закрыть итог';
 voice.remember(lines.at(-1));$('cue').textContent='Вектор  /  Итог';$('status').textContent='Показ завершён';
 voice.setBusy(false);quick(true)
}
async function ask(q,spoken=false,demo,labQuestion=false){
 q=q.trim();if(!q)return;
 const submit=$('ask').querySelector('[type=submit]');if(submit.disabled&&!running){
  if(labQuestion)$('labReply').textContent='Я ещё отвечаю на предыдущий вопрос. Подожди немного и спроси снова.';
  return
 }
 interrupt();
 if(spoken)q=q.replace(/^вектор[,.!\s]+/iu,'').trim()||q;
 const report=!demo&&book.guidance(q,labQuestion);
 const target=!report&&byId.get(stand.destination?.(q));
 if(target&&target!==currentPage){address(target);route()}
 submit.disabled=true;$('question').value='';
 const id=++turn,rev=revision,wasFinished=s.finished;controller=new AbortController();
 bubble(q,true);const thinking=bubble('Думаю…');let answer,warning='';
 const key=!report&&(demo||((!target||spoken||!/^(покажи перо и ядро|открой)/i.test(q))&&identify(q,options(stand.id,s))));
 if(key)return present(key,q,thinking,controller.signal);
 if(spoken||voice.audible())voice.setBusy(true);
 if(stand.id==='tour')s.help=true;
 const remote=backend&&!participating()&&(!report||report.lab);
 if(remote){
  try{
   const state=report?{stand:stand.id,lab:report.lab}:{stand:stand.id,time:s.t,rate:s.rate,playing:s.playing,graph:s.graph,force:s.force,theory:$('theory').open,...stand.snapshot(s)};
   const res=await fetch('/api/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q,state,readAloud:voice.audible(),history:report?[]:log.slice(-8)}),signal:controller.signal});
   const data=await res.json();
   if(!res.ok){
    const reason={disabled_key:'Ключ API отключён у провайдера.',invalid_key:'Провайдер отклонил ключ API.',billing:'Проверь баланс API.',forbidden:'Провайдер запретил доступ.',model_missing:'Проверь название модели и адрес API.',rate_limit:'Превышен лимит запросов.',timeout:'Модель не успела ответить.'};
    if(data.error==='ip_limit')warning='Лимит ИИ для этого IP исчерпан. Попробуй через '+(data.retry<60?data.retry+' с':Math.ceil(data.retry/60)+' мин')+'.';
    else warning=reason[data.error]||(data.error==='busy'?'Сейчас много вопросов. Попробуй чуть позже.':'ИИ недоступен.');
   }else answer=data;
  }catch{warning='Сервер недоступен.'}
 }else if(!report)await new Promise(resolve=>setTimeout(resolve,300));
 if(id!==turn)return;
 if(remote){
  $('status').textContent=warning?'Локальный ответ':answer?.model||'Ответ ИИ';
  if(warning)warning+=' Отвечаю локально.\n\n';
 }
 if(report){
  let text=warning+(answer?.text||report.text);
  if(report.show&&!report.show(text))text='Таблица изменилась. Задай вопрос ещё раз по новым данным.';
  thinking.textContent=text;submit.disabled=false;voice.setBusy(false);voice.remember(text);voice.say(text,controller.signal);
  sound.reply();$('messages').scrollTop=$('messages').scrollHeight;return
 }
 answer??=stand.local(q,s);
 // A response can arrive after impact. Never launch another trial by accident.
 if(!wasFinished&&s.finished&&answer.action?.playing&&!answer.action.restart&&!answer.action.reset)delete answer.action.playing;
 const current=rev===revision;
 if(current&&answer.demo&&options(stand.id,s).includes(answer.demo))return present(answer.demo,q,thinking,controller.signal);
 if(current&&stand.prepare)answer.action=stand.prepare(q,s.p,answer.action);
 if(current&&stand.id==='pendulum'&&/график/i.test(q)&&!/скрой|убери|выключи|не меняй|только объясни/i.test(q)){
  const curve=/кинетич/i.test(q)?'kinetic':/потенциал/i.test(q)?'potential':/энерг/i.test(q)?'total':/скорост/i.test(q)?'velocity':/угл/i.test(q)?'angles':null;
  if(curve)answer.action={...answer.action,graph:true,curve}
 }
 const info=current?apply(answer.action):'';
 // A command can move the conversation to another screen during apply().
 if(!thinking.isConnected){
  bubble(q,true);$('messages').append(thinking);
  if(backend&&!participating())$('status').textContent=warning?'Локальный ответ':answer.model||'Ответ ИИ'
 }
 const response=current&&stand.answer?stand.answer(answer.text,s,q,answer.action||{}):answer.text;
 const text=current?response+info:'Настройки уже изменились. Оставил их как есть. Повтори вопрос для нового опыта.';
 thinking.textContent=warning+text;sound.reply();log.push({role:'user',content:q},{role:'assistant',content:text});
 submit.disabled=false;quick(true);voice.setBusy(false);
 voice.remember(current?response:text);
 // A guide change inside apply() resets the old chat and its request signal.
 if(controller.signal.aborted)controller=new AbortController();
 if(current)voice.say(response,controller.signal);
 $('messages').scrollTop=$('messages').scrollHeight;
 if(spoken&&current&&Object.keys(answer.action||{}).length)(answer.action.theory?$('theory'):inst).scrollIntoView({block:'start'});
 if(innerWidth<=880&&Object.keys(answer.action||{}).length&&rev===revision-1){
  const b=document.createElement('button');b.textContent=answer.action.theory?'К формулам ↑':'К опыту ↑';b.onclick=()=>(answer.action.theory?$('theory'):inst).scrollIntoView({block:'start'});$('quick').prepend(b)
 }
}
inst.addEventListener('click',e=>{
 if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
 if(!participating()&&((stand?.id==='tour'&&e.target.closest('[data-op="save"]'))||(stand?.id==='hooke'&&e.target.closest('[data-op="mark"]'))))book.take()
});
$('ask').onsubmit=e=>{e.preventDefault();ask($('question').value)};
route();requestAnimationFrame(frame);
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){
 navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>{});
}

let installPrompt;
const installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
if(!installed&&location.protocol.startsWith('http')&&'serviceWorker' in navigator)$('install').hidden=false;
addEventListener('beforeinstallprompt',event=>{
 event.preventDefault();installPrompt=event;$('install').hidden=false
});
addEventListener('appinstalled',()=>{$('install').hidden=true});
$('install').onclick=async()=>{
 if(installPrompt){
  const event=installPrompt;installPrompt=null;await event.prompt();return
 }
 $('content').innerHTML='<section><h2>ТыкЛаб на телефоне</h2><p><strong>iPhone и iPad</strong><br>Открой сайт в Safari. Нажми «Поделиться», затем «На экран Домой». Выбери «Открыть как веб-приложение», если есть такой пункт.</p><p><strong>Android</strong><br>В меню Chrome выбери установку приложения или добавление на главный экран.</p><p>После первого открытия и загрузки стендов можно проводить опыты без сети. Для разговора с моделью Вектору нужен интернет.</p></section>';
 $('dialog').showModal()
};
