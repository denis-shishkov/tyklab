export const throwPages=[
 ['arcs','Две дуги','Как попасть в одну цель двумя путями?','Сравни броски под углами 30° и 60°. Добавь воздух и проверь, совпадут ли точки падения.','полёт мяч траектория парабола бросок дальность сопротивление'],
 ['target','Падающая мишень','Куда целиться, если круг падает?','Наведи метку на центр круга и запусти мяч. Уменьши скорость и сравни с полётом без тяжести.','полёт меткость бросок падение мишень гравитация'],
 ['spread','Серия бросков','Где окажется сотый мяч?','Сравни первые пять попаданий со всей сотней. Попробуй угадать скрытую настройку по гистограмме.','полёт статистика разброс скорость угол среднее гистограмма'],
 ['pool','Два шара','Можно забить оба шара одним ударом?','Смести линию пуска. Поймай момент удара и посмотри на треугольник импульсов сверху.','столкновение косой удар бильярд импульс шары угол'],
 ['cradle','Колыбель Ньютона','Почему вылетают два шара?','Отведи два шара. Замени средний тяжёлым и сравни повторы на одной скорости.','столкновения импульс энергия шары колыбель ньютона']
].map(([id,name,desc,text,tags])=>({id,stand:id,name,desc,text,tags,mode:'',hall:0,path:'/mechanics/'+id+'/',grade:'9–11',mobileOnly:true}))
export const fields={
 arcs:[['speed','Скорость',10,24,1,20,'м/с'],['a','Угол А',10,80,1,30,'°'],['b','Угол Б',10,80,1,60,'°']],
 target:[['speed','Скорость',5,24,.5,14,'м/с'],['delta','Отклонение от центра',-15,15,.5,0,'°'],['height','Высота центра',4,8,.5,6,'м']],
 spread:[['noise','Разброс скорости ±',0,2,.1,1,'м/с'],['jitter','Разброс угла ±',0,8,1,0,'°'],['bias','Смещение скорости',-2,2,.5,0,'м/с']],
 pool:[['offset','Смещение от оси',-95,95,1,50,'%'],['speed','Скорость белого шара',.5,2,.1,1,'м/с']],
 cradle:[['angle','Отклонение',10,32,1,24,'°'],['middle','Масса среднего шара',100,400,50,100,'г']]
}
const G=9.81,deg=Math.PI/180
export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
export function arc(speed,angle,drag=0){
 const u=speed*Math.cos(angle*deg),v=speed*Math.sin(angle*deg)
 // Linear resistance per unit mass -drag*v, coordinates relative to the launcher.
 function at(t){
  if(!drag)return [u*t,v*t-G*t*t/2]
  const q=-Math.expm1(-drag*t)/drag
  return [u*q,v*q+G*(q-t)/drag]
 }
 let time=2*v/G
 if(drag){
  let low=0
  for(let n=0;n<48;n++){const mid=(low+time)/2;if(at(mid)[1]>0)low=mid;else time=mid}
 }
 return {at,time,range:at(time)[0]}
}
export function target({speed,height,delta,zero},t){
 const g=zero?0:G,D=10,angle=Math.atan2(height,D)+delta*deg
 const vx=speed*Math.cos(angle),vy=speed*Math.sin(angle),cross=D/vx
 const ground=g?Math.min(2*vy/g,Math.sqrt(2*height/g)):Infinity
 const end=Math.min(ground,cross),hit=cross<=ground&&Math.abs(vy*cross-height)<.32
 const u=Math.min(t,end),drop=g*u*u/2
 return {end,cross,hit,early:ground<cross,angle:angle/deg,x:vx*u,y:vy*u-drop,h:height-drop,drop,vx,vy,g,D}
}
export function series(p,samples,n){
 const entries=samples.slice(0,n).map(([v,a])=>{
  const angle=35+p.jitter*a,speed=16+p.bias+p.noise*v
  return {...arc(speed,angle),speed,angle}
 })
 const mean=entries.reduce((a,x)=>a+x.range,0)/n
 const sigma=Math.sqrt(entries.reduce((a,x)=>a+(x.range-mean)**2,0)/n)
 const bins=Array(32).fill(0)
 for(const x of entries)bins[clamp(Math.floor(x.range)-10,0,bins.length-1)]++
 return {entries,mean,sigma,bins,reference:arc(16,35).range,n}
}
export const R=.043,halfX=.59,halfZ=.39
// Equal smooth spheres: a keeps the tangent component, b gets the normal component.
export function pool({offset,speed},t){
 const b=offset/100,c=Math.sqrt(1-b*b),xB=.26,xA=xB-2*R*c,zA=2*R*b
 const start=-.46,contact=(xA-start)/speed
 function run(x,z,vx,vz){
  const v=Math.hypot(vx,vz)
  let time=v?Math.min(vx>1e-10?(halfX-x)/vx:Infinity,vz?(Math.sign(vz)*halfZ-z)/vz:Infinity):0
  let pocket=false
  for(const sign of [-1,1]){
   const dx=halfX-x,dz=sign*halfZ-z,h=(dx*vx+dz*vz)/v
   const gap=.068**2-(dx*dx+dz*dz-h*h)
   if(h>0&&gap>=0&&(h-Math.sqrt(gap))/v<=time){time=(h-Math.sqrt(gap))/v;pocket=true}
  }
  return {x,z,vx,vz,v,time,pocket}
 }
 const A=run(xA,zA,speed*b*b,speed*b*c),B=run(xB,0,speed*c*c,-speed*b*c)
 // Stop at the first missed cushion, or once both paths have ended.
 const end=contact+Math.min(...[A,B].filter(q=>q.v&&!q.pocket).map(q=>q.time),Math.max(A.time,B.time))
 const dt=clamp(t,0,end)-contact
 for(const q of [A,B]){
  const u=clamp(dt,0,q.time)
  q.now=[q.x+q.vx*u,q.z+q.vz*u];q.sunk=q.pocket&&dt+1e-8>=q.time
 }
 if(dt<0)A.now[0]=start+speed*t
 return {A,B,start,end,contact,after:dt>=0,sunk:Number(A.sunk)+Number(B.sunk)}
}
export const length=.4,spacing=.082,radius=.04
// Pendula separated by 2 mm. Integrate rotation with velocity Verlet. Enforce
// non-penetration and restitution using the contact normal projected onto both tangents.
export function cradle({middle,angle,count}){
 const mass=[.1,.1,middle/1000,.1,.1]
 const q=mass.map((_,i)=>i<count?-angle*deg:0),v=mass.map(()=>0),states=[]
 const energy=()=>mass.reduce((sum,m,i)=>sum+m*(.5*v[i]**2+G*length*(1-Math.cos(q[i]))),0)
 const initial=energy(),h=1/12000
 let hits=0
 for(let frame=0;frame<=480;frame++){
  states.push({q:q.slice(),v:v.slice(),energy:energy(),initial,hits})
  for(let k=0;k<100;k++){
   for(let i=0;i<5;i++){
    v[i]-=.5*h*G*Math.sin(q[i]);q[i]+=v[i]*h/length;v[i]-=.5*h*G*Math.sin(q[i])
   }
   for(let i=0;i<4;i++){
    const j=i+1,dx=spacing+length*(Math.sin(q[j])-Math.sin(q[i])),dy=length*(Math.cos(q[j])-Math.cos(q[i]))
    if(dx*dx+dy*dy>=4*radius**2)continue
    const d=Math.hypot(dx,dy),a=(dx*Math.cos(q[i])-dy*Math.sin(q[i]))/d,b=(dx*Math.cos(q[j])-dy*Math.sin(q[j]))/d
    const rel=a*v[i]-b*v[j],inv=a*a/mass[i]+b*b/mass[j]
    const adjust=(2*radius-d)/inv/length
    q[i]-=adjust*a/mass[i];q[j]+=adjust*b/mass[j]
    if(rel<=0)continue
    const impulse=1.99*rel/inv
    v[i]-=impulse*a/mass[i];v[j]+=impulse*b/mass[j];hits++
   }
  }
 }
 return states
}
export function rewind(s){
 const {id,p}=s
 s.t=0;s.playing=s.finished=false
 if(id==='arcs'){
  const A=arc(p.speed,p.a,p.drag),B=arc(p.speed,p.b,p.drag)
  s.data={A,B,end:Math.max(A.time,B.time)}
 }else if(id==='spread')s.data=series(p,s.samples,p.n)
 else if(id==='cradle'){
  const key=[p.count,p.middle,p.angle].join()
  if(key!==s.key){s.history=cradle(p);s.key=key}
 }
 s.rate=id==='cradle'?(s.slow?.25:1):id==='spread'?1:model(s).end/3.5
}
export function randomize(s){
 s.samples=Array.from({length:100},()=>[2*Math.random()-1,2*Math.random()-1])
 rewind(s)
}
export function initialThrow(id){
 const p=Object.fromEntries(fields[id].map(([key,,,,,v])=>[key,v]))
 Object.assign(p,{drag:0,zero:false,n:5,count:2})
 const s={id,p,az:0,tilt:id==='pool'?1.04:.1,slow:true,hidden:false,runs:{},answer:''}
 if(id==='spread')randomize(s);else rewind(s)
 return s
}
export function model(s){
 const {p,id,t}=s
 if(id==='arcs')return s.data
 if(id==='target')return target(p,t)
 if(id==='spread')return {...s.data,end:0}
 if(id==='pool')return pool(p,t)
 const index=clamp(Math.round(t*120),0,480)
 return {...s.history[index],index,end:4}
}
export function seek(s,t){
 const end=model(s).end
 s.t=clamp(t,0,end);s.finished=s.t>=end-1e-9
 if(s.finished){s.t=end;s.playing=false}
}
export function measurement(s){
 const {id,p}=s,m=model(s)
 const row=(plan,labels,...values)=>({plan,labels:labels.split('|'),values:values.map(v=>+v.toFixed(8))})
 if(id==='arcs')return row('Сравни дальности и времена полёта двух мячей с воздухом и без него.','Угол А, °|Угол Б, °|Скорость, м/с|Дальность А, м|Дальность Б, м|Полёт А, с|Полёт Б, с|Сопротивление, 1/с',p.a,p.b,p.speed,m.A.range,m.B.range,m.A.time,m.B.time,p.drag)
 if(id==='target')return row('Запиши координаты при встрече или касании земли. Сравни вертикальные смещения с тяжестью и без неё.','Время, с|Мяч по x, м|Высота мяча, м|Высота круга, м|Снижение, м|Ускорение, м/с²|Угол, °|Скорость, м/с',s.t,m.x,m.y,m.h,m.drop,m.g,m.angle,p.speed)
 if(id==='spread')return row('Сравни средние дальности и стандартные отклонения для выборок 5 и 100.','Бросков|Среднее, м|Отклонение, м|Эталон, м|Сдвиг среднего, м|Разброс скорости, м/с|Разброс угла, °',m.n,m.mean,m.sigma,m.reference,m.mean-m.reference,p.noise,p.jitter)
 if(id==='pool')return row('Сравни векторы импульсов сразу после удара. Их сумма равна начальному импульсу белого шара.','Смещение, %|Скорость до, м/с|А по x, м/с|А по z, м/с|Б по x, м/с|Б по z, м/с|Масса шара, кг',p.offset,p.speed,m.A.vx,m.A.vz,m.B.vx,m.B.vz,.16)
 return row('Сравни энергию после первой передачи и число отклонившихся шаров при разных массах среднего.','Время, с|Энергия, Дж|Начальная энергия, Дж|Масса центра, г|Отведено шаров|Угол 4, °|Угол 5, °|Столкновений',m.index/120,m.energy,m.initial,p.middle,p.count,m.q[3]/deg,m.q[4]/deg,m.hits)
}
