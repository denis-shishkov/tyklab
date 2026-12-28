import {active,start,archive,remove,finish,discard,stats,record,row,observe,enter,overlay,temporary,report,supports,helpful,reasons,flush} from './trial-data.js'
import {topics} from './trial-data.js'

const cues={
 a11:'Когда термометр покажет ноль, отметь, сколько льда осталось. Через несколько секунд проверь снова.',
 a8:'Представь, что краситель — крошечный поплавок. Куда он движется над нагревателем? А когда нагреватель сверху?',
 a29:'Оставь 12 Ом. Запиши первую точку, удвой только напряжение и сравни показания амперметра.',
 a30:'Веди пальцем от плюса к минусу через горящую лампу. Получится ли обойти пустой патрон в другой схеме?',
 b51:'Сначала оставь текст далеко и найди самое маленькое пятно. Приблизь текст. Что умеет менять форму внутри глаза?',
 a10:'Сравни 40 °C с результатом смешивания равных порций. Какой воды нужно добавить, чтобы сдвинуть температуру в нужную сторону?',
 a12:'Сравнивай в одну и ту же секунду. Посмотри, с какой температуры у каждого графика начинается горизонтальный участок.',
 a24:'Начни с конца. Какой суммарный заряд нужен двум одинаковым шарам, чтобы после касания на каждом было +2 нКл?',
 a28:'Проследи путь тока от выбранной клеммы до ползунка. Как сохранить длину этого пути после смены клеммы?',
 a35:'Направление поля зависит ещё и от того, с какой стороны от провода стоит компас. Попробуй поменять только это.'
}
const btn=(k,label,cls='')=>`<button type="button" class="${cls}" data-trial="${k}">${label}</button>`
const num=s=>Object.keys(s.rows).length
const banner=inside=>active?
 `<div class="trBar"><b><i></i> Проба ${active.id}</b>${btn('menu','Пауза и отчёт')}</div>`:
 inside?btn('menu','Режим тестирования','trMini'):`<section class="trIntro"><div><strong>Режим тестирования</strong><small>Для семейной пробы · отчёт на устройстве</small></div>${btn('menu',archive().length?'Пробы и отчёты':'Как начать?')}</section>`
