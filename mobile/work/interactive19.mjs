import {courses} from './TykLab-iOS/Web/curriculum.js'
import {instrument} from './TykLab-iOS/Web/minilabs.js'
import {writeFileSync as save,readFileSync as read} from 'node:fs'
import {buildSync} from './TykLab-iOS/Web/node_modules/esbuild/lib/main.js'
const dir='../outputs/TykLab-19/'
const rows=[['Страна','Класс','Раздел','ID','Тема','Модель','Что меняем','Как провести','Карточка']]
const data={}
for(const key of ['BY8','BY7','RU8','RU7']){
 const c=courses[key]
 data[key]=c.all.map(i=>{
  const m=instrument(i.id)
  const controls=[m.tag,m.b?.[0]].filter(Boolean).join(' · ')
  rows.push([c.country==='BY'?'РБ':'РФ',String(c.grade),c.groups[i.group].title,i.id,i.name,m.title,controls,m.note,'ТыкЛаб-Школа.html#/?school='+key+'-'+i.id])
  return [i.id,i.name,c.groups[i.group].title,controls]
 })
 console.log(key,c.all.length,new Set(data[key].map(([id])=>instrument(id).title)).size)
}
save(dir+'Опыты-7-8.csv','\ufeff'+rows.map(r=>r.map(v=>'"'+v.replaceAll('"','""')+'"').join(';')).join('\r\n'))
const code=buildSync({entryPoints:['TykLab-iOS/Web/minilabs.js'],bundle:true,format:'iife',globalName:'ui',minify:true,write:false}).outputFiles[0].text
const typeface=['cyrillic','latin'].map((lang,j)=>'@font-face{font-family:Lab;src:url(data:font/woff2;base64,'+read('TykLab-Android/app/src/main/assets/manrope-'+lang+'-wght-normal.woff2').toString('base64')+') format("woff2");font-weight:200 800;unicode-range:'+(j?'U+0000-024F,U+2000-206F':'U+0400-052F')+'}').join('')
const css=read('TykLab-iOS/Web/learn.css','utf8')
save(dir+'Опыты-7-8.html',`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>ТыкЛаб · Опыты 7–8</title>
<style>${typeface}${css}
*{box-sizing:border-box}body{margin:0 auto;padding:15px;background:#091425;color:white;font:16px/1.45 Lab,Arial,sans-serif}#schoolMain{margin:auto;padding:0;max-width:1060px}button,input,select{font:inherit;border:0;color:#e3efff;padding:10px 12px;border-radius:12px;background:#19304c}header{color:#76e3ff;font-weight:800;letter-spacing:1px;font-size:13px;margin:12px 0}nav{display:flex;flex-wrap:wrap;gap:8px}input[type=search]{flex:1;min-width:120px}select{max-width:100%;appearance:none;-webkit-appearance:none;background:#19304c;padding-right:28px;background-image:linear-gradient(45deg,transparent 50%,#93e4fb 50%),linear-gradient(135deg,#93e4fb 50%,transparent 50%);background-position:calc(100% - 15px) 50%,calc(100% - 9px) 50%;background-size:6px 6px;background-repeat:no-repeat}input[type=range]{padding:0}h1{font-size:clamp(23px,3vw,32px);line-height:1.15;margin:6px 0 15px}
main{display:grid;grid-template-columns:1fr 1.65fr;gap:20px;margin-top:18px}aside{max-height:min(67vh,680px);overflow:auto;display:flex;flex-direction:column;gap:6px;padding-right:6px}
#schoolMain aside button{border:1px solid #264564;background:#102039;text-align:left;flex-shrink:0;display:flex;gap:10px;align-items:center;font-size:15px}aside svg{width:26%;flex-shrink:0}#schoolMain aside button[aria-pressed=true]{border-color:#ffbf69;background:#213553;color:#ffca81}small{color:#aac9e0;font-size:14px}a{color:#7ee5ff}#course{font-size:15px;margin-top:12px}#list{scrollbar-color:#457092 #102039}#card{min-width:0}#selectTopic{display:none}#card .eduMini{margin-top:0}#card .eduMini svg{max-width:345px}#card .eduMini small{font-size:15px}#schoolMain nav button{background:#ffbf69;color:#12243c}button{cursor:pointer}#found{display:block;margin:10px 0}
@media(max-width:740px){body{padding:10px}main{display:block;margin-top:10px}aside{display:none}#selectTopic{display:block;width:100%;margin-bottom:15px}#card h1{font-size:21px}#card .eduMini{padding:12px}#found{font-size:12px;margin:6px 0}header{margin:6px 0}nav{gap:6px}}
</style>
<div id="schoolMain"><header>ТЫКЛАБ　 /　 ЛАБОРАТОРИЯ　 7–8</header>
<nav><select id="branch" aria-label="Программа"><option value="BY8">РБ · 8 класс</option><option value="BY7">РБ · 7 класс</option><option value="RU8">РФ · 8 класс</option><option value="RU7">РФ · 7 класс</option></select><input id="query" type="search" placeholder="Например, ток" aria-label="Поиск"><button id="random">Случайный опыт</button></nav>
<small id="found" role="status"></small><main><aside id="list"></aside><div><select id="selectTopic" aria-label="Выбери тему"></select><div id="card"></div><div id="course"></div></div></main></div>
<script>${code.replaceAll('</script','<\\/script')}
const data=${JSON.stringify(data)}, $=id=>document.getElementById(id)
let visible=[],key
const title=id=>ui.instrument(id).title
function choose(id){
 if(!id){$('card').textContent='Нет совпадений. Попробуй другое слово.';$('course').replaceChildren();return}
 const [_,name,group]=visible.find(v=>v[0]===id)
 $('card').innerHTML='<small>'+group+'</small><h1>'+name+'</h1>'+ui.mini(id)
 ui.attachMini(id,key)
 $('selectTopic').value=id
 for(const b of $('list').children)b.setAttribute('aria-pressed',String(b.value===id))
 $('course').innerHTML='Проведи пальцем по рисунку или поменяй настройки. Нажми «Сравнить» и измени одно условие. В режиме «Пуск» первая шкала проходит весь диапазон за 6,5 с.'
}
function update(preferred){
 key=$('branch').value
 const norm=t=>t.toLowerCase().replaceAll('ё','е')
 visible=data[key].filter(row=>norm(row.join(' ')+title(row[0])).includes(norm($('query').value.trim())))
 $('found').textContent='Темы · '+visible.length+' из '+data[key].length
 $('list').innerHTML=visible.map(([id,n])=>{const m=ui.instrument(id);return '<button value="'+id+'"><svg viewBox="0 0 300 160" aria-hidden="true">'+m.draw(m.range[3])+'</svg>'+n+'</button>'}).join('')
 $('selectTopic').innerHTML=visible.map(([id,n])=>'<option value="'+id+'">'+n+'</option>').join('')
 $('list').scrollTop=0
 choose(visible.find(v=>v[0]===preferred)?.[0]||visible[0]?.[0])
}
$('list').onclick=e=>{const b=e.target.closest('button');if(b)choose(b.value)}
$('selectTopic').onchange=e=>choose(e.target.value)
$('query').oninput=()=>update()
$('branch').onchange=()=>{$('query').value='';update()}
$('random').onclick=()=>{
 if(!visible.length){$('query').value='';update()}
 const i=visible.findIndex(v=>v[0]===$('selectTopic').value)
 choose(visible[(i+1+Math.floor(Math.random()*Math.max(1,visible.length-1)))%visible.length][0])
 document.querySelector('aside [aria-pressed=true]')?.scrollIntoView({block:'nearest'})
}
update('b51');document.querySelector('aside [aria-pressed=true]')?.scrollIntoView({block:'nearest'})
</script></html>`)
