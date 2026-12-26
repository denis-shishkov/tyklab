// Inventory only. This does not constitute a review of topic depth.
import {courses} from './TykLab-iOS/Web/curriculum.js'
import {instrument} from './TykLab-iOS/Web/minilabs.js'
import {writeFileSync,mkdirSync} from 'node:fs'
const root=process.argv[2]||'../outputs'
mkdirSync(root,{recursive:true})
const backlog=new Map()
for(const c of Object.values(courses).filter(c=>c.grade>=9)){
 let left=0
 for(const i of c.all){
  if(instrument(i.id))continue
  left++
  const item=backlog.get(i.id)||{id:i.id,grade:c.grade,title:i.name,stand:i.exp,kind:i.lab?'Расчёт':i.prompts?'Проект':'Тема',courses:[],task:i.task}
  item.grade=Math.min(item.grade,c.grade)
  item.courses.push(c.key+' / '+c.groups[i.group].title)
  backlog.set(i.id,item)
 }
 console.log(c.key,c.all.length-left,'/',c.all.length,'missing',left)
}
const rows=[['Сначала класс','ID','Тема','Тип','Где используется','Связанный стенд','Задание']]
for(const x of [...backlog.values()].sort((a,b)=>a.grade-b.grade||a.id.localeCompare(b.id,'en',{numeric:true})))rows.push([x.grade,x.id,x.title,x.kind,x.courses.join(' · '),x.stand,x.task])
writeFileSync(root+'/next-9-11.csv','\ufeff'+rows.map(row=>row.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(';')).join('\n')+'\n')
for(const n of [9,10,11])console.log('First use',n,rows.filter(r=>r[0]===n).length)
console.log('Unique gaps',backlog.size)
