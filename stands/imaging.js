import {instruments,instrumentUI,instrumentParams,insight,instrumentTheory,presets} from './instrument-ui.js';
import {trackable} from './instrument-view.js';
import {scope,advanced,projection,folded,porroSteps,encodeScene,decodeScene,base,calculate,vision,describe,update,validateImage,objects,eyes,modes,fmt,sign,clamp,rnd,limits} from './image-model.js';
import {display,orientation} from './image-art.js';
import {diagram} from './image-view.js';
import {localImage,prepareImage,imageGuide} from './image-agent.js';
import {screen} from './pages.js';
const key='tyklab.image.v1';
function load(){
 try{const p=validateImage(JSON.parse(localStorage.getItem(key)));return update(base(p.mode||'projector'),p)}
 catch{return base('projector')}
}
function persist(s){try{localStorage.setItem(key,JSON.stringify(s.p))}catch{}}
function message(e){
 return ({index:'При такой кривизне фокус вышел за пределы 4–40 см. Сначала измени фокус линзы.',virtual:'На экране нет действительного изображения. Попробуй собирающую линзу и отодвинь предмет дальше её фокуса.',range:'Место резкости вне диапазона экрана 2–160 см. Измени расстояние до предмета или фокус.',power:'Силы очков в этой модели не хватает. Измени расстояние или аккомодацию.',tubes:'Для настройки бинокля включи объектив и окуляр. Их фокусные расстояния в сумме должны давать хотя бы 2 см.',save:'Сначала запомни одну из настроек.',undo:'Нет предыдущего изменения.'})[e.message]||'Проверь диапазоны параметров на стенде.'
}
function remember(s,prev){
 if(JSON.stringify(s.p)!==JSON.stringify(prev)){
  s.undo.push(prev);if(s.undo.length>40)s.undo.shift();persist(s)
 }
}
function change(s,action){
 const op=validateImage(action),prev=s.p;
 if(op.undo){if(!s.undo.length)throw Error('undo');s.p=s.undo.pop();persist(s);return}
 if(op.save){s.saved=s.p;return}
 if(op.swap){
  if(!s.saved)throw Error('save');
  [s.p,s.saved]=[s.saved,s.p]
 }else s.p=update(s.p,op);
 s.replay=op.traceRay===true;
 remember(s,prev)
}
const selectOptions=obj=>Object.entries(obj).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('');
const buttons=(attr,obj)=>Object.entries(obj).map(([k,v])=>'<button data-'+attr+'="'+k+'">'+v+'</button>').join('');
const toggle=(key,text)=>'<button data-toggle="'+key+'">'+text+'</button>';
const action=(key,text)=>'<button data-do="'+key+'">'+text+'</button>';
const control=(key,text,step=.5,min=limits[key][0],max=limits[key][1])=>
 '<label class="imgSlider"><span>'+text+' <output id="imVal'+key+'"></output></span><input aria-label="'+text+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-param="'+key+'"></label>';
