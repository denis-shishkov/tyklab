import {readFileSync as file,writeFileSync as write,mkdirSync} from 'node:fs'
import {courses,countries} from './TykLab-iOS/Web/curriculum.js'
import {instruments} from './TykLab-iOS/Web/minilabs.js'
import assert from 'node:assert/strict'
const base='TykLab-Android/app/src/main/assets/',read=f=>file(base+f,'utf8')
const dir='../outputs/TykLab-19/'
mkdirSync(dir,{recursive:true})
const catalog=JSON.parse(read('catalog.json')).experiments
const rows=[['Страна','Класс','Источник','Раздел','Позиция','Ориентир','Тема','Статус','Модель в карточке','Стенд','ID','Задание','Самопроверка']]
const modes=new Set()
for(const c of Object.values(courses)){
 const detailed=true
 if(detailed)assert.equal(new Set(c.all.map(i=>i.id)).size,c.all.length)
 for(const g of c.groups){
  for(const i of g.items){
   const exp=catalog.find(e=>e.id===i.exp)
   assert(exp?.name)
   if(detailed){
    assert(i.task&&i.name)
    modes.add(exp.id)
    if(i.lab){
     const [lo,hi,step,k]=i.lab.range
     assert(k>=lo&&k<=hi)
     for(let v=lo;v<=hi;v+=step)assert(Number.isFinite(i.lab.calc(v)))
    }else{
     assert(i.body&&i.ask&&i.hint&&new Set(i.choices).size===3)
    }
   }
   rows.push([countries[c.country],c.grade,c.source,g.title,i.label,i.ref,i.name||exp.name,!detailed?'Обзор раздела':i.lab?'Практикум с расчётом':'Карточка с вопросом',instruments[i.id]?'Да':'',exp.name,i.exp,i.task,i.ask||i.lab?.ask])
  }
 }
}
console.log(rows.length-1,'rows',modes.size,'distinct modes')
write(dir+'Физика-7-11.csv','\ufeff'+rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';')).join('\r\n'))
let html=read('Museum.html').replace('</head>','<style>#native3d,#labTwin{display:none!important}</style></head>')
for(const path of ['atlas.png','vector.png','manrope-cyrillic-wght-normal.woff2','manrope-latin-wght-normal.woff2']){
 const uri='data:'+(path.endsWith('.png')?'image/png':'font/woff2')+';base64,'+file(base+path).toString('base64')
 html=html.replaceAll('url('+path+')','url('+uri+')')
}
const boot=`
addEventListener('message',e=>{
 if(e.source!==window||!e.data)return
 const d=e.data
 if(d.lab==='ready'&&!location.hash.includes('?school='))document.querySelector('#schoolTab').click()
 if(d.lab==='notebook')exportNotebook(d)
 if(d.lab==='photo'||d.lab==='csv'){
  const a=document.createElement('a')
  a.href=d.lab==='photo'?d.png:URL.createObjectURL(new Blob([d.csv],{type:'text/csv;charset=utf-8'}))
  a.download='TykLab.'+(d.lab==='photo'?'png':'csv')
  a.click()
  if(d.lab==='csv')setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
})
`
const script=file('TykLab-iOS/Web/report-host.js','utf8').replace('export function','function')+boot+';'+read('museum.js')
html=html.replace('<script defer src="museum.js"></script>',()=>'<script>'+script.replaceAll('</script','<\\/script')+'</script>')
write(dir+'ТыкЛаб-Школа.html',html)

const pilot=html.replace('<script>',()=>'<script>if(!location.hash)history.replaceState(null,"","#/?school=BY8");')
assert(pilot!==html)
write(dir+'Проба-8.html',pilot)
