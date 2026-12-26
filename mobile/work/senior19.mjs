import {courses} from './TykLab-iOS/Web/curriculum.js'
import {readFileSync as file,writeFileSync as write} from 'node:fs'
import assert from 'node:assert/strict'
const dir='../outputs/TykLab-19/'
const ru={
 8:{6:'a1 a2 a3 a4 a5 a6 a7 a8 a9 a10 a11 a12 a13 a14 a15 a16 l1+l2+a17* a18 a19*',7:'a20 a21 a22 a23 a24 a25 a26 a27 a28 a29 a30 a31 a32 a33 a34 a35 a36 a37 a38 l3+l4+l5+l6* a40 a41*'},
 9:{8:'b1 b2 b3 b4 b5 b6 b7 b8 b9 b10 b11 b12 b13 b14 b15 b16 b17 b18 b19 b20 b21 b22 b23 b24 b25 b26 b27+l9+l11+l12+l14+l18+l19* b28* b29*',9:'b30 b31 b32 b33 b34 b35 b36+l24+l26* b37 b38',10:'b39 b40 b41 b42* b43* b44*',11:'b45 b46 b47 b48 b49 b50 b51 b52 b53+l28+l29* b54 b55*',12:'b56 b57 b58 b59 b60 b61 b62 b63 b64 b65* b66 b67*'},
 10:{1:'c1 c2','2.1':'b1+b2 b3+b4+b69 b5 b6+c4 b7+c5 b29* c3+l8+l9+l10*','2.2':'b8 b11 b9+b10 b14+b15 b12 b13 b16 b17 m5* c6+l11+l12+l14*','2.3':'b18 b19+b20 b21 b21 b25 b23+b24 b22+b26 c7 b20* l18+l19*','3.1':'a1 a2 c8 a6 c9 c10 c11 c12 a6* l20+l21*','3.2':'c14* c13+c14 a8 c14 a15 c15 c32 l2*','3.3':'a12 a13 c16 a11 a10 c17 l22*','4.1':'a20 c20+c26 a24 a21 c18 c19 c20 c21 a41* c21*','4.2':'a25 a29 a28 c22 a31 a31 c23 c24 c25 c26 c27 c28 c29* c22+l23*'},
 11:{'4.3':'a33 a34 a35 d1 d2 a37 d3 d4 d4 d5 d6 d6 b39 a38+c31* a35+a37*','5.1':'b30 d8 d7 b31 d9 d9 b32 d10 d10 d11 d42* l24+l26*','5.2':'b33 d12 b34 b39 b42* b40 d13 b38*','5.3':'b46 b47 b48 d14 b52 d15 d41 d18 d16 d17 b50+b51* l27+l28+l29*',6:'c2 d19 d20 d20','7.1':'d21 d22 d22 d23 d24 d22*','7.2':'b56 b57 d25 d26 b65* b65*','7.3':'d27 b58 b59 d28+d29 b62 b63 b64* d28* b67* d27*',8:'d31 d32 d33 b63 d34 d35 d36 d37 d38 d39'}
}
const by={
 8:['Теплота и работа','Заряд, цепи и магнитное поле','Свет и оптические системы'],
 9:['Кинематика','Динамика','Статика и плавание','Импульс и энергия'],
 10:['Молекулярный подход','Термодинамика','Статическое электричество','Постоянный ток','Магнетизм и индукция','Носители тока в средах'],
 11:['Механические волны','Электромагнитные колебания','Оптика','Относительность','Фотоны','Атомы','Ядро','Картина мира']
}
const spec=JSON.parse(file('ref18.json','utf8'))
const extra=file('by18.txt','utf8').trim().split(/\r?\n/).map(x=>x.split('|'))
const skills={
 8:'a1+a7 a8+a12 a19+z6 a10+z4 z8+z9 z11+a37 z10+z12 z56 z56+l3 z56+l4 z56+z9 z56+l2 z56+a32 z13+z6 z57+z13 z57+z10 z57 z57 z57 z57',
 9:'b1+b11 b13+b30 b28+z16 b5+z14 b12+l11 b20+z16 z15+z17 z58 z58+l9 z58+l12 z58+z14 z58+l24 z58 b1+b17+b45+b49 z17+z23 z59+z17 z59+z16 z59 z59 z59 z59',
 10:'c1+z61 c2+z60 b13+c17+c27 z27+z28 z32+z34 z38+z40 z31+z60 z37+z39+z61 z60+l20 z60+l8 z60+z38 z60+z37 z35+z40 z34+z37 z61 z61 z61 z61',
 11:'d19+z63 d19+z63 z45+z48 d1+d10+z41 d21+d22+z63 d4+d11+z43 z41+z42+d2 z62+z48 z62+l28 z62+l27 z62+l29 z62+z54 z49+z50 z43+z53 z63 z46+z47 z63 z63 z63'
}
const basic='Объясни термины своими словами|Распознай явление по признакам|Приведи бытовой пример|Опиши наблюдение величинами и единицами|Укажи зависимость и условия|Обоснуй причинную связь|Покажи два шага вычисления и проверь размерность|Сформулируй проверяемую гипотезу|Опиши порядок опыта и отдели факт от объяснения|Сними серию прямых измерений. Укажи шаг шкалы и разброс|Построй график и сверь с гипотезой|Выведи формулу косвенного измерения и оцени погрешность|Покажи учителю безопасный порядок действий'.split('|')
const tail='Объясни устройство и его ограничения|Прочти схему и определи назначение приборов|Оцени применение в быту и технике|Найди и сопоставь два источника|Выдели данные из текста, проверь утверждение|Подготовь доклад с графиком и выступи|Согласуй роли и оцени вклад участников'.split('|')
const high='Свяжи открытие, технологию и повседневную задачу|Назови условия применимости закона|Выдели признаки явления и предложи объяснение'.split('|')
const lab='Сформулируй гипотезу и проведи серию опытов|Сравни прямые и косвенные измерения, оцени погрешность|Построй график зависимости, оцени диапазон|Покажи учителю безопасную работу с оборудованием|Реши задачу с проверкой единиц и порядка величины|Построй цепочку причин и следствий|Сопоставь источники и представь данные в электронной форме'.split('|')
const last='Сравни вклад учёных разных стран|Объясни решение бытовой задачи|Распредели роли и представь общий результат'.split('|')
const checks={8:[...basic,...tail],9:[...basic,'Назови идеализации и границы каждой модели',...tail],10:[...high,'Опиши движение через координаты и скорость','Свяжи тепловые величины','Опиши электрические величины','Примени закон и проверь ограничения','Объясни работу и безопасность устройства',...lab,...last],11:[...high,'Опиши свойства поля и вещества','Свяжи квантовые величины','Примени закон поля или колебаний','Покажи направления индукции и сил','Построй изображение в зеркале и линзе',...lab,'Объясни назначение и устройство прибора',...last]}
const rows=[]
function add(c,type,ref,ids,title=''){
 const values=[...new Set(ids.split(/[+ ]/))].map(id=>c.all.find(x=>x.id===id))
 assert(values.length&&values.every(x=>x?.task&&x?.exp&&(x.lab||x.ask)),c.key+' '+ref+' '+ids)
 const desc=title||values[0].task
 rows.push([c.key,type,ref,desc,values.map(x=>x.name).join(' · '),values.map(x=>'ТыкЛаб-Школа.html#/?school='+c.key+'-'+x.id).join(' ')])
}
let fixed=0
for(const n of [8,9,10,11]){
 const c=courses['RU'+n], y=courses['BY'+n],seen=[]
 const keys=Object.keys(spec[n].codes)
 const codes=keys.filter(k=>!keys.some(x=>x.startsWith(k+'.')))
 for(const [section,s] of Object.entries(ru[n]))s.split(' ').forEach((v,j)=>{
  const k=section+'.'+(j+1),newItems=c.all.filter(i=>i.code===k)
  assert.equal(!!newItems.length,v.endsWith('*'),k)
  if(newItems.length)fixed++
  seen.push(k)
  add(c,'Содержание',k,[...newItems.map(i=>i.id),v.replace('*','')].join('+'))
 })
 assert.deepEqual(seen.sort(),codes.sort())
 const sk=Object.keys(spec[n].skills)
 const links=skills[n].split(' ')
 assert.equal(links.length,sk.length)
 assert.equal(checks[n].length,sk.length)
 sk.forEach((code,i)=>add(c,'Умения',code,links[i],checks[n][i]))
 const labs=y.all.filter(i=>i.lab)
 assert.equal(labs.length,[7,12,4,6][n-8])
 const blocks=extra.filter(([k])=>k.startsWith(n+'.'))
 assert.equal(new Set(blocks.map(x=>x[0])).size,by[n].length)
 blocks.forEach(([k,label,ids,task])=>add(y,'Содержание','Тема '+k.split('.')[1]+' · '+label,ids,task))
 labs.forEach((i,j)=>{
  assert(blocks.some(b=>b[2].split(' ').includes(i.id)))
  add(y,'Лабораторные','№ '+(j+1)+' · '+i.name,i.id)
 })
 for(const p of y.all.filter(i=>i.prompts))add(y,'Умения',p.name,p.id)
 console.log(n,seen.length,sk.length,blocks.length,labs.length)
}
assert.equal(fixed,45)
assert.equal(rows.length,269+78+59+29+8)
write(dir+'Сверка-8-11.csv','\ufeff'+[['Курс','Вид','Ориентир','Что проверить','Занятия','Переходы'],...rows].map(r=>r.map(x=>'"'+x.replaceAll('"','""')+'"').join(';')).join('\r\n'))
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;')
const body=rows.map(([key,type,ref,goal,names,urls])=>'<article data-key="'+key+'" data-type="'+type+'"><small>'+(key.startsWith('BY')?'РБ':'РФ')+' · '+key.slice(2)+' класс · '+type+'</small><h2>'+esc(ref)+'</h2><p>'+esc(goal)+'</p>'+urls.split(' ').map((u,j)=>'<a href="'+u+'">'+esc(names.split(' · ')[j])+' ↗</a>').join(' ')+'</article>').join('')
write(dir+'Покрытие-8-11.html',`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Физика 8–11 · ТыкЛаб</title>
<style>*{box-sizing:border-box}body{max-width:980px;margin:auto;background:#edf4fd;padding:15px;font:16px/1.45 system-ui;color:#132b44}header{background:#102743;color:#fff;padding:22px;border-radius:22px}h1{font-size:clamp(23px,5vw,36px);margin:7px 0}h2{font-size:19px;margin:6px 0}article{padding:18px;border-radius:18px;background:white;margin:10px 0;overflow-wrap:anywhere;break-inside:avoid}select,input{font:inherit;min-width:0;max-width:100%;padding:10px;border:1px solid #bdd1e1;border-radius:10px;background:white;color:#142f4d}input{flex:1 1 200px}nav{display:flex;flex-wrap:wrap;gap:7px;padding:12px 0}small,b{font-weight:bold;color:#176981}a{display:inline-block;background:#e6f4f8;color:#045679;text-decoration:none;padding:9px 13px;border-radius:12px;margin:2px 0}a:hover{background:#c9ebfa}p{margin:6px 0 12px}@media print{nav{display:none}}</style>
<header>ТЫКЛАБ · КАРТА ПРОГРАММЫ<h1>Физика с 8 по 11 класс</h1><p>РФ · 269 пунктов содержания и 78 умений базового курса. РБ · 21 тема, 59 авторских блоков и 29 лабораторных работ.</p><p>Ссылки открывают уроки из соседнего файла. Код РФ указывает на раздел программы. Задания и группировка РБ составлены в ТыкЛаб. Самопроверка охватывает вопрос карточки. Измерения на реальном оборудовании, безопасность, объяснения и проекты оценивает учитель.</p></header>
<nav><select id="country" aria-label="Программа"><option value="">Обе программы</option><option value="BY" selected>Беларусь</option><option value="RU">Россия</option></select><select id="grade" aria-label="Класс"><option value="">Все классы</option><option selected>8</option><option>9</option><option>10</option><option>11</option></select><select id="type" aria-label="Вид"><option value="">Все задания</option><option>Содержание</option><option>Умения</option><option>Лабораторные</option></select><input id="find" type="search" placeholder="Например, ток или 7.20" aria-label="Найти"></nav><b role="status"></b>
<main>${body}</main>
<footer><h2>Программы 2025 года</h2><a href="https://adu.by/images/2025/08/12/Fizika-7-9.pdf">РБ 7–9</a> <a href="https://adu.by/images/2025/08/12/Fizika-10-11.pdf">РБ 10–11</a> <a href="https://edsoo.ru/wp-content/uploads/2025/07/2025_ooo_frp_fizika-7-9_baz.pdf">РФ 7–9</a> <a href="https://edsoo.ru/wp-content/uploads/2025/07/2025_soo_frp_fizika_10_11_baz.pdf">РФ 10–11</a></footer>
<script>const key=x=>document.getElementById(x).value, norm=s=>s.toLowerCase().replaceAll('ё','е')
function filter(){let n=0;for(const el of document.querySelectorAll('article')){const k=el.dataset.key;el.hidden=!(k.startsWith(key('country'))&&(!key('grade')||k.slice(2)===key('grade'))&&el.dataset.type.startsWith(key('type'))&&norm(el.innerText||el.textContent).includes(norm(key('find').trim())));if(!el.hidden)n++}document.querySelector('b').textContent=n?'Показано · '+n:'Совпадений нет. Измени фильтры.'}
document.querySelector('nav').oninput=filter;filter()</script></html>`)