const group=(...nodes)=>'<div class="imgGroup">'+nodes.join('')+'</div>';
function inputs(p){
 if(advanced(p))return instrumentParams(p,{control});
 if(p.mode==='eye')return group(buttons('eye',eyes))+
  '<div class="imgParams">'+control('defect','Рефракция',.25)+control('power','Очки',.125)+control('near','До предмета',.25)+control('accommodation','Аккомодация',.25)+control('pupil','Зрачок',.5)+'</div>'+
  group(action('far','Вдаль'),action('read','Читать с 25 см'));
 if(p.mode==='binoculars')return group(toggle('objective','Объектив'),toggle('ocular','Окуляр'),action('empty','Разобрать'))+
  '<div class="imgParams">'+control('length','Между линзами',.1)+control('fo','Фокус объектива')+control('fe','Фокус окуляра',.25,2,10)+control('aperture','Диаметр',.1)+'</div>'+
  group(action('kepler','Кеплер'),action('galileo','Галилей'),action('invert','Сменить окуляр'));
 const mirror=p.mode==='mirror';
 return (mirror?group(buttons('mirror',{concave:'Вогнутое',flat:'Плоское',convex:'Выпуклое'})):
  group(toggle('first','Линза 1'),action('invert','+ / −'),toggle('second','Линза 2'),action('invert2','+ / −'),action('empty','Разобрать')))+
  '<div class="imgParams">'+control('u',p.mode==='projector'?'До слайда':'До предмета',.5)+control('f',mirror?'Фокус зеркала':'Фокус линзы 1',.5,4,40)+control('screen','До экрана',.5)+control('diameter','Диаметр',.5)+(p.mode==='bench'?control('index','Показатель стекла',.01):'')+
  (mirror?'':control('gap','Между линзами')+control('f2','Фокус линзы 2',.5,4,40))+'</div>'+
  group(toggle('virtual','Расчётный образ'),toggle('principal','Главные лучи'),toggle('flip','Перевернуть'),...(mirror?[]:[action('twoF','Предмет в 2F'),action('loupe','Лупа')]));
}
function theory(p,m){
 const eq=s=>'<div class="formula">'+s+'</div>';
 const box=(head,body)=>'<div class="calc blue"><strong>'+head+'</strong>'+body+'</div>';
 if(advanced(p))return instrumentTheory(p,m,box,eq);
 if(p.mode==='eye'){
  const t=vision(p,false),l=m.lens,correction=p.glasses?p.power:0;
  return box('Как сдвигается фокус',eq('Pгл = 60 + A = 60 + '+fmt(p.accommodation)+' = <b>'+fmt(l)+' дптр</b>')+
   eq('L = Pочк − 1/u = '+fmt(correction,4)+' − '+fmt(p.near)+' = <b>'+fmt(correction-p.near,4)+' дптр</b>')+
   eq('L₁ = L / (1 − 0,012L) ≈ <b>'+fmt(m.atEye,4)+' дптр</b>')+
   eq('v = 1000 / (Pгл + L₁) ≈ 1000 / ('+fmt(l)+' + ('+fmt(m.atEye,4)+')) ≈ <b>'+fmt(m.focus*1000,3)+' мм</b>')+
   eq('До сетчатки = 1000 / (60 + ('+fmt(p.defect)+')) ≈ <b>'+fmt(m.retina*1000,3)+' мм</b>')+
   eq('Сдвиг без очков '+sign(t.delta,3)+' мм · сейчас <b>'+sign(m.delta,3)+' мм</b>'))+
   '<p>Знак «−» означает фокус перед сетчаткой, «+» — за ней. При аккомодации глаз увеличивает оптическую силу для работы вблизи. Очки находятся в 12 мм от эквивалентной линзы глаза.</p>'+
   '<p>Это упрощённый глаз с одной линзой в воздухе. Таблица иллюстрирует размытие, а не измеряет остроту зрения. Значения для модели не подходят для выбора настоящих очков.</p>'
 }
 if(p.mode==='binoculars'){
  const formula=m.target===null?'Включи обе линзы, чтобы получить угловое увеличение.':
   eq('L₀ = fоб + fок = '+fmt(p.fo)+' + ('+fmt(p.fe)+') = <b>'+fmt(m.target)+' см</b>')+
   eq('Γ₀ = −fоб / fок = −'+fmt(p.fo)+' / ('+fmt(p.fe)+') ≈ <b>'+fmt(m.nominal)+'×</b>')+
   eq('ΔL = '+fmt(p.length)+' − '+fmt(m.target)+' = <b>'+sign(p.length-m.target)+' см</b>');
  return box('Для объекта вдали при точной настройке',formula+(m.nominal!==null?eq('Γ с учётом призм = '+(p.prisms?'−1':'1')+' × ('+fmt(m.nominal)+') ≈ <b>'+sign((p.prisms?-1:1)*m.nominal)+'×</b>'):''))+
   '<p>Минус у увеличения показывает поворот на 180°. Призмы разворачивают картинку ещё раз. Окуляр Галилея рассеивающий, поэтому даёт прямую картинку без призм.</p><p>Вид изнутри показывает осевой луч в одном канале. Каждая призма Порро дважды отражает его внутри стекла. Вторая стоит поперёк первой. Четыре отражения одновременно складывают длинный путь света и поворачивают поле на 180°. Миниатюры показывают ориентацию поля в общих осях. Это не три отдельных экрана внутри бинокля.</p><p>Для расчёта фокуса путь развёрнут в прямую. L — эквивалентное расстояние в воздухе. Толщина стекла, стереозрение и аберрации не учитываются. Диаметр определяет ширину пучка. Вне фокуса показана оценка размытия для расслабленного глаза.</p>'
 }
 const single=!m.second;
 const v=m.v===null?'∞':fmt(m.v,3)+' см';
 let lines='';
 if(single){
  const f=m.k?fmt(p.f):'∞';
  lines+=eq('1/v = 1/f − 1/u = 1/('+f+') − 1/'+fmt(p.u)+' ≈ <b>'+fmt(m.c*-1,5)+' см⁻¹</b>')+
   eq('v = <b>'+v+'</b>');
  if(m.mag!==null)lines+=eq('M = −v / u ≈ −('+fmt(m.v,3)+') / '+fmt(p.u)+' ≈ <b>'+fmt(m.mag,3)+'×</b>');
  if(m.mirror&&!p.flat)lines+=eq('R = 2f = 2 × ('+fmt(p.f)+') = <b>'+fmt(m.radius)+' см</b>')
 }else{
  const c=1/p.u-m.k;
  lines+=eq('C₁ = 1/u − 1/f₁ ≈ <b>'+fmt(c,5)+' см⁻¹</b>')+
    eq('A = 1 + d C₁ = 1 + '+fmt(p.gap)+' × ('+fmt(c,5)+') ≈ <b>'+fmt(m.a,4)+'</b>')+
    eq('C = C₁ − A/f₂ ≈ '+fmt(c,5)+' − '+fmt(m.a,4)+' / ('+fmt(p.f2)+') ≈ <b>'+fmt(m.c,5)+' см⁻¹</b>')+
    eq('v = −A/C ≈ <b>'+v+'</b>')+(m.mag===null?'':eq('M = 1/(u C) ≈ 1 / ('+fmt(p.u)+' × '+fmt(m.c,5)+') ≈ <b>'+fmt(m.mag,3)+'×</b>'))
 }
 if(p.mode==='bench'&&p.first)lines+=eq('f₁ = R / [2(n − 1)] ≈ '+fmt(m.radius,3)+' / [2 × ('+fmt(p.index,2)+' − 1)] ≈ <b>'+fmt(p.f,3)+' см</b>');
 return box(single?'Положение и размер изображения':'Две оптические плоскости',lines)+
  '<p>u — расстояние от предмета до первого прибора, v отсчитываем от последнего по ходу света. У мнимого образа v отрицательно. Если M отрицательно, верх и низ меняются местами. У зеркала отражение также меняет ориентацию по горизонтали.</p>'+
  box('Радиус размытия на экране',eq('r = D/2 · |A + s C| ≈ '+fmt(p.diameter/2)+' × |'+fmt(m.a,4)+' + '+fmt(p.screen,3)+' × ('+fmt(m.c,5)+')| ≈ <b>'+fmt(m.blur,3)+' см</b>'))+
  '<p>D — диаметр входного отверстия, s — до экрана. A и C описывают высоту и наклон луча от осевой точки на выходе при единичной высоте на входе. Модель тонких линз и сферических зеркал использует малые углы. Учитывается расфокусировка, без дифракции, аберраций и изменения яркости.</p>'
}
function lesson(p,m){
 if(instruments(p))return insight(p,m);
 if(p.mode==='eye'){
  const guide=p.glasses&&p.rays&&Math.abs(p.power)>.001?' Розовый пунктир показывает, как шли бы лучи без очков.':'';
  if(m.sharp){
   const why=p.glasses&&p.defect<0&&p.power<0?'Рассеивающая линза уменьшила сходимость лучей и отодвинула фокус назад. ':p.glasses&&p.defect>0&&p.power>0?'Собирающая линза помогла лучам встретиться раньше. ':'';
   return why+'Фокус на сетчатке. Попробуй читать с 25 см и верни резкость аккомодацией.'+guide
  }
  return (m.delta<0?'Лучи уже пересеклись до сетчатки. Нужна меньшая собирающая сила.':'На сетчатке лучи ещё не сошлись. Нужна большая собирающая сила.')+guide
 }
 if(folded(p))return 'Призмы складывают длинный путь света в короткий корпус и поворачивают изображение на 180°. Убери их и сравни вид в окуляре. Увеличение задают линзы.';
 if(p.mode==='binoculars')return !p.objective||!p.ocular?'Включи объектив, затем окуляр. Посмотри, что добавит каждая деталь.':!m.sharp?'Двигай окуляр, пока лучи после него не станут параллельны. Тогда глаз сможет смотреть вдаль без напряжения.':m.mag<0?'Изображение перевёрнуто. Переключи призмы и посмотри, что изменится.':'Изображение прямое. Коснись детали на левой картинке, чтобы направить на неё бинокль.';
 if(m.type==='infinity')return 'Лучи от одной точки идут параллельно. Резкую картинку на конечном расстоянии получить не удастся.';
 if(m.type==='virtual')return 'Пересекаются только пунктирные продолжения лучей. Переключи «Расчётный образ» и сравни с экраном.';
 if(m.type==='surface')return 'Лучи пересекаются прямо в плоскости второй линзы.';
 if(p.virtual)return 'Здесь показан расчётный образ. Выключи этот режим, чтобы исследовать резкость на экране.';
 if(!m.sharp)return (m.v>p.screen?'Отодвинь экран дальше от прибора.':'Подвинь экран ближе к прибору.')+' Когда лучи сойдутся на экране, детали станут резкими.';
 return m.mag<0&&!p.flip?'Верх и низ поменялись местами. Переверни слайд, чтобы получить прямую картинку.':'Экран в фокусе. Попробуй изменить размер изображения и восстановить резкость.'
}

