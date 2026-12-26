import {extend} from './extension.js'
import a from './course-a.js'
import b from './course-b.js'
import c from './course-c.js'
import d from './course-d.js'
import m from './course-m.js'
import labs from './course-labs.js'
import {sequence} from './sequence.js'
import {missions} from './missions.js'
const cards=Object.fromEntries([...a,...b,...c,...d,...m].map(([id,...row])=>[id,row]))
const tracks={
 BY7:[
  ['Практика измерений','m1 m14 m15 m17'],
  ['Частицы и вода','m2 m3 m4 m16'],
  ['Движение, техника и природа','m5 m6 m7 m8 m9 m13'],
  ['Источники энергии','m12']
 ],
 RU7:[
  ['От наблюдения к модели','m1 m14 m15 m17'],
  ['Вещество вблизи','m2 m3 m4 m16'],
  ['Механика в природе и технике','m5 m13'],
  ['Давление в природе и технике','m6 m7 m8 m9 m18'],
  ['Механизмы и энергия','m10 m11 m12']
 ],
 BY8:[
  ['Теплота и работа','a7 a8 a9 a10 l1 l2 a14 a19 a11 a12 a16'],
  ['Заряд, поле и ток','a20 a21 a41 a23 a24 a22 a25 a26 a27 l3'],
  ['Электрические цепи','a29 a28 l4 a30 l5 l6 a31 a32'],
  ['Магниты и ток','a33 a34 a35'],
  ['Луч, зеркало, линза и глаз','b45 b46 b41 b47 b48 b49 b50 l7 b51 b55']
 ],
 RU8:[
  ['Частицы и температура','a1-6'],
  ['Теплопередача и превращения','a7-10 l1 l2 a11-19'],
  ['Заряд и поле','a20-24'],
  ['Постоянный ток','a25-27 l3 a28 a29 l4 a30 l5 l6 a31 a32'],
  ['Магнетизм и индукция','a33-41']
 ],
 BY9:[
  ['Кинематика','b1 b69 l8 b2-7 c5 l9 l10'],
  ['Динамика','b8-12 l11 b13 l12 b14 b68 b15 c4 l13'],
  ['Статика и плавание','b16 b17 l14 m11 l15 c6 l16 t46 l17 t47 t48'],
  ['Законы сохранения','b18-20 l18 b21-26 l19']
 ],
 RU9:[
  ['Кинематика и динамика','b1-15 l9 l11 l12'],
  ['Равновесие и законы сохранения','b16-29 l14 l18 l19'],
  ['Колебания и звук','b30-38 l24 l26'],
  ['Электромагнитные волны','b39-44'],
  ['Оптика','b45-55 l28 l29'],
  ['Атомы и ядра','b56-67']
 ],
 BY10:[
  ['Молекулярная физика','a1 a2 c8-12 l20 l21 c16 a4 c17 l22'],
  ['Термодинамика','c13 c14 a8 a10 a15 c15 c32'],
  ['Электростатика','a20 a24 a21 a22 c18-21 c30'],
  ['Постоянный ток','a27 a29 c22 c23 l23 a31'],
  ['Магнитное поле и индукция','a34 a35 c31 d1-6'],
  ['Ток в разных средах','c24-28']
 ],
 RU10:[
  ['Методы физики','c1 c2'],
  ['Кинематика','b1 b2 b69 b3-7 c4 c5 b29 c3 l8 l9 l10'],
  ['Динамика и статика','b8-17 m5 c6 l11 l12 l14'],
  ['Законы сохранения','b18-26 c7 l18 l19'],
  ['Частицы и газовые законы','a1 a2 c8 a6 c9-12 l20 l21'],
  ['Термодинамика','a7 c13 a8 c14 a15 c15 c32 l2'],
  ['Фазы вещества','a12 a13 c16 a11 a10 c17 l22'],
  ['Электростатика','a20 c20 a24 a21 c18 c19 c30 c21 a41'],
  ['Цепи и носители заряда','a25 a29 a28 c22 a31 c23 c24-29 l23']
 ],
 BY11:[
  ['Механические колебания и волны','b30 d7 d8 l24 l25 l26 b32 b33 b34 d12 b38'],
  ['Электромагнитные колебания и волны','d9-11 b39 b40 d13'],
  ['Оптика','b41 d18 d41 d16 l27 b47 d40 b48 d14 l28 d15 l29 b50 b52 d17'],
  ['Относительность','d19 d20'],
  ['Свет и фотоны','d21-24'],
  ['Атом и спектры','b56 b57 b65 d26'],
  ['Ядро и частицы','b59 b62 b61 b58 d28 d29 b63 b64 d27'],
  ['Картина мира','d30']
 ],
 RU11:[
  ['Магнитное поле и индукция','a33 a34 a35 d1 d2 a37 d3-6 b39 a38 c31'],
  ['Колебания и переменный ток','b30 d8 d7 b31 d9 b32 d10 d11 d42 l24 l26'],
  ['Волны и связь','b33 d12 b34 b42 b40 d13 b38'],
  ['Геометрическая и волновая оптика','b46 b47 b48 d14 b52 d15 d41 d18 d16 d17 b50 b51 l27 l28 l29'],
  ['Относительность','c2 d19 d20'],
  ['Квантовая оптика','d21-24'],
  ['Модели атома','b56 b57 d25 d26 b65'],
  ['Ядро и частицы','d27 b58 b59 d28 b62 b63 b64 b67 d29'],
  ['Астрономия','d31 d32 d33 d34 d35 d36 d37 d38 d39']
 ]
}
const expand=spec=>spec.split(' ').flatMap(token=>{
 const prefix=token[0],[lo,hi=lo]=token.slice(1).split('-').map(Number)
 return Array.from({length:hi-lo+1},(_,i)=>prefix+(lo+i))
})
const project=['Исследование и защита работы','m19-23']
export function addYear(key,groups,lessons){
 const defs=tracks[key].slice()
 if(key.endsWith('7'))defs.push(project)
 let n=0,num=0
 for(const [title,spec] of defs){
  const group=groups.length
  const items=expand(spec).map(id=>{
   const k=+id.slice(1)
   if(id.startsWith('l')){
    const lab=labs[k]
    return {id,name:lab.name,group,exp:sequence[lab.exp-1],lab,label:(key.startsWith('BY')?'ЛР ':'Опыт ')+(++num),ref:title,task:lab.task}
   }
   const [name,exp,body,ask,choices,task,formula,hint]=id.startsWith('t')?(()=>{const [a,b,c,d,e,f,g,h]=lessons[k];return [a,c,b,e,f,d,h,g]})():cards[id]
   const label=(id[0]==='m'&&key.endsWith('7')?'Шаг ':'Тема ')+(++n)
   return {id,group,name,body,ask,choices,task:task||missions[exp][2],exp:sequence[exp-1],formula,hint:hint||body,label,ref:'Раздел '+(group+1)}
  })
  groups.push({title,items})
 }
 extend(key,groups)
}
