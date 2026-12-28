// СИ внутри моделей, кроме единиц, указанных в комментариях к отдельным опытам и подписях шкал.
export const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
export const initial={
 a10:{cold:100,hot:100,mixed:false},
 a12:{t:0,level:2},
 a24:{trial:0,charges:[8,0,0],history:[]},
 a28:{pos:2,right:0,area:.55},
 a35:{current:0,height:2,below:0},
 a11:{t:0,p:100,zoom:false},
 a8:{t:0,side:0,ink:false},
 a29:{u:3,r:12,on:true,points:[]},
 a30:{off:0,u:6},
 b51:{error:3,glasses:0,near:0,focus:0}
}
export const fresh=id=>JSON.parse(JSON.stringify(initial[id]))
// 100 г чистого льда, от −10 °C, 1 атм. Отсчёт времени для заданной мощности.
export function ice({p,t}){
 const q=p*t, first=2100,latent=33400, melt=clamp((q-first)/latent,0,1)
 const temp=q<first?q/210-10:Math.max(0,q-first-latent)/420
 return {q,temp,melt,water:melt*100,start:first/p,end:(first+latent)/p,duration:latent/p}
}
// Стержни 0,10 м. У одного торца термостат 80 °C, другой и боковые грани изолированы.
// Решение уравнения теплопроводности на [0,L] разложением по нечётным гармоникам.
export function rod(time,x,diff){
 if(x===0)return 80
 if(time<=0)return 20
 // Farther than 12 diffusion lengths the rise is below double precision.
 const scale=diff*time/.01
 if(x>12*Math.sqrt(scale))return 20
 const terms=Math.ceil(4/Math.sqrt(scale))
 let y=0
 for(let k=1;k<=terms;k+=2){
  const u=Math.PI*k/2
  y+=2*Math.sin(u*x)/u*Math.exp(-diff*u*u*time/.01)
 }
 return clamp(80-60*y,20,80)
}
// Верх и низ по 100 г. При нагреве снизу быстрое перемешивание усиливает обмен.
// C dΔT/dt = P − 2K ΔT. Коэффициенты иллюстративные.
export function heat({t,side}){
 const k=side ? .4 : 12,avg=20+60*t/840, half=60/(4*k)*(-Math.expm1(-2*k*t/420))
 return {up:avg+(side?half:-half),down:avg+(side?-half:half),avg,
  copper:rod(t,1,.00011),glass:rod(t,1,.00000055)}
}
export function circuit({u,r,on}){return {v:on?u:0,i:on?u/r:0,w:on?u*u/r:0}}
export function lamps({off,u}){
 const r=12,a=off&1?0:u/r,b=off&2?0:u/r,s=off?0:u/(2*r)
 return {s,a,b,total:a+b,ps:r*s*s,pa:r*a*a,pb:r*b*b}
}
// Приведённый глаз в воздухе. Вершина тонкой линзы в 20 мм от сетчатки.
// near = обратное расстояние до предмета, error > 0 для миопии.
export function vision({error,glasses,near,focus}){
 const d=50+error+glasses+focus-near
 return {d,plane:1000/d,delta:d-50,blur:4*Math.abs(1-d/50)}
}
// Порции в граммах, удельная теплоёмкость 4,2 Дж/(г·°C).
export function blend({hot,cold}){
 const temp=(80*hot+20*cold)/(hot+cold)
 return {temp,q:4.2*cold*(temp-20),total:hot+cold}
}
// Давление насыщения в кПа, температура в °C, теплота парообразования в Дж/г.
// Округление по таблицам насыщенного пара IAPWS. Постоянное давление в каждом запуске.
export const steam=[[19.95,60,2358],[47.41,80,2308],[101.42,100,2256]]
export function kettle({t,level}){
 const [pressure,limit,latent]=steam[level],energy=200*t,heat=420*(limit-50)
 return {pressure,limit,latent,energy,heat,start:heat/200,temp:Math.min(limit,50+energy/420),vapor:Math.max(0,energy-heat)/latent}
}
// Три одинаковых изолированных металлических шара, нКл. Контактирует только выбранная пара.
export function touch(s,i,j){
 if(s.history.length>=3||i===j)return
 const x=s.charges[i],y=s.charges[j]
 s.history.push({i,j,x,y})
 s.charges[i]=s.charges[j]=(x+y)/2
}
export function spheres({charges:[a,b,c]}){return {a,b,c,total:a+b+c}}
// Обмотка из нихрома длиной 10 м. Положение задаётся длиной от левого конца в метрах.
export function rheostat({pos,right,area}){
 const length=right?10-pos:pos,r=1.1*length/area,i=6/(4+r)
 return {length,r,i,watts:4*i*i}
}
// Вид сверху. Ось x на восток, y на север, z вверх. B_земли по оси y.
// Длинный прямой провод вдоль y. Положительный ток направлен на север.
export function oersted({current,height,below}){
 const east=(below?1:-1)*20*current/height
 return {east,angle:Math.atan2(east,20)*180/Math.PI,total:Math.hypot(east,20)}
}
export const models={a10:blend,a12:kettle,a24:spheres,a28:rheostat,a35:oersted,a11:ice,a8:heat,a29:circuit,a30:lamps,b51:vision}
