import {topics as ten} from './five-topics.js'
import {optics} from './optic-topics.js'
export const topics={...ten,...optics}
const order=Object.keys(topics)

// Closed vocabulary. Never record names, form contents, URLs, absolute times or device IDs.
export const ratings=['Всё понятно','Трудно управлять','Неясно почему']
export const reasons=['Что делать','Как управлять','Почему так','Формула','Видео не работает']
export const supports=['Самостоятельно','С подсказкой взрослого','Вместе со взрослым']
export const helpful=['Установка','Вектор','Разбор','Видео','Расчёт','Пока непонятно']
const prefix='tyklab.trial.v1.'
export let active=null
export let temporary=false
let lesson=null,previous=0,lastAction=0
let visible=true,covered=false
const time=()=>performance.now()
const clock=ms=>Math.round(ms/1000)+' с'
const count=s=>Object.keys(s.rows).length
const validKey=id=>/^[A-F0-9]{8}$/.test(id)
function store(){
 if(!active)return
 try{localStorage.setItem(prefix+active.id,JSON.stringify(active));temporary=false}
 catch{temporary=true}
}
export function archive(){
 const all=[]
 try{
  for(const key of Object.keys(localStorage)){
   if(!key.startsWith(prefix)||!validKey(key.slice(prefix.length)))continue
   try{
    const row=JSON.parse(localStorage.getItem(key))
    if(row?.id===key.slice(prefix.length)&&row.id!==active?.id&&[22,23].includes(row.version)&&row.rows&&Object.keys(row.rows).every(id=>order.includes(id)))all.push(row)
   }catch{}
  }
 }catch{}
 return all
}
export function start(){
 if(active)return
 const id=Array.from(crypto.getRandomValues(new Uint8Array(4)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase()
 active={id,version:23,rows:{},finished:false}
 store()
}
export function remove(id){
 if(!validKey(id)||id===active?.id)return false
 try{localStorage.removeItem(prefix+id);return true}catch{return false}
}
export function finish(){
 leave()
 active.finished=true
 store()
 const result=active
 if(!temporary)active=null
 return result
}
export function discard(){
 const id=active.id
 leave()
 const memoryOnly=temporary
 active=null;temporary=false
 return remove(id)||memoryOnly
}
export function row(){return active?.rows[lesson]}
export function enter(id){
 if(!active||active.finished||!order.includes(id))return
 lesson=id
 const r=active.rows[id]??={visits:0,ms:0,guesses:0,attempts:0,changes:0,resets:0,guide:0,explain:0,math:0,video:0,clips:0,compare:0,flags:[],trouble:0}
 r.visits++
 previous=lastAction=time()
 covered=false
 store()
}
export function flush(interaction=false){
 const r=row()
 if(!r)return
 const now=time()
 if(visible&&!covered)r.ms+=Math.max(0,Math.min(now,lastAction+90000)-previous)
 previous=now
 if(interaction)lastAction=now
}
export function leave(){
 flush();store();lesson=null;covered=false
}
export function overlay(value){
 flush();covered=value
 if(!value)lastAction=time()
 store()
}
function visibleNow(value){
 flush();visible=value
 if(value)lastAction=time()
 store()
}
export function observe(){
 let host=true
 const visibility=()=>visibleNow(!document.hidden&&host)
 const message=e=>{
  if(e.source!==window.parent)return
  if(e.data?.lab==='hide'){host=false;visibility()}
  if(e.data?.lab==='show'){host=true;visibility()}
  if(e.data?.lab==='pause'){flush();store()}
 }
 const persist=()=>{flush();store()}
 const beat=setInterval(persist,5000)
 document.addEventListener('visibilitychange',visibility)
 window.addEventListener('message',message)
 window.addEventListener('pagehide',persist)
 visibility()
 return ()=>{
  clearInterval(beat)
  document.removeEventListener('visibilitychange',visibility)
  window.removeEventListener('message',message)
  window.removeEventListener('pagehide',persist)
  leave()
 }
}
export function record(event,value,extra){
 const r=row()
 if(!r||active.finished)return
 flush(true)
 const at=Math.round(r.ms/1000)
 switch(event){
 case 'reading':
  r.samples??={}
  r.samples[value]=extra;break
 case 'word':
  r.words??={}
  r.words[value]=(r.words[value]||0)+1;break
 case 'guess':
  if(!r.guesses){r.first=value;r.firstSec=at;r.late=!!(r.words||r.changes||r.attempts||r.explain||r.guide||r.clips||r.math||r.goal)}
  r.last=value;r.guesses++;break
 case 'check':
  if(!r.attempts){r.firstCheck=value;r.firstCheckSec=at}
  r.final=value;r.attempts++
  if(value===topics[lesson].check[2]&&!r.solved){r.solved=r.attempts;r.solvedSec=at}
  break
 case 'goal':if(r.goal)return;r.goal=true;r.goalSec=at;break
 case 'trouble':
  r.trouble++
  if(r.flags.length<30)r.flags.push({at,value,view:extra})
  break
 case 'interest':case 'support':case 'helpful':case 'rating':r[event]=value;break
 case 'guide':case 'math':case 'video':case 'clips':case 'explain':case 'compare':case 'resets':case 'changes':
  r[event]++
  if(event==='changes')r.firstChangeSec??=at
  break
 default:return
 }
 store()
}
export function stats(s){
 const rows=Object.values(s.rows)
 return [count(s),rows.filter(x=>x.goal).length,rows.filter(x=>x.solved).length,rows.reduce((n,x)=>n+x.trouble,0)]
}
const safe=x=>String(x??'—').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
const result=(options,index,answer)=>options[index]==null?'—':options[index]+(index===answer?' (верно)':' (мимо)')
const when=v=>v==null?'—':v+' с'
function cells(s,id){
 const t=topics[id],r=s.rows[id]
 return {
 'Код пробы':s.id,'Сборка':s.version,'Опыт':t.title,'Время на экране':clock(r.ms),'Открытия':r.visits,
 'Вопрос до опыта':t.q,'Первый прогноз':result(t.guess,r.first,t.correct),'Момент прогноза':when(r.firstSec),
 'Прогноз до действий и подсказок':!r.guesses?'—':r.late?'нет':'да',
 'Последний прогноз':result(t.guess,r.last,t.correct),'Выборы прогноза':r.guesses,
 'До первого действия с установкой':when(r.firstChangeSec),'Действия с установкой':r.changes,'Сбросы':r.resets,
 'Условие опыта выполнено':r.goal?'да, на '+when(r.goalSec):'нет','Самопроверка':t.check[0],
 'Первый ответ':result(t.check[1],r.firstCheck,t.check[2]),'Момент ответа':when(r.firstCheckSec),
 'Последний ответ':result(t.check[1],r.final,t.check[2]),'Всего попыток':r.attempts,'Первая верная попытка':r.solved,
 'До верного ответа':when(r.solvedSec),'Подсказки Вектора':r.guide,'Открытия разбора':r.explain,'Расчёты':r.math,
 'Сравнения':r.compare,'Вкладка видео':r.video,'Нажатия на видео':r.clips,
 'Как прошёл опыт':ratings[r.rating],'Интерес из 5':r.interest,'Как работали':supports[r.support],'Что помогло':helpful[r.helpful],
 'Измерения линз':Object.values(r.samples||{}).join(' / ')||'—',
 'Словарь':Object.entries(r.words||{}).map(([k,v])=>k+' × '+v).join(', ')||'—',
 'Мне непонятно':r.trouble,'Отметки':r.flags.map(f=>when(f.at)+' · '+reasons[f.value]+' · '+f.view).join(' / ')+(r.trouble>30?' (первые 30)':'')||'—'
 }
}
export function report(s,format){
 const rows=Object.keys(s.rows).map(id=>cells(s,id))
 if(!rows.length)throw Error('empty')
 if(format==='csv'){
  const quote=x=>'"'+String(x??'').replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"'
  return '\uFEFF'+[['№',...Object.keys(rows[0])],...rows.map((r,i)=>[i+1,...Object.values(r)])].map(r=>r.map(quote).join(';')).join('\r\n')
 }
 const [visits,goals,solved,flags]=stats(s)
 return '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><title>ТыкЛаб · Проба '+safe(s.id)+'</title>'+
 '<style>body{font:16px/1.5 system-ui;color:#18324b;max-width:760px;margin:auto;padding:20px}header{background:#12263e;color:white;border-radius:20px;padding:20px}h1{font-size:26px;margin:6px 0}h2{border-top:4px solid #23b0a7;padding-top:12px}dl{margin:0}div{padding:7px;display:grid;grid-template-columns:42% 1fr;border-bottom:1px solid #dde6ef;gap:12px;break-inside:avoid;overflow-wrap:anywhere}dt{color:#53647b}dd{margin:0;font-weight:600}small{display:block;color:#546782;margin:14px 0}b{color:#8df2dc}article{margin-top:24px}@media print{article+article{break-before:page}header{background:white;color:black}}</style></head><body>'+
 '<header>ТыкЛаб / 8 класс · сборка '+s.version+'<h1>Проба '+safe(s.id)+'</h1>Открыто <b>'+visits+'</b> · Действия выполнены <b>'+goals+'</b> · Есть верный ответ <b>'+solved+'</b> · Затруднения <b>'+flags+'</b></header>'+
 '<small>Время приблизительное, по каждому опыту суммарно. Паузы, скрытый экран и часть бездействия дольше 90 с исключены. Нажатие на видео не подтверждает просмотр. Прочерк означает отсутствие ответа. Первый прогноз и последний ответ относятся к разным вопросам.</small>'+
 rows.map((r,i)=>'<article><h2>'+(i+1)+'. '+safe(r['Опыт'])+'</h2><dl>'+Object.entries(r).slice(3).map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+safe(v)+'</dd></div>').join('')+'</dl></article>').join('')+'</body></html>'
}
