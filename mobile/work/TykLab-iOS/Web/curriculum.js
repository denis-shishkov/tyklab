import {addYear} from './years.js'
import {lessons} from './lessons.js'
import {practice} from './practice.js'
import {sequence} from './sequence.js'
const pages=[0,6,8,11,14,18,21,24,30,34,37,40,43,46,50,52,55,59,64,68,71,76,79,82,85,87,91,95,100,105,108,110,114,119,121,126,132,136,140,144,147,149,153]
const labPages=[0,158,159,160,162,163,165]
const span=(start,end)=>Array.from({length:end-start+1},(_,i)=>start+i)
const grades={
 BY:[
  ['Как исследуют природу',span(1,7)],
  ['Из чего состоит вещество',span(8,13)],
  ['Движение и силы',span(14,27)],
  ['Давление',span(28,35)],
  ['Работа, мощность и энергия',span(36,42)],
  ['Лабораторные работы',[],span(1,6)]
 ],
 RU:[
  ['Физика и методы исследования',[1,43,2,4,5,6,7,3],[1,2,3,7,8,9]],
  ['Частицы и свойства вещества',[8,9,10,11,12,13],[10,11,12]],
  ['Движение и взаимодействие',[14,15,16,17,18,19,44,20,21,23,25,22,24,26,27],[13,4,5,14,6]],
  ['Давление, жидкости и газы',[28,29,30,45,31,32,33,34,35,46,47,48],[15,16,17,18,19]],
  ['Работа, механизмы и энергия',[36,38,49,50,51,37,39,40,41,42],[20,21,22,23]]
 ]
}
export const countries={BY:'Беларусь',RU:'Россия'}
export const courses={}
for(const [country,sections] of Object.entries(grades)){
 for(let grade=7;grade<=11;grade++){
  const key=country+grade,by=country==='BY',year=[2022,2024,2026,2019,2021][grade-7]
  const source=by?'Программа РБ · постановление № 132 от 29.07.2025 · '+'Физика, '+grade+' класс · '+year+(grade===7?' · Л. А. Исаченкова, Е. В. Громыко, Ю. Д. Лещинский. Народная асвета. Второе издание.':' · e-padruchnik.adu.by'):'Федеральная рабочая программа по физике, '+(grade<10?'7–9':'10–11')+' классы · базовый уровень · 2025'+(grade===7?' · с. 6–9':'')
  let number=0,pr=0
  const groups=grade!==7?[]:sections.map(([title,ids,labs=[]],group)=>{
   const items=ids.map(n=>{
    const [name,body,exp,task,ask,choices,hint,formula]=lessons[n]
    return {name,body,exp:sequence[exp-1],task,ask,choices,hint,formula,id:'t'+n,group,label:by?'§ '+n:'Тема '+(++number),ref:by?'с. '+pages[n]:'Раздел '+(group+1)}
   })
   for(const n of labs){
    const l=practice[n]
    items.push({name:l.name,task:l.task,exp:sequence[l.exp-1],lab:l,id:'p'+n,group,label:by?'ЛР '+n:'Опыт '+(++pr),ref:by?'с. '+labPages[n]:'Раздел '+(group+1)})
   }
   return {title,items}
  })
  addYear(key,groups,lessons)
  const all=groups.flatMap(g=>g.items)
  courses[key]={key,source,country,grade,groups,all}
 }
}