function binocularTools(){
 return '<div id="imBin" hidden><div class="imgGroup binModes">'+action('inside','Изнутри')+action('unfold','Линзы и фокус')+toggle('prisms','Призмы')+action('trace','▶ Путь луча')+'</div>'+
  '<div id="imWalk"><div class="imSteps">'+['Объектив','Призма 1','Призма 2'].map((name,i)=>'<button data-porro="'+(i+1)+'"><canvas aria-hidden="true"></canvas><span>'+name+'</span></button>').join('')+'</div>'+
  '<p id="imPathText" aria-live="polite"></p></div></div>'
}
function bind(s,{$,refresh,feedback}){
 $('choose').hidden=true;$('hint').hidden=true;
 $('settingsTitle').textContent='Конструктор';
 $('editorHead').innerHTML='<div class="imTabs">'+Object.entries(modes).map(([k,v])=>'<a href="'+screen('imaging',k).path+'" data-mode="'+k+'">'+v+'</a>').join('')+'</div><div class="imPair">'+
  ['Before','After'].map(k=>'<div><div class="imCaption" id="imTitle'+k+'"></div><canvas id="im'+k+'"></canvas></div>').join('')+'</div>';
 $('editorDock').innerHTML=binocularTools()+'<div id="imExtra" hidden></div><p id="imInsight" hidden></p><div id="imStatus"></div><div id="imEyeTools" hidden><label><input type="checkbox" id="imGlasses"> В очках</label><label><input type="checkbox" id="imMagnify"> Увеличить отклонения</label></div><div id="imFast"></div><div class="imgGroup imBar"><button id="imFocus" data-do="focus"></button>'+toggle('rays','Лучи')+toggle('scale','Шкала')+action('undo','Отменить')+'</div><div id="imError" role="status" hidden></div>';
 $('controls').innerHTML='<div class="imgGroup imSubject"><label>Предмет <select id="imObject">'+selectOptions(objects)+'</select></label><button id="imPhoto">Свой слайд</button><input id="imFile" type="file" accept="image/png,image/jpeg,image/webp" hidden>'+action('save','Запомнить')+action('swap','Сравнить')+'<button id="imCopy">Ссылка на опыт</button></div><div id="imShare" hidden><label>Ссылка на настройки без личного слайда<input type="text" readonly id="imURL"></label></div><div id="imInputs"></div><p id="imLesson"></p><p id="imSafety" hidden>Учебная модель. Для подбора реальных очков нужен специалист.</p><a class="imLink" href="/optics/laser/">Открыть стол с лазером и призмами ↗</a>';
 if(s.movie){cancelAnimationFrame(s.movie);s.movie=0}
 s.lastMode='';s.cache='';
 $('imGlasses').onchange=e=>{
  const on=e.target.checked,match=vision(s.p).match;
  act(on&&!s.p.power&&match>=-10&&match<=12?{focus:true}:{glasses:on})
 };
 $('imMagnify').onchange=e=>act({magnify:e.target.checked});
 let timer;
 function act(op){
  try{change(s,op);if(op.mode&&s.custom){s.custom=null;s.cache=''}$('imError').hidden=true;refresh()}
  catch(e){clearTimeout(timer);$('imError').textContent=message(e);$('imError').hidden=false;timer=setTimeout(()=>{if($('imError'))$('imError').hidden=true},4300)}
 }
 function click(e){
  const button=e.target.closest('button,a[data-mode]');if(!button)return;
  if(button.dataset.mode){
   if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||e.button)return;
   e.preventDefault()
  }
  const {mode,eye,mirror,toggle:k,do:command}=button.dataset,p=s.p;
  if(mode){if(mode!==p.mode)act({mode});return}
  if(button.dataset.porro){
   s.flight=0;
   const step=Number(button.dataset.porro);
   return act({porro:p.porro===step?0:step,rays:true})
  }
  if(command==='photo'){
   const a=document.createElement('a');a.download='tyklab.png';a.href=$('imAfter').toDataURL();a.click();return
  }
  if(command==='trace')return act({traceRay:true});
  if(eye)return act({defect:{normal:0,myopia:-3,hyperopia:3}[eye],glasses:false,power:0,near:0,accommodation:0});
  if(mirror)return act(mirror==='flat'?{flat:true}:{f:(mirror==='concave'?1:-1)*Math.abs(p.f)});
  if(k)return act({[k]:!p[k]});
  const actions={...presets(p),
   inside:{inside:true,porro:0,rays:true},unfold:{inside:false},
   focus:p.mode==='eye'||p.mode==='binoculars'?{focus:true}:{focus:true,virtual:false},
   save:{save:true},swap:{swap:true},undo:{undo:true},
   empty:p.mode==='binoculars'?{objective:false,ocular:false,prisms:false}:{first:false,second:false,virtual:false},
   invert:p.mode==='binoculars'?{fe:-p.fe,ocular:true}:{first:true,f:-p.f},
   invert2:{second:true,f2:-p.f2},twoF:{first:true,second:false,f:Math.abs(p.f),u:2*Math.abs(p.f),focus:true,virtual:false},
   loupe:{first:true,second:false,u:10,f:15,virtual:true},
   far:{near:0,accommodation:0},read:{near:4,accommodation:0},
   galileo:{objective:true,ocular:true,prisms:false,fo:20,fe:-5,focus:true},
   kepler:{objective:true,ocular:true,prisms:false,fo:20,fe:5,focus:true}
  };
  if(command)act(actions[command])
 }
 for(const id of ['editorHead','editorDock','controls'])$(id).onclick=click;
 $('imCopy').hidden=!location.protocol.startsWith('http');
 $('imCopy').onclick=async()=>{
  const link=location.origin+screen('imaging',s.p.mode).path+'?'+encodeScene(s.p).split('?')[1];
  $('imURL').value=link;
  try{
   await navigator.clipboard.writeText(link);
   $('imCopy').textContent='Скопировано';
   setTimeout(()=>{if($('imCopy'))$('imCopy').textContent='Ссылка на опыт'},2000)
  }catch{
   if(!$('imURL'))return;
   $('imShare').hidden=false;$('imURL').select()
  }
 };
 $('imObject').onchange=e=>{s.custom=null;s.cache='';act({object:e.target.value})};
 $('imPhoto').onclick=()=>{
  if(s.custom){s.custom=null;s.cache='';refresh();return}
  $('imFile').click()
 };
 $('imFile').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  e.target.value='';
  try{
   if(file.size>15*1024*1024||!['image/png','image/webp','image/jpeg'].includes(file.type))throw Error();
   const img=new Image(),reader=new FileReader();
   img.src=await new Promise((ok,fail)=>{reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(file)});
   await img.decode();if(!$('imFile')||$('imFile')!==e.target)return;
   const source=document.createElement('canvas');source.width=1200;source.height=800;
   const scale=Math.min(1200/img.width,800/img.height),ctx=source.getContext('2d');
   ctx.fillStyle='#061227';ctx.fillRect(0,0,1200,800);
   ctx.drawImage(img,(1200-img.width*scale)/2,(800-img.height*scale)/2,img.width*scale,img.height*scale);
   s.custom=source;s.cache='';refresh()
  }catch{if($('imError')){$('imError').textContent='Выбери PNG, JPEG или WebP до 15 МБ.';$('imError').hidden=false}}
 };
 $('imFast').oninput=e=>{
  const k=e.target.dataset.quick;if(!k)return;
  prev??=s.p;
  s.p=update(s.p,{[k]:+e.target.value,...(k==='screen'?{virtual:false}:{})});refresh()
 };
 $('imFast').onchange=()=>{if(prev){remember(s,prev);prev=null;refresh()}};
 let prev=null;
 $('imInputs').oninput=e=>{
  const k=e.target.dataset.param;if(!k)return;
  prev??=s.p;
  const value=Number(e.target.value);
  const patch={[k]:['f','f2','fe'].includes(k)?Math.sign(s.p[k])*value:value};
  if(k==='screen')patch.virtual=false;
  try{s.p=update(s.p,patch);$('imError').hidden=true;refresh()}
  catch(err){e.target.value=s.p[k];$('imError').textContent=message(err);$('imError').hidden=false}
 };
 $('imInputs').onchange=()=>{if(prev){remember(s,prev);prev=null;refresh()}};
 const left=$('imBefore');
 let aim;
 function moveAim(e){
  const r=left.getBoundingClientRect(),width=Math.min(r.width,r.height*1.5);
  s.p=update(s.p,{aimX:clamp(rnd(50+(e.clientX-r.left-r.width/2)*100/width,1),0,100),
   aimY:clamp(rnd(50+(e.clientY-r.top-r.height/2)*150/width,1),0,100)});
  aim.cue?.(s.p.aimX/100,s.p.aimY/100);
  refresh()
 }
 left.onpointerdown=e=>{
  if(s.p.mode!=='binoculars'&&!scope(s.p)||aim||e.button!==0)return;
  aim={id:e.pointerId,prev:s.p};left.setPointerCapture(e.pointerId);e.preventDefault();moveAim(e);
  aim.cue=feedback.drag(s.p.aimX/100,s.p.aimY/100)
 };
 left.onpointermove=e=>{if(aim?.id===e.pointerId)moveAim(e)};
 left.onpointerup=left.onpointercancel=left.onlostpointercapture=e=>{
  if(aim?.id===e.pointerId){remember(s,aim.prev);aim=null;refresh()}
 };
 const stage=$('labStage');
 stage.style.touchAction='none';stage.style.cursor='ew-resize';
 let drag;
 stage.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  const x=e.clientX-stage.getBoundingClientRect().left;
  const hit=s.handles.filter(h=>Math.abs(h.x-x)<25).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];
  if(!hit)return;
  const key=hit.key==='lens'?'u':hit.key;
  drag={...hit,id:e.pointerId,x:e.clientX,prev:s.p,cue:feedback.range(s.p[key],...limits[key])};
  stage.setPointerCapture(e.pointerId);e.preventDefault()
 };
 stage.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const k=drag.key,dx=(e.clientX-drag.x)*drag.step;
  if(k==='lens'){
   const old=drag.prev;
   const shift=rnd(clamp(dx,Math.max(4-old.u,old.second?old.gap-60:old.screen-160),Math.min(90-old.u,old.second?old.gap-3:old.screen-2)),1);
   const patch=old.second?{gap:clamp(old.gap-shift,3,60)}:{screen:clamp(old.screen-shift,2,160)};
   s.p=update(old,{...patch,u:clamp(rnd(old.u+shift,3),4,90)});drag.cue(s.p.u);refresh();return
  }
  const v=drag.prev[k]+dx;
  s.p=update(s.p,{[k]:rnd(clamp(v,...limits[k]),k==='sensor'?3:k==='length'?2:1)});drag.cue(s.p[k]);refresh()
 };
 stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
  if(drag?.id===e.pointerId){remember(s,drag.prev);drag=null;refresh()}
 }
}
const units={micro:'×',stop:'',fps:' кадр/с',index:'',power:' дптр',defect:' дптр',pupil:' мм',accommodation:' дптр'};
function sync(s,$){
 const p=s.p,m=calculate(p),mode=p.mode,eye=mode==='eye',bin=mode==='binoculars';
 const inside=folded(p);
 if(p.porro||!p.rays||!inside&&!trackable(p))s.flight=0;
 $('imBin').hidden=!bin;$('imWalk').hidden=!inside;
 $('imBin').querySelector('[data-do=inside]').setAttribute('aria-pressed',inside);
 $('imBin').querySelector('[data-do=unfold]').setAttribute('aria-pressed',!inside);
 $('imBin').querySelector('[data-do=trace]').hidden=!inside;
 if(inside){
  for(const el of $('imWalk').querySelectorAll('[data-porro]'))el.setAttribute('aria-pressed',Number(el.dataset.porro)===p.porro);
  $('imPathText').textContent=p.rays?porroSteps[p.porro]:'Лучи скрыты. Запусти «Путь луча», чтобы увидеть четыре отражения.'
 }
 $('imExtra').hidden=$('imInsight').hidden=!instruments(p);
 if(instruments(p))$('imInsight').textContent=insight(p,m);
 $('labStage').style.touchAction=inside||eye?'pan-y':'none';
 $('labStage').style.cursor=inside||eye?'default':'ew-resize';
 $('imEyeTools').hidden=!eye;
 $('imGlasses').checked=p.glasses;
 $('imMagnify').checked=p.magnify;
 if(eye)$('labStage').setAttribute('aria-label',describe(p)+(p.magnify?'. Отклонения лучей и фокуса увеличены.':'. Схема в масштабе.'));
 else $('labStage').setAttribute('aria-label',modes[mode]+'. '+describe(p)+(inside?' '+porroSteps[p.porro]:''));
 if(s.lastMode!==mode){
  s.flight=0;
  $('imInputs').innerHTML=inputs(p);s.lastMode=mode;
  $('imExtra').innerHTML=instrumentUI(p,{action,toggle,control,group});
  const [k,caption,min,max,step]=eye?['power','Очки',-10,12,.125]:mode==='camera'?['sensor','Матрица',2,17,.001]:bin||scope(p)?['length','Окуляр',2,50,.1]:['screen','Экран',2,160,.5];
  $('imFast').innerHTML='<label>'+caption+'<input aria-label="'+caption+' на схеме" type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-quick="'+k+'"><output></output></label>'
 }
 const q=$('imFast').querySelector('input'),key=q.dataset.quick;
 q.value=p[key];$('imFast').querySelector('output').textContent=eye?sign(p.power,3)+' дптр':fmt(p[key],key==='sensor'?3:2)+' см';
 for(const el of $('imExtra').querySelectorAll('[data-do]')){
  const index=['both','upper','lower'].indexOf(el.dataset.do);
  if(index>=0){el.setAttribute('aria-pressed',p.point===index);el.disabled=!projection(p)}
 }
 const name=p.defect===0?'normal':p.defect<0?'myopia':'hyperopia';
 const mirror=p.flat?'flat':p.f>0?'concave':'convex';
 for(const el of $('lab').querySelectorAll('[data-mode],[data-toggle],[data-eye],[data-mirror]')){
  const d=el.dataset;
  if(d.mode){if(d.mode===mode)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');continue}
  el.setAttribute('aria-pressed',d.eye?d.eye===name:d.mirror?d.mirror===mirror:p[d.toggle])
 }
 for(const el of $('imInputs').querySelectorAll('input')){
  const k=el.dataset.param;
  el.closest('label').hidden=k==='index'&&!p.first||(k==='gap'||k==='f2')&&!p.second||k==='f'&&(mode==='mirror'?p.flat:!p.first);
  el.value=['f','fe','f2'].includes(k)?Math.abs(p[k]):p[k];
  $('imVal'+k).textContent=k==='near'?(p.near?fmt(100/p.near,1)+' см':'∞'):(['defect','power','f','f2','fe'].includes(k)?sign(p[k],3):fmt(p[k]))+(units[k]??' см')
 }
 $('imShare').hidden=true;$('imCopy').title='Скопировать настройки без личного слайда';
 $('imObject').value=s.custom?'':p.object;
 $('imPhoto').textContent=s.custom?'Убрать слайд':'Свой слайд';$('imPhoto').title='Файл остаётся на устройстве';
 $('imBefore').classList.toggle('aimable',bin||scope(p));
 $('imTitleBefore').textContent=mode==='microscope'?'Препарат · обзор 5×':eye?'Без очков':mode==='camera'?'Сцена':bin||scope(p)?'Наведи на деталь':mode==='projector'?'Слайд':'Предмет';
 $('imTitleAfter').textContent=eye?(p.glasses?'Очки · '+sign(p.power,3)+' дптр':'Очки сняты'):mode==='camera'?(p.raw?'На матрице':'Готовый кадр'):bin||scope(p)?'В окуляре':p.virtual?(m.type==='infinity'?'Образ на ∞':'Расчётный образ'):'На экране · '+fmt(p.screen,1)+' см';
 $('imStatus').textContent=describe(p)+(!eye&&!bin&&!p.virtual&&(mode!=='projector'||p.lamp)?' · '+(m.sharp?'Резко':'Расфокус'):'');
 $('imFocus').textContent=eye?'Настроить очки':'Навести резкость';
 $('imLesson').hidden=instruments(p);
 $('imLesson').textContent=lesson(p,m)+(!eye&&!bin?' Обе картинки в одном масштабе. Перетащи предмет, линзу или экран на схеме.'+(p.principal?' Главные лучи строятся для идеального прибора без ограничения по диаметру.':''):'');$('imSafety').hidden=!eye;
 $('editorDock').querySelector('[data-do=undo]').disabled=!s.undo.length;
 $('controls').querySelector('[data-do=swap]').disabled=!s.saved;
 $('controls').querySelector('[data-do=save]').textContent=s.saved?'Обновить А':'Запомнить А';
 $('controls').querySelector('[data-do=swap]').textContent=s.saved?'А ⇄ Б':'Сравнить';
 $('equations').innerHTML=theory(p,m)
}
export const imaging={
 id:'imaging',name:'Как рождается изображение',halls:[2],grades:[8,11],icon:'scan-eye',editor:true,
 tags:'оптика очки зрение близорукость дальнозоркость линзы камера проектор бинокль лупа зеркало фокус глаз изображение',
 tagline:'Проектор, бинокль, зеркала и очки',
 guide:imageGuide,
 capture:s=>({p:s.p,custom:s.custom}),
 open(s,mode,query,visit){
  if(visit){Object.assign(s,visit);return}
  if(query){
   try{const args=new URLSearchParams(query);args.set('mode',mode);s.p=decodeScene(args);s.custom=null;return}catch{}
  }
  if(s.p.mode!==mode){s.p=base(mode);s.custom=null}
 },
 create(){return {p:load(),undo:[],saved:null,handles:[],t:0,rate:1,playing:false}},
 restart(s){change(s,{reset:true});s.custom=null;s.cache=''},
 bind,sync,local:localImage,
 prepare(q,p,action){
  // Resolve a direct camera command even if the provider only replied with text.
  if(!action?.image&&/^(включи|открой|покажи) (видео|фото)?камеру( на \d{1,2} кадр[а-я]* в секунду)?( и покажи готовый кадр)?[.!]?$/iu.test(q)){
   return {...localImage(q,{p}).action,explicitCamera:true}
  }
  return prepareImage(q,p,action)
 },
 paint(s,c,$){
  if(s.replay&&(folded(s.p)||trackable(s.p))){
   s.replay=false;
   const bounds=c.getBoundingClientRect();
   if(bounds.bottom<0||bounds.top>innerHeight)c.scrollIntoView({block:'center',behavior:'instant'});
   const start=s.flight=performance.now();
   function frame(now){
    if(start!==s.flight||!folded(s.p)&&!trackable(s.p)||!$('imWalk')||$('lab').hidden)return;
    if(now-start>=3800)s.flight=0;
    diagram(c,s);
    if(s.flight)requestAnimationFrame(frame)
   }
   requestAnimationFrame(frame)
  }
  diagram(c,s);
  const video=s.p.video&&s.p.mode==='camera';
  if(video&&!s.movie){
   const el=$('imAfter'),start=performance.now();
   let last=-1,frame=-1;
   function play(now){
    if(!s.p.video||s.p.mode!=='camera'||el!==$('imAfter')||$('lab').hidden){
     s.movie=0;return
    }
    const t=(now-start)/1000,k=Math.floor(t*s.p.fps);
    if(now-last>30){display($('imBefore'),s.p,false,s.custom,t);last=now}
    if(frame!==k){display(el,s.p,true,s.custom,t);frame=k}
    s.movie=requestAnimationFrame(play)
   }
   s.movie=requestAnimationFrame(play)
  }
  const cache=JSON.stringify(s.p)+'-'+$('imAfter').clientWidth+'-'+$('imAfter').clientHeight;
  if(cache!==s.cache){
   if(folded(s.p))$('imWalk').querySelectorAll('canvas').forEach((el,i)=>orientation(el,s.p,s.custom,i+1));
   display($('imBefore'),s.p,false,s.custom);display($('imAfter'),s.p,true,s.custom);s.cache=cache}
 },
 snapshot(s){return {settings:s.p,view:folded(s.p)?porroSteps[s.p.porro]:s.p.mode==='binoculars'?'Развёрнутая схема линз':modes[s.p.mode],customSlide:!!s.custom,measurements:calculate(s.p),description:describe(s.p),saved:!!s.saved}},
 apply(s,act){
  s.warning='';
  if(!act.image)return '';
  try{const priorMode=s.p.mode;change(s,act.image);if(act.image.object||act.image.mode&&act.image.mode!==priorMode){s.custom=null;s.cache=''}return modes[s.p.mode]+' · '+describe(s.p)}
  catch(e){s.warning=message(e);return ''}
 },
 answer(text,s,q,action){
  if(s.warning)return s.warning;
  return action.explicitCamera?insight(s.p,calculate(s.p)):text
 }
};