function choices(key,title,values,offset=0){
 return `<fieldset class="trChoices"><legend>${title}</legend><div>`+values.map((v,i)=>`<button type="button" data-trial="${key}:${i+offset}" aria-pressed="${row()?.[key]===i+offset}">${v}</button>`).join('')+'</div></fieldset>'
}
function summary(s){
 const totals=stats(s)
 return '<div class="trStats">'+['Открыто','Сделано','Решено','Сложности'].map((l,i)=>'<span><b>'+totals[i]+'</b>'+l+'</span>').join('')+'</div>'+
 Object.entries(s.rows).map(([id,r])=>`<div class="trRow"><b>${topics[id].title}</b><small>${Math.round(Number(r.ms)/1000)} с · попыток ${Number(r.attempts)} · интерес ${r.interest?Number(r.interest)+'/5':'—'}</small><small>${r.goal?'✓ Установка':'Задание не выполнено'} · ${r.solved?'✓ Ответ':'Нет верного ответа'}${r.trouble?' · ⚑ '+Number(r.trouble):''}</small></div>`).join('')
}
function exportFile(session,format){
 const content=report(session,format)
 if(parent!==window&&(location.protocol==='file:'||location.origin==='https://appassets.androidplatform.net')){
  parent.postMessage({lab:'notebook',format,content},'*')
  return
 }
 const a=document.createElement('a')
 a.download='TykLab-'+session.version+'-'+session.id+'.'+format
 a.href=URL.createObjectURL(new Blob([content],{type:format==='html'?'text/html;charset=utf-8':'text/csv;charset=utf-8'}))
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
let cleanup=()=>{},reopen=''
export function unbindTrial(){cleanup();cleanup=()=>{}}
export function bindTrial(root,id,refresh,stop){
 const inside=!!id
 const $=q=>root.querySelector(q)
 if(inside)enter(id)
 const detach=inside&&active?observe():()=>{}
 ;(inside?$('.fTop'):$('p')).insertAdjacentHTML('afterend',banner(inside)+'<small class="trWarning" role="status"></small><dialog id="trModal" aria-labelledby="trTitle"></dialog>')
 const modal=$('#trModal')
 const warn=()=>{if(temporary&&active)$('.trWarning').textContent='Хранилище недоступно. Сохрани файл до закрытия страницы.'}
 warn()
 if(active&&inside){
  $('.fBottom').insertAdjacentHTML('afterend','<div class="trHelp">'+btn('trouble','⚑ Мне непонятно')+btn('hint','Подсказка Вектора')+'</div><p id="trTip" role="status"></p>')
  $('.fRating').insertAdjacentHTML('afterend','<div class="trSurvey">'+
   choices('interest','Насколько интересно? 1 — скучно, 5 — очень',[1,2,3,4,5],1)+
   choices('support','Как получилось пройти опыт?',supports)+
   choices('helpful','Что больше всего помогло?',helpful)+btn('menu','Завершить пробу и посмотреть отчёт')+'</div>')
 }
 let selected
 function show(title,body){
  stop?.()
  overlay(true)
  modal.innerHTML='<header class="trHead"><strong id="trTitle">'+title+'</strong>'+btn('back','Закрыть')+'</header>'+body+'<small class="trMsg" role="status"></small>'
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
 }
 const archiveList=()=>archive().map(s=>btn('past:'+s.id,'Проба '+s.id+' · '+num(s)+' оп. '+(s.finished?'':'· черновик')+'  ›','trPast')).join('')
 function menu(){
  if(active?.finished){overview(active);return}
  if(!active){
   const history=archiveList()
   show('Режим тестирования','<h3>Проверяем ТыкЛаб вместе</h3><p>Выбери два или три опыта. Думай вслух и отмечай, где стало трудно. Здесь можно ошибаться.</p>'+
    '<p>Каждой пробе даём случайный код. На этом устройстве останутся время, действия, прогнозы, ответы и оценки. Имя не нужно. Записи экрана и звука нет.</p>'+
    '<p>Приложение не отправляет отчёт. В конце взрослый сможет сохранить файл и сам решить, кому его показать. Обычный прогресс хранится отдельно.</p>'+
    btn('start','Начать новую пробу','trMain')+(history?'<h3>На этом устройстве</h3>'+history:''))
  }else{
   flush()
   show('Пауза · '+active.id,'<p>Время остановлено. Выбери «Продолжить», чтобы вернуться к опытам.</p>'+summary(active)+
    btn('back','Продолжить','trMain')+(num(active)?btn('end','Завершить и открыть отчёт','trWide'):'')+btn('drop','Прервать и удалить пробу','trDelete'))
  }
 }
 function overview(s){
  selected=s
  show('Проба '+s.id,summary(s)+(num(s)?'<p>«Сделано» означает, что выполнено действие на установке. «Решено» означает верный ответ хотя бы с одной попытки.</p>'+
   '<p>Передай взрослому один файл. HTML удобно читать, CSV подходит для таблиц и анализа.</p>'+
   btn('html','Сохранить отчёт · HTML','trMain')+btn('csv','Скачать таблицу · CSV','trWide'):'<p>Опыты не открывали.</p>')+
   (active?'':btn('menu','К списку проб','trWide'))+btn('drop','Удалить эту пробу','trDelete'))
 }
 function click(e){
  const k=e.target.closest('[data-trial]')?.dataset.trial
  if(!k)return
  e.stopPropagation()
  const [kind,arg]=k.split(':')
  if(k==='menu')menu()
  else if(k==='back')modal.close()
  else if(k==='start'&&!active){start();refresh();return}
  else if(k==='end'&&active){
   const s=finish()
   if(temporary){overview(s);return}
   reopen=s.id;refresh();return
  }else if(kind==='past'){
   const saved=archive().find(s=>s.id===arg)
   if(saved)overview(saved);else menu()
  }else if(k==='html'||k==='csv'){
   try{exportFile(selected,k);$('.trMsg').textContent='Проверь загрузки или выбери место в системном окне.'}
   catch{$('.trMsg').textContent='Не удалось создать файл. Попробуй другой формат.'}
  }else if(k==='drop'){
   show('Удалить пробу '+(active||selected).id+'?','<p>Вернуть её из приложения не получится. Скачанные файлы останутся.</p>'+btn('cancel','Отмена','trWide')+btn('confirm','Удалить','trDelete'))
  }else if(k==='cancel')active?menu():overview(selected)
  else if(k==='confirm'){
   const ok=active?discard():remove(selected.id)
   if(!ok){$('.trMsg').textContent='Не удалось удалить копию из хранилища.';return}
   refresh();return
  }else if(k==='trouble'){
   show('Что непонятно?','<p>Отметим этот момент и показания приборов. Можно продолжать опыт.</p>'+reasons.map((v,i)=>btn('reason:'+i,v,'trWide')).join(''))
  }else if(kind==='reason'){
   const readings=[...root.querySelectorAll('#fReads span')].map(el=>el.firstChild.textContent+' '+el.querySelector('b').textContent).join(', ')
   record('trouble',+arg,readings)
   modal.close()
   $('#trTip').textContent='Отметка сохранена · '+reasons[+arg]+'. Если нужна помощь, нажми «Подсказка Вектора».'
  }else if(k==='hint'){
   record('guide')
   $('#trTip').textContent='Вектор · '+(topics[id].hint||cues[id])
  }else if(['interest','support','helpful'].includes(kind)){
   record(kind,+arg)
   for(const b of root.querySelectorAll('[data-trial^="'+kind+':"]'))b.setAttribute('aria-pressed',String(b.dataset.trial===k))
  }
  warn()
 }
 function actions(e){
  if(!row())return
  const b=e.target.closest('[data-action],[data-set]')
  if(!b)return
  const k=b.dataset.action||''
  const n=Number(k.at(-1))
  if(k.startsWith('check'))record('check',n)
  else if(k.startsWith('guess'))record('guess',n)
  else if(k.startsWith('rate'))record('rating',n)
  else if(k.startsWith('video-'))record('clips')
  else if(k==='tab1')record('explain')
  else if(k==='tab2')record('video')
  else if(k==='reset')record('resets')
  else if(k==='hintOp'){if(root.querySelector('.opHint')?.hidden)record('guide')}
  else if(k==='math')record('math')
  else if(k==='pin'){if(b.textContent==='Сравнить')record('compare')}
  else if(!['tab0','close'].includes(k))record('changes')
  warn()
 }
 const change=e=>{if(e.target.matches('[data-slider]'))record('changes')}
 const move=e=>{if(e.target.hasAttribute('data-coil'))record('changes')}
 const video=e=>{if(e.target.closest('.fClip a'))record('clips')}
 const guide=()=>{if($('#trTip')&&document.querySelector('#eduHelp')?.hidden)record('guide')}
 const guideBtn=document.querySelector('#guideBtn')
 const wake=()=>flush(true)
 if(inside&&active){
  root.addEventListener('click',actions,true)
  root.addEventListener('change',change)
  root.addEventListener('click',video)
  root.addEventListener('pointerdown',move)
  root.addEventListener('pointerdown',wake)
  guideBtn?.addEventListener('click',guide,true)
 }
 root.addEventListener('click',click)
 modal.onclose=()=>overlay(false)
 const esc=e=>{if(e.key==='Escape'&&modal.open){e.stopImmediatePropagation();modal.close()}}
 root.addEventListener('keydown',esc,true)
 cleanup=()=>{
  modal.onclose=null
  modal.close()
  guideBtn?.removeEventListener('click',guide,true)
  detach()
 }
 if(reopen){const s=archive().find(x=>x.id===reopen);reopen='';if(s)overview(s)}
}
