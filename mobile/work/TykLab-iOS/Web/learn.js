import {dictionary} from './optic-dictionary.js'
import {optics} from './optic-topics.js'
import {active as trial} from './trial-data.js'
import {promo,overview,preview,station,mountOptic,stopOptics,isOptic} from './optics.js'
import {bindTrial} from './trial-panel.js'
import {stage,feature,hub,isFive,mountFive,stopFive,thumb} from './five.js'
import {pilotList,journal,bindNotes,attachSamples} from './course-notes.js'
import {mini,attachMini,instrument} from './minilabs.js'
import {courses,countries} from './curriculum.js'
const $=id=>document.getElementById(id)
const storeKey='tyklab.physics.v1'
let progress={course:'BY7',done:{},last:{}},saved=true
try{
 const old=JSON.parse(localStorage.getItem(storeKey))
 if(old?.done&&old.last&&Object.hasOwn(courses,old.course))progress=old
}catch{saved=false}
function save(){
 try{localStorage.setItem(storeKey,JSON.stringify(progress));saved=true}catch{saved=false}
 return saved
}
const hero='<svg class="eduArt" viewBox="0 0 220 140" aria-hidden="true"><defs><linearGradient id="eduBlue" x2="0.8" y2="1"><stop stop-color="#bffbff"/><stop offset="1" stop-color="#41acd9"/></linearGradient><radialGradient id="eduSun" cx=".28" cy=".2" r=".8"><stop stop-color="#fff5aa"/><stop offset=".55" stop-color="#ffbf52"/><stop offset="1" stop-color="#ef7643"/></radialGradient></defs><g transform="rotate(-13 110 70)"><path d="M25 92q43-18 83 11 38-25 87-10v18q-44-13-87 10-42-25-83-11Z" fill="#22779c" stroke="#52cbea" stroke-width="4"/><path d="M30 74q41-9 78 21 41-29 82-20v29q-38-11-82 11-43-23-78-11Z" fill="url(#eduBlue)"/><path d="M108 96v19M42 85q23-4 52 11m-51-3q16-3 38 6" fill="none" stroke="#1b658b" stroke-width="2"/><g transform="translate(114 53)"><g stroke="#98edff" fill="none" stroke-width="1.7"><ellipse rx="55" ry="17" transform="rotate(-32)"/><ellipse rx="55" ry="17" transform="rotate(32)"/></g><circle r="18" fill="url(#eduSun)"/><circle cx="-38" cy="-32" r="5" fill="#ffcc72"/><circle cx="45" cy="-29" r="5" fill="#7efbf9"/></g><path d="M40 23v17m-8-8h16m139 16v14m-7-7h14" stroke="#ffca70" stroke-width="2.5"/></g></svg>'
const btn=(to,label,cls='')=>'<button type="button" class="'+cls+'" data-edu="'+to+'">'+label+'</button>'
const fmt=x=>String(x).replace('.',',')
const done=(key,i)=>!!progress.done[key+'-'+i.id]
function indexPage(c,byId){
 const {country,key,grade,groups,all,source}=c
 const by=country==='BY',count=all.filter(i=>done(key,i)).length
 const last=progress.last[key],resume=all.find(i=>i.id===last&&!done(key,i))||all.find(i=>!done(key,i))||all[0]
 const select=(value,label)=>'<button data-edu="'+value+'" aria-pressed="'+(value===key)+'">'+label+'</button>'
 const school='<div class="eduSelect"><div aria-label="Страна">'+Object.keys(countries).map(k=>select(k+grade,countries[k])).join('')+'</div><div aria-label="Класс">'+[7,8,9,10,11].map(n=>select(country+n,n)).join('')+'</div></div>'
 const labs=all.filter(i=>i.lab).length
 const subtitle=grade<9?'Опытов в темах · '+all.filter(i=>instrument(i.id)).length+'　Расчётов · '+labs:'Занятий · '+all.length+'　Практикумов · '+labs
 const next='<div class="eduTrack"><progress max="'+all.length+'" value="'+count+'"></progress><span>Решено '+count+' из '+all.length+'</span></div>'+btn(key+'-'+resume.id+(key==='BY8'&&resume.id==='b51'?'-optics':''),'<span>'+(count===all.length?'Повторить':last||count?'Продолжить':'Начать')+' · '+resume.label+'</span><strong>'+(key==='BY8'&&isOptic(resume.id)?optics[resume.id].title:resume.name)+' →</strong>','eduStart')
 const heading='<div class="eduHero">'+hero+'<div class="eduTag">Школа '+(by?'РБ':'РФ')+' / '+(by?'Учебный курс':'Базовый курс')+'</div><h1>Физика · '+grade+' класс</h1><p>'+subtitle+'</p>'+next+'</div>'
 const view=grade<9?'<div id="eduView" role="group" aria-label="Вид содержания"><button>Список</button><button>С рисунками</button></div>':''
 const list=groups.map(({title,items},g)=>{
  const checked=items.filter(i=>done(key,i)).length
  const rows=items.map(i=>btn(key+'-'+i.id+(key==='BY8'&&i.id==='b51'?'-optics':''),'<small>'+i.label+'</small><span>'+(key==='BY8'&&isOptic(i.id)?optics[i.id].title:i.name)+'</span><b>'+(done(key,i)?'✓':'›')+'</b>','eduRow'+(i.lab?' eduPr':'')+(done(key,i)?' eduDone':''))).join('')
  return '<details class="eduGroup" '+((g===(all.find(i=>i.id===last)||resume).group)?'open':'')+'><summary><i>'+String(g+1).padStart(2,'0')+'</i><strong>'+title+'</strong><small>'+(checked+' / ')+items.length+'</small></summary><div class="eduRows">'+rows+'</div></details>'
 }).join('')
 return school+feature(c)+(grade===8||key==='RU9'?promo(key!=='BY8'):'')+heading+pilotList(c,progress,btn)+'<input type="search" id="eduFind" aria-label="Найти тему" placeholder="Поиск по темам и номерам"><div id="eduFound" role="status"></div>'+'<div class="eduHeader"><div class="eduTag">Содержание</div>'+view+'</div>'+list+'<div class="eduNote">'+source+'<br>'+('Авторские задания ТыкЛаб. Отметка означает верный ответ в самопроверке. '+(saved?'Прогресс хранится на этом устройстве.':'Прогресс доступен только в этом сеансе.'))+'</div>'
}
function lesson(c,item,byId){
 const {key,all,grade,country,groups}=c
 const {id,group,label,ref,name,body,exp,task,ask,choices,formula,lab}=item
 const pos=all.indexOf(item)
 const top=btn(key,'‹ &nbsp; '+countries[country]+' · '+grade+' класс','eduBack')
 const typeset=formula?.replace(/\{([^;]+);([^}]+)\}/g,'<span class="eduFrac"><span>$1</span><span>$2</span></span>')
 const text=lab?'<p>'+task+'</p>':'<p>'+body+'</p>'+(typeset?'<div class="eduMath">'+typeset+'</div>':'')
 const main='<section class="eduConcept"><div class="eduTag">'+groups[group].title+'</div><h1>'+name+'</h1><strong class="eduRef">'+label+' · '+ref+(done(key,item)?' · Решено ✓':'')+'</strong>'+text+'</section>'
 const demo='<section class="eduTry"><div class="eduTag">'+(lab||c.grade>7||id[0]==='m'?'Связанный опыт':'Проверь в музее')+'</div>'+(lab?'':'<p>'+task+'</p>')+btn(key+'-'+id+'/'+exp,byId.get(exp).name+' ↗','eduOpen')+'</section>'
 const controls=lab?numberTask(lab):'<h2>'+ask+'</h2>'+[0,1,2].map(n=>{
  const j=(n+Number(id.slice(1))+group)%3
  return '<button class="eduChoice" data-opt="'+j+'">'+choices[j]+'</button>'
 }).join('')
 const quiz='<section class="eduQuiz"><div class="eduTag">'+(lab?'Расчётный пример':'Самопроверка')+'</div>'+controls+'<div id="eduFeedback" role="status"></div></section>'
 const go=(i,label)=>btn(i?key+'-'+i.id:key,i?label:'К темам','eduNav')
 return top+'<div class="eduLesson"><div>'+main+mini(id)+demo+'</div><div>'+quiz+journal(c,item,progress,btn)+'<div class="eduFooter">'+go(all[pos-1],'← Назад')+go(all[pos+1],'Дальше →')+'</div></div></div>'
}
function numberTask(l){
 const [a,b,step,x]=l.range
 return '<label for="eduX">'+l.desc+' <strong id="eduValue">'+fmt(x)+' '+l.unit+'</strong></label><input id="eduX" type="range" min="'+a+'" max="'+b+'" step="'+step+'" value="'+x+'"><h2>'+l.ask+' ('+l.result+')</h2><form id="eduCalc"><input id="eduAnswer" aria-label="Ответ" inputmode="decimal" autocomplete="off" placeholder="Ответ" maxlength="16">'+(l.calc(x)<0?'<button type="button" id="eduSign" aria-label="Изменить знак">±</button>':'')+'<button>Проверить</button></form><small>Если нужно, округли до сотых.</small>'
}
function bindQuiz(c,item){
 const fb=$('eduFeedback'),p=item.lab
 function check(ok,hint){
  fb.className=ok?'right':'retry'
  fb.textContent=(ok?'Верно! ':'Попробуй ещё. ')+hint
  if(ok){
   progress.done[c.key+'-'+item.id]=true
   save()
   const ref=document.querySelector('.eduRef')
   if(!ref.textContent.includes('✓'))ref.textContent+=' · Решено ✓'
  }
 }
 if(!p){
  for(const el of document.querySelectorAll('.eduChoice'))el.onclick=()=>{
   document.querySelectorAll('.eduChoice').forEach(b=>b.removeAttribute('aria-pressed'))
   el.setAttribute('aria-pressed','true')
   el.dataset.ok=String(el.dataset.opt==='0')
   check(el.dataset.opt==='0',item.hint)
  }
  return
 }
 const x=$('eduX'),answer=$('eduAnswer')
 x.oninput=()=>{
  $('eduValue').textContent=fmt(+x.value)+' '+p.unit
  answer.value=fb.textContent=''
 }
 if($('eduSign'))$('eduSign').onclick=()=>{answer.value=answer.value.startsWith('-')?answer.value.slice(1):'-'+answer.value}
 $('eduCalc').onsubmit=e=>{
  e.preventDefault()
  const v=answer.value.trim().replace(',','.').replace('−','-')
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(v)){fb.className='retry';fb.textContent='Введи число без единиц.';return}
  check(Math.abs(Number(v)-p.calc(+x.value))<=.005000001,p.tip)
 }
}
export function schoolRoute({homePage,params,byId,go}){
 stopOptics()
 stopFive()
 const host=$('schoolMain'),back=$('eduReturn'),tab=$('schoolTab')
 host._stopTerms?.()
 const raw=new URLSearchParams(params).get(homePage?'school':'lesson')||''
 const [key,id]=raw.split('-'),c=Object.hasOwn(courses,key)?courses[key]:null
 const active=!!(homePage&&c),item=c?.all.find(i=>i.id===id)
 const open=target=>{const [loc,exp]=target.split('/');go(exp?byId.get(exp):null,(exp?'?lesson=':'?school=')+loc)}
 tab.onclick=()=>open(progress.course)
 tab.classList.toggle('active',active)
 host.hidden=!active
 back.hidden=true
 $('homeTab').onclick=active?e=>{e.preventDefault();go(null,'')}:null
 $('guideBtn').onclick=active?()=>{
  const tip=$('eduHelp')
  tip.hidden=!tip.hidden
  if(!tip.hidden)tip.scrollIntoView({block:'center'})
 }:null
 if(!active){
  if(!homePage&&c){
   back.hidden=false
   back.textContent='← '+countries[c.country]+' · '+c.grade+' класс'+(item?' · '+item.label+' · '+item.name:' · К темам')
   back.onclick=()=>open(item?key+'-'+item.id:key)
  }
  host.replaceChildren()
  return false
 }
 $('home').hidden=true
 $('homeTab').classList.remove('active')
 if(!trial){
  progress.course=key
  if(item)progress.last[key]=id
  save()
 }
 host.innerHTML='<div id="eduHelp" hidden><b>Вектор</b><p>'+(item?(item.lab?.tip||item.hint):'Открой тему, попробуй опыт и вернись к вопросу. Галочка отмечает верный ответ. Записи в журнале оценивай вместе с учителем.')+'</p></div>'+(id==='five'?hub(c):item?lesson(c,item,byId):indexPage(c,byId))
 const refreshTrial=()=>schoolRoute({homePage,params,byId,go})
 
 const opId=key==='BY8'?(raw==='BY8-b51-optics'?'eye':isOptic(id)?id:null):null
 if(key==='BY8'&&(id==='optics'||opId)){
  const guide=$('eduHelp')
  host.replaceChildren(guide)
  host.insertAdjacentHTML('beforeend',opId?station(opId):overview(progress))
  guide.querySelector('p').textContent=opId?optics[opId].hint:'Выбирай любую карточку. В опыте открой подчёркнутое слово, чтобы проверить его на маленькой модели.'
  if(opId){
   const oldJournal=journal(c,item,progress,btn)
   if(!trial&&oldJournal){
    const box=document.createElement('div')
    box.innerHTML=oldJournal
    if(id==='b49'){
     const pilot=box.querySelector('.eduRating')
     if(pilot){
      pilot.querySelector('.eduTag').textContent='Линза и фокус'
      pilot.querySelector('.eduNav').textContent='К итогам мини-маршрута'
      host.querySelector('.fRating').replaceWith(pilot)
     }
    }
    if(id==='l7'||id==='z22'){
     const summary=box.querySelector('summary')
     if(summary)summary.firstChild.textContent=id==='l7'?'Прежний журнал предмета и экрана · ':'Прежний журнал преломления · '
    }
    host.append(box)
    bindNotes(c,item,progress,save)
    if(['l7','z22'].includes(id)&&![...box.querySelectorAll('[data-note]')].some(el=>el.value))box.remove()
   }
   mountOptic(opId,progress,save,refreshTrial)
  }else bindTrial($('opHome'),null,refreshTrial)
  host.onclick=e=>{const target=e.target.closest('[data-edu]')?.dataset.edu;if(target&&target!==raw)open(target)}
  dictionary(host)
  document.title=(opId?optics[opId].title:'Геометрическая оптика')+' · ТыкЛаб'
  return true
 }
 if(id==='five'){
  host.querySelector('#fiveHome p').insertAdjacentHTML('afterend',promo(key!=='BY8'))
  bindTrial(host.querySelector('#fiveHome'),null,refreshTrial)
 }
 if(item&&isFive(id)){
  const old=host.querySelector('.eduLesson')
  const more=document.createElement('details')
  more.className='eduGroup fMore'
  more.innerHTML='<summary>Быстрая схема и задания учебной программы</summary>'
  host.append(more)
  more.append(old)
  const rating=more.querySelector('.eduRating')
  if(rating)more.before(rating)
  more.append(host.querySelector('.eduBack'))
  ;(rating||more).insertAdjacentHTML('beforebegin',stage(c,id))
  mountFive(id,()=>{progress.done[key+'-'+item.id]=true;save()},refreshTrial)
 }

 host.onclick=e=>{
  const target=e.target.closest('[data-edu]')?.dataset.edu
  if(!target||target===raw)return
  
  open(target)
 }
 document.title=(item?item.name:'Физика · '+c.grade+' класс')+' · ТыкЛаб'
 if(id==='five'){document.title='Десять опытов · ТыкЛаб';return true}
 if(!item){
  const sections=[...host.querySelectorAll('.eduGroup')],wasOpen=sections.map(el=>el.open)
  if($('eduView')){
   const showPreviews=()=>{
    const active=progress.pictures!==false
    $('eduView').querySelectorAll('button').forEach((el,j)=>{
     el.setAttribute('aria-pressed',String(j===+active))
     el.onclick=()=>{progress.pictures=!!j;save();showPreviews()}
    })
    sections.forEach((g,j)=>{
     g.classList.toggle('eduGallery',active)
     const draw=()=>{
      if(!g.open||!g.classList.contains('eduGallery')||g.dataset.drawn)return
      g.querySelectorAll('.eduRow').forEach((el,k)=>{
       const entryId=c.groups[j].items[k].id
       if(key==='BY8'&&(isOptic(entryId)||entryId==='b51')){el.insertAdjacentHTML('afterbegin',preview(entryId==='b51'?'eye':entryId));return}
       if(isFive(entryId)){el.insertAdjacentHTML('afterbegin',thumb(entryId));return}
       const m=instrument(entryId)
       if(!m)return
       el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 300 160">'+m.draw(m.range[3])+'</svg>')
      })
      g.dataset.drawn='true'
     }
     g.ontoggle=draw;draw()
    })
   }
   showPreviews()
  }
  const normalize=s=>s.toLowerCase().replaceAll('ё','е')
  $('eduFind').oninput=e=>{
   const term=normalize(e.target.value.trim())
   let matches=0
   sections.forEach((g,j)=>{
    let n=0
    g.querySelectorAll('.eduRow').forEach((el,k)=>{
     const entry=c.groups[j].items[k]
     el.hidden=!normalize([c.groups[j].title,entry.name,key==='BY8'&&isOptic(entry.id)?optics[entry.id].title:null,instrument(entry.id)?.title,entry.ref,entry.label,entry.body,entry.task].join(' ')).includes(term)
     if(!el.hidden)n++
    })
    g.hidden=!n
    g.open=term?!!n:wasOpen[j]
    matches+=n
   })
   $('eduFound').textContent=term?'Найдено · '+matches:''
  }
 }
 if(item){
  if(id==='b51')host.querySelector('.fTop')?.insertAdjacentHTML('afterend','<div class="opTerms"><button data-term="power">Словарь · оптическая сила</button><button data-edu="BY8-b51-optics">Глаз и очки · маршрут оптики →</button></div>')
  dictionary(host)
  bindQuiz(c,item);attachMini(id,c.key);bindNotes(c,item,progress,save);attachSamples(item)}
 return true
}
