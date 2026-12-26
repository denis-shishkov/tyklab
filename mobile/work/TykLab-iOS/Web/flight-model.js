export const flightPages=[
 ['chaos','Двойной маятник','Что изменит одна десятая градуса?','Пусти две почти одинаковые системы. Сравни следы концов при больших и малых углах.','двойной маятник хаос угол чувствительность траектория'],
 ['film','Падение по кадрам','Как измерить g по видео?','Поставь метку А в момент отпускания, Б — на последнем кадре до касания. Сравни разные частоты съёмки.','ускорение свободное падение измерение видео кадры вакуум'],
 ['chute','Парашют','Можно падать с ускорением вверх?','Выбери момент раскрытия и площадь купола. Сравни стрелки скорости и ускорения до и после раскрытия.','падение воздух сопротивление парашют скорость ускорение']
].map(([id,name,desc,text,tags])=>({id,stand:id,name,desc,text,tags,mode:'',hall:0,path:'/mechanics/'+id+'/',grade:'9–11',mobileOnly:true}))
export const fields={
 chaos:[['angle','Верхнее звено',-165,165,1,125,'°'],['lower','Нижнее звено',-165,165,1,-60,'°'],['diff','Разница стартовых углов',0,1,.1,.1,'°']],
 film:[['height','Высота падения',1,8,.1,3.4,'м']],
 chute:[['area','Площадь купола',10,40,1,24,'м²'],['open','Раскрытие через',2,12,.5,7,'с'],['mass','Масса снаряжения и груза',50,100,5,75,'кг']]
}
const G=9.81,rad=Math.PI/180
export const fpsList=[12,30,120]
// Equal 1 kg point masses on two massless 1 m rods. Angles from downward vertical.
function derivative([a,b,u,v]){
 const c=Math.cos(a-b),d=Math.sin(a-b)
 const A=-2*G*Math.sin(a)-d*v*v,B=-G*Math.sin(b)+d*u*u
 return [u,v,(A-c*B)/(2-c*c),(2*B-c*A)/(2-c*c)]
}
export function energy([a,b,u,v]){
 return u*u+.5*v*v+u*v*Math.cos(a-b)+G*(3-2*Math.cos(a)-Math.cos(b))
}
function step(q,h){
 const offset=(v,t)=>q.map((x,i)=>x+t*v[i])
 const a=derivative(q),b=derivative(offset(a,h/2)),c=derivative(offset(b,h/2)),d=derivative(offset(c,h))
 return q.map((x,i)=>x+h*(a[i]+2*b[i]+2*c[i]+d[i])/6)
}
const frames=60
export function pair({angle,lower,diff},duration=16){
 const history=[]
 let a=[angle*rad,lower*rad,0,0],b=[(angle+diff)*rad,lower*rad,0,0]
 const point=([x,y])=>[Math.sin(x),Math.cos(x),Math.sin(x)+Math.sin(y),Math.cos(x)+Math.cos(y)]
 for(let i=0;i<=duration*frames;i++){
  const A=point(a),B=point(b)
  history.push({A,B,dx:A[2]-B[2],dy:A[3]-B[3],gap:Math.hypot(A[2]-B[2],A[3]-B[3]),ea:energy(a),eb:energy(b)})
  for(let n=0;n<6;n++){a=step(a,1/360);b=step(b,1/360)}
 }
 return history
}
export function film({height,fps},t,A,B){
 const zero=fps/2,landing=Math.sqrt(2*height/G),last=zero+Math.ceil(landing*fps)-1
 const end=(last+1)/fps,index=Math.min(last+1,Math.round(t*fps))
 const y=i=>Math.min(height,G*Math.max(0,(i-zero)/fps)**2/2)
 const dt=(B-A)/fps,valid=Number.isInteger(A)&&Number.isInteger(B)&&A>=0&&B>A&&B<=last+1
 const estimate=valid?2*height/dt**2:0
 return {index,zero,last,end,landing,y,valid,dt:valid?dt:0,estimate,error:valid?100*(estimate/G-1):0,correct:A===zero&&B===last}
}
// Constant drag coefficient intervals are exact. Integrate the three seconds
// of canopy inflation with RK4 at 240 Hz and a fractional final step.
const hz=240
const fill=t=>{const x=Math.min(1,Math.max(0,t/3));return x*x*(3-2*x)}
let curve
export function chute({area,open,mass},time){
 const terminal=(S,C)=>Math.sqrt(2*mass*G/(1.225*C*S))
 const before=terminal(.7,1),after=terminal(area,1.5)
 const stage=(V,v0,t)=>{
  const u=G*t/V,r=v0/V,z=Math.tanh(u)
  return [V*(r+z)/(1+r*z),V*V/G*Math.log(Math.cosh(u)+r*Math.sinh(u))]
 }
 const t=time-open,cs=t=>.7+(1.5*area-.7)*fill(t)
 const acc=(t,v)=>G-1.225*cs(t)*v*v/(2*mass)
 function advance([v,d],t,h){
  const k1=acc(t,v),v2=v+h*k1/2,k2=acc(t+h/2,v2)
  const v3=v+h*k2/2,k3=acc(t+h/2,v3),v4=v+h*k3,k4=acc(t+h,v4)
  return [v+h*(k1+2*k2+2*k3+k4)/6,d+h*(v+2*v2+2*v3+v4)/6]
 }
 if(!curve||curve.area!==area||curve.open!==open||curve.mass!==mass){
  const points=[stage(before,0,open)]
  for(let i=0;i<3*hz;i++)points.push(advance(points[i],i/hz,1/hz))
  curve={area,open,mass,points}
 }
 const points=curve.points
 let v,d
 if(t<=0)[v,d]=stage(before,0,time)
 else if(t>=3){
  const [v0,d0]=points.at(-1)
  ;[v,d]=stage(after,v0,t-3);d+=d0
 }else{
  const i=Math.floor(t*hz)
  ;[v,d]=advance(points[i],i/hz,t-i/hz)
 }
 const V=terminal(cs(t),1),drag=mass*G*(v/V)**2
 return {end:20,v,d,before,after,V,drag,a:G-drag/mass,weight:mass*G,deployed:t>=0,fill:fill(t)}
}
export const model=s=>{
 if(s.id==='film')return film(s.p,s.t,s.A,s.B)
 if(s.id==='chute')return chute(s.p,s.t)
 const index=Math.min(s.history.length-1,Math.round(s.t*frames))
 return {...s.history[index],index,end:(s.history.length-1)/frames}
}
export function rewind(s){
 s.t=0;s.playing=s.finished=false
 s.rate=s.id==='film'?.45:s.id==='chute'?2:1
 if(s.id==='chaos'){
  const key=JSON.stringify(s.p)
  if(s.key!==key){s.history=pair(s.p);s.key=key}
 }
 if(s.id==='film'){s.A=null;s.B=null}
}
export function initialFlight(id){
 const p=Object.fromEntries(fields[id].map(([k,,,,,v])=>[k,v]))
 if(id==='film')p.fps=30
 const s={id,p,runs:{},az:.15,tilt:.1}
 rewind(s);return s
}
export function seek(s,t){
 const {end}=model(s)
 s.t=Math.max(0,Math.min(end,t))
 s.finished=s.t>=end-1e-10
 if(s.finished){s.t=end;s.playing=false}
}
export function tickFlight(s,dt){seek(s,s.t+dt)}
export function measurement(s){
 const m=model(s),p=s.p
 const row=(plan,labels,...values)=>({plan,labels:labels.split('|'),values:values.map(v=>+v.toFixed(8))})
 switch(s.id){
 case 'chaos':return row('Сравни расстояние между концами через одинаковое время для двух пар начальных углов.','Время, с|Расстояние, м|Δx, м|Δy, м|Верх, °|Низ, °|Разница, °',m.index/frames,m.gap,m.dx,m.dy,p.angle,p.lower,p.diff)
 case 'film':return row('Отметь отпускание и последний полный кадр. Запиши по одному результату для каждой частоты. Сравни относительную ошибку.','Частота, кадр/с|Высота, м|А, кадр|Б, кадр|Интервал, с|Оценка g, м/с²|Ошибка, %',p.fps,p.height,s.A??-1,s.B??-1,m.dt,m.estimate,m.error)
 case 'chute':return row('Запиши скорость и ускорение до раскрытия и сразу после него. Проследи за приближением скорости к пределу.','Время, с|Скорость, м/с|Ускорение, м/с²|Сила тяжести, Н|Сопротивление, Н|Предел при текущем куполе, м/с|Площадь купола, м²|Раскрытие, с|Масса, кг',s.t,m.v,m.a,m.weight,m.drag,m.V,p.area,p.open,p.mass)
 }
}
