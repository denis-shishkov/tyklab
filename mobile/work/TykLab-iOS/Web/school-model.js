import {labs} from './exhibits.js'
import {throwPages} from './throws-model.js'
import {flightPages} from './flight-model.js'
import {elasticPages} from './elastic-model.js'
import {motionPages} from './motion-model.js'
export const school=[
 ['scale','Цена деления','Сколько миллиметров между рисками?','Поставь указатели у краёв ластика. Скрой подписи и проверь себя с лупой.','линейка ластик длина шкала деление погрешность'],
 ['stack','Толщина листа','Как измерить один лист бумаги?','Измерь стопку одной и той же линейкой. Сравни точность для 10 и 100 листов.','бумага линейка стопка погрешность точность измерение'],
 ['robot','Робот на графике','Как пройти график ногами?','Нарисуй график координаты от времени и запусти робота. Найди остановку и разворот.','скорость путь движение кинематика график координата время перемещение']
].map(([id,name,desc,text,tags])=>({id,stand:id,name,desc,text,tags,mode:'',hall:0,path:'/mechanics/'+id+'/',grade:id==='robot'?'9–11':'7–9',mobileOnly:true})).concat(motionPages,elasticPages,flightPages,throwPages,labs.map(d=>d.page))
export const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
export const initial=id=>({p:{},t:0,rate:1,playing:false,finished:false,step:1,left:5,right:55,zoom:false,blind:false,
 nSheets:10,thickness:.094,points:[1,3,5,5,4,2,2],selected:2})
export function motion(s){
 const i=clamp(Math.floor(s.t),0,5),p=s.points,v=p[i+1]-p[i],u=s.t-i
 let distance=0
 for(let k=0;k<i;k++)distance+=Math.abs(p[k+1]-p[k])
 return {x:p[i]+v*u,v,distance:distance+Math.abs(v)*u}
}
export function paper(s){
 const N=s.nSheets,h=Math.round(s.thickness*N)
 return {N,h,d:h/N,error:.5/N}
}
export function measureSchool(id,s){
 if(id==='scale')return {plan:'Совмести метки с краями ластика. Сравни измерения с разными шкалами. Каждый отсчёт округляется до ближайшей риски.',labels:['Цена деления, мм','Длина, мм','Начало, мм','Конец, мм','Граница ошибки длины, мм'],values:[s.step,s.right-s.left,s.left,s.right,s.step]}
 if(id==='stack'){
  const {N,h,d,error}=paper(s)
  return {plan:'Не меняй бумагу. Запиши высоту 10 и 100 листов, затем сравни погрешности толщины одного листа.',labels:['Листов, шт.','Высота, мм','Толщина, мм','Погрешность, мм'],values:[N,h,d,error]}
 }
 const {x,v,distance}=motion(s)
 return {plan:'Нарисуй подъём, остановку и спуск. Начни серию и нажми пуск. Сравни путь с изменением координаты.',labels:['Время, с','Координата, м','Скорость участка, м/с','Путь, м','Перемещение, м'],values:[s.t,x,v,distance,x-s.points[0]].map(n=>+n.toFixed(7))}
}
export function trace(s,previous,i,x){
 i=clamp(Math.round(i),0,6);x=clamp(Math.round(x*2)/2,0,6)
 const from=s.points[previous],diff=i-previous
 for(let k=1;k<Math.abs(diff);k++)s.points[previous+k*Math.sign(diff)]=Math.round(2*(from+(x-from)*k/Math.abs(diff)))/2
 s.points[i]=x;s.selected=i;s.t=0;s.finished=s.playing=false
}
export function place(s,side,value){
 const a=side==='left'
 s[side]=clamp(Math.round(value/s.step)*s.step,a?0:s.left+s.step,a?s.right-s.step:60)
}
export function tick(s,dt){
 s.t=Math.min(6,s.t+dt)
 if(s.t>=6-1e-9){s.t=6;s.playing=false;s.finished=true}
}
