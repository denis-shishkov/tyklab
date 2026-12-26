import {readFileSync as read,writeFileSync as save} from 'node:fs'
import {courses} from './TykLab-iOS/Web/curriculum.js'
import {instruments} from './TykLab-iOS/Web/minilabs.js'
import assert from 'node:assert/strict'
const by=courses.BY7.all.map(i=>[i.label+' · '+i.ref,i.name,i.id,i.lab||['m19','m20','m21','m22','m23','t3','t9','t31','t42'].includes(i.id)?'Ч':'К',i.task])
const f=read('audit17.txt','utf8').trim().split(/\r?\n/).map(x=>x.split('|'))
const program=JSON.parse(read('ref7.json','utf8'))
assert.deepEqual(program,f.slice(45).concat(f.slice(0,45)).map(x=>x[0]))
const blocks=read('by17.txt','utf8').trim().split(/\r?\n/).map(x=>{
 const [n,title,ids,note]=x.split('|')
 return ['Тема '+n,title,ids,/ЛР|проект|сними|построй/i.test(title+' '+note)?'Ч':'К',note]
})
assert.equal(new Set(blocks.map(x=>x[0])).size,4)
assert.equal(blocks.filter(x=>x[1].startsWith('ЛР')).length,6)
const sets=[by,f.slice(0,45),f.slice(45),blocks]
const names={К:'Самопроверка',Ч:'С практикой'}
const dir='../outputs/TykLab-19/'
const rows=[['Ветка','Код','Тема','Статус','Связанные карточки','Задача или следующий шаг']]
const captions=['РБ · учебник','РФ · содержание','РФ · умения','РБ · программа']
const sections=sets.map((list,j)=>{
 const c=j===1||j===2?courses.RU7:courses.BY7
 const records=list.map(([code,title,ids,state,note])=>{
  const cards=ids?ids.split(' ').map(r=>c.all.find(i=>i.id===(j===1||j===2?/^п/.test(r)?r.replace('п','p'):r.startsWith('m')?r:'t'+r:r))):[]
  assert(cards.length&&cards.every(Boolean),code+' '+ids)
  const links=cards.map(i=>'<a href="ТыкЛаб-Школа.html#/?school='+c.key+'-'+i.id+'">'+i.label+(instruments[i.id]?' ✦':'')+'</a>').join(' ')
  rows.push([captions[j],code,title,names[state],cards.map(i=>i.label+' '+i.name).join(' · '),note])
  return '<article data-state="'+state+'"><div><small>'+code+'</small><h2>'+title+'</h2><b>'+names[state]+'</b></div><div><p>'+note+'</p>'+links+'</div></article>'
 }).join('')
 const tally=Object.keys(names).map(k=>names[k]+' · '+list.filter(x=>x[3]===k).length).join('　　 ')
 console.log(captions[j],tally)
 return '<section><h3>'+captions[j]+'　 /　'+list.length+'</h3><div class="tally">'+tally+'</div>'+records+'</section>'
}).join('')
save(dir+'Покрытие-7.csv','\ufeff'+rows.map(r=>r.map(x=>'"'+x.replaceAll('"','""')+'"').join(';')).join('\r\n'))
const doc=`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Физика 7 · Карта покрытия</title>
<style>
*{box-sizing:border-box}body{max-width:980px;margin:auto;padding:20px;color:#112745;background:#f3f6f9;font:16px/1.5 "Segoe UI",sans-serif}header{background:#102945;color:#e2eeff;border-radius:20px;padding:24px}strong,small{font-weight:bold;letter-spacing:1px}strong{color:#8de7ff}h1{font-size:clamp(23px,5vw,36px);margin:7px 0 11px}p{margin:0 0 8px}nav{display:flex;flex-wrap:wrap;gap:6px;margin:17px 0}button,input,select{background:white;border:1px solid #aac2d5;border-radius:10px;padding:10px;cursor:pointer;color:inherit;font:inherit}button.active{background:#173651;color:white}input{flex:1;min-width:145px}h3{margin:18px 0 0}article{display:grid;grid-template-columns:37% 1fr;gap:18px;background:white;padding:16px;margin:9px 0;border-radius:14px;break-inside:avoid}h2{font-size:17px;margin:4px 0}b{color:#117258;font-size:14px}[data-state=Ч] b{color:#905500}[data-state=П] b{color:#ac3247}a{display:inline-block;background:#e6f4ff;padding:5px 10px;margin:3px 4px 0 0;border-radius:8px;color:#154668;text-decoration:none;font-weight:bold;font-size:14px}.tally,footer{font-size:14px;color:#455f76;margin:8px 0 15px}[hidden]{display:none!important}
@media(max-width:600px){article{display:block}article div+div{margin-top:8px}body{padding:10px}}
@media print{body{padding:0;background:white;font-size:10pt}nav{display:none}header{color:#173651;padding:0}strong{color:#173651}article{border-top:1px solid #ccc;padding:6px;margin:0}h2{font-size:12pt}section{display:block!important;break-before:page}article[hidden]{display:grid!important}}
</style>
<header><strong>ТЫКЛАБ　 /　 7 КЛАСС</strong><h1>Карта покрытия по физике</h1>
<p>Все позиции связаны с заданием. «С практикой» отмечает работы, где полезна дополнительная проверка наблюдения, измерения или защиты. Полноту навыков проверяет учитель. В РБ показаны параграфы, лабораторные и дополнительные занятия, в РФ — две отдельные таблицы кодов.</p>
<p>Нажми номер, чтобы открыть урок. Для этого сохрани рядом файл «ТыкЛаб-Школа.html». Звёздочка отмечает встроенную модель.</p></header>
<nav><button>РБ · занятия</button><button>РФ · содержание</button><button>РФ · умения</button><button>РБ · программа</button><select aria-label="Статус"><option value="">Все статусы</option><option value="Ч">С практикой</option><option value="К">Самопроверка</option></select><input aria-label="Поиск" placeholder="Поиск по теме"></nav>
<div id="total"></div>`+sections+`
<footer>Беларусь · программа от 29.07.2025 № 132, с. 6–11. Физика, 7 класс, Народная асвета, 2022, с. 3. Россия · ФРП по физике, базовый уровень, 2025, с. 64–70. Вкладка «РБ · программа» группирует требования в 30 авторских пунктов по четырём темам. Коды умений и содержания относятся к разным таблицам. Статусы и задания составлены ТыкЛаб. Они показывают наличие материалов, без оценки освоения и аттестации.</footer>
<script>
let idx=0
const all=s=>[...document.querySelectorAll(s)]
function update(){
 const term=document.querySelector('input').value.trim().toLowerCase(),state=document.querySelector('select').value
 all('button').forEach((el,i)=>el.classList.toggle('active',i===idx))
 all('section').forEach((el,i)=>el.hidden=i!==idx)
 all('article').forEach(el=>el.hidden=!!(state&&el.dataset.state!==state)||!el.textContent.toLowerCase().includes(term))
 document.querySelector('#total').textContent='Найдено по фильтру · '+all('section:not([hidden]) article:not([hidden])').length
}
all('button').forEach((el,i)=>el.onclick=()=>{idx=i;update()})
document.oninput=update;update()
</script></html>`
save(dir+'Покрытие-7.html',doc)
