export const elasticPages=[
 ['sensors','Датчики удара','На кого действует бо́льшая сила?','Столкни тяжёлую и лёгкую тележки. Останови кадр на пике и сравни силы и ускорения.','удар датчик силы третий закон ньютона столкновение фура'],
 ['springs','Две пружины','Как подвесить груз жёстче?','Коснись схемы, чтобы выбрать подвес. Сравни удлинения под одним грузом.','пружины соединение последовательное параллельное жёсткость закон гука'],
 ['launcher','Пружинный старт','Как запасти вчетверо больше энергии?','Сожми пружину на 2 см и отпусти тележку. Повтори для 4 см. Сравни площади под графиком силы.','пружина пуск тележки сжатие энергия работа площадь'],
 ['clocks','Десять колебаний','Что изменит тяжёлый груз?','Засеки десять циклов на пружине и на нити. Увеличь обе массы вчетверо и сравни времена.','период пружинный маятник колебания нить масса время']
].map(([id,name,desc,text,tags])=>({id,stand:id,name,desc,text,tags,mode:'',hall:0,path:'/mechanics/'+id+'/',grade:id==='springs'?'7–9':'9–11',mobileOnly:true}))
export const fields={
 sensors:[['a','Масса А',1,5,.5,4,'кг'],['b','Масса Б',.5,4,.5,1,'кг'],['speed','Скорость А',1,5,.5,3,'м/с']],
 springs:[['mass','Груз',100,600,50,300,'г'],['k','Жёсткость одной пружины',20,60,5,30,'Н/м']],
 launcher:[['cm','Сжатие',1,5,.5,2,'см'],['k','Жёсткость',50,200,10,100,'Н/м'],['mass','Масса тележки',100,500,50,200,'г']],
 clocks:[['length','Длина нити',.4,1.2,.1,.8,'м'],['k','Жёсткость пружины',15,40,5,20,'Н/м']]
}
export const layouts=['Одна','Цепочка','Рядом']
export const gravity=9.81
export function collision({a,b,speed},t){
 // The two bodies compress one massless elastic bumper. Free flight surrounds the contact.
 const k=800,mu=a*b/(a+b),w=Math.sqrt(k/mu),span=Math.PI/w,end=2*span
 const h=Math.min(span,Math.max(0,t-span/2)),active=t>span/2&&t<1.5*span
 const V=a*speed/(a+b),squeeze=active?speed*Math.sin(w*h)/w:0
 const f=k*squeeze,peak=speed*Math.sqrt(k*mu)
 const ratio=Math.cos(w*h),va=V+b*speed*ratio/(a+b),vb=V-a*speed*ratio/(a+b)
 const drift=V*(t-span/2)
 const xa=t<span/2?speed*(t-span/2):drift+squeeze*b/(a+b)+(va-V)*Math.max(0,t-1.5*span)
 const xb=t<span/2?0:drift-squeeze*a/(a+b)+(vb-V)*Math.max(0,t-1.5*span)
 return {k,mu,span,end,peak,va,vb,xa,xb,f,aa:-f/a,ab:f/b,squeeze}
}
export function assembly({k,mass,layout}){
 const load=mass*gravity/1000,K=k*[1,.5,2][layout],x=load/K
 return {load,K,x,each:layout===2?load/2:load,stretch:layout===1?x/2:x,end:0}
}
export function launch({cm,k,mass},t){
 const M=mass/1000,u=cm/100,w=Math.sqrt(k/M),release=Math.PI/(2*w)
 const x=t<release?u*Math.cos(w*t):0,v=u*w*Math.sin(w*Math.min(t,release))
 const travel=u-x+Math.max(0,t-release)*v,E=k*u*u/2,U=k*x*x/2
 return {x,v,travel,E,U,kinetic:M*v*v/2,release,end:3*release,force:k*x}
}
export function oscillators({mass,k,length},t){
 const Ts=2*Math.PI*Math.sqrt(mass/1000/k),Tp=2*Math.PI*Math.sqrt(length/gravity)
 const cycles=T=>Math.min(10,Math.floor(t/T+1e-9)),clock=T=>Math.min(10*T,t)
 const end=10*Math.max(Ts,Tp)
 return {Ts,Tp,end,cs:cycles(Ts),cp:cycles(Tp),ts:clock(Ts),tp:clock(Tp),ys:Math.cos(2*Math.PI*clock(Ts)/Ts),theta:.1*Math.cos(2*Math.PI*clock(Tp)/Tp)}
}
export const model=s=>({sensors:collision,springs:assembly,launcher:launch,clocks:oscillators})[s.id](s.p,s.t)
export function rewind(s){
 s.t=0;s.playing=s.finished=false
 s.rate=s.id==='clocks'?(s.fast?4:1):s.id==='springs'?1:model(s).end/4
}
export function initialElastic(id){
 const p={layout:0,mass:250}
 for(const [key,,,,,v] of fields[id])p[key]=v
 const s={id,p,fast:true,runs:{}}
 rewind(s);return s
}
export function tickElastic(s,dt){
 if(s.id==='springs')return
 s.t+=dt
 const m=model(s)
 if(s.t>=m.end-1e-9){
  s.t=m.end;s.playing=false;s.finished=true
  if(s.id==='clocks')s.runs[s.p.mass]=[10*m.Ts,10*m.Tp]
  if(s.id==='launcher')s.runs[s.p.cm]=m.E
 }
}
export function measurement(s){
 const m=model(s),p=s.p
 const row=(plan,labels,...values)=>({plan,labels:labels.split('|'),values:values.map(v=>+v.toFixed(8))})
 switch(s.id){
 case 'sensors':return row('Сними серию. Сравни две силы в момент максимального сжатия, затем сравни ускорения.','Время, с|Сила на А, Н|Сила на Б, Н|Ускорение А, м/с²|Ускорение Б, м/с²|Масса А, кг|Масса Б, кг|Сжатие, м',s.t,-m.f,m.f,m.aa,m.ab,p.a,p.b,m.squeeze)
 case 'springs':return row('При одинаковых k и массе запиши три подвеса. Как связаны жёсткость и общее удлинение?','Общая жёсткость, Н/м|Удлинение, см|На одной пружине, Н|Удлинение одной, см|Нагрузка, Н|Жёсткость одной, Н/м|Груз, г',m.K,m.x*100,m.each,m.stretch*100,m.load,p.k,p.mass)
 case 'launcher':return row('При одной жёсткости сравни запас энергии для двух начальных сжатий. В серии выбери время для оси X.','Сжатие на старте, см|Запас энергии, Дж|Время, с|Энергия пружины, Дж|Энергия тележки, Дж|Скорость, м/с|Жёсткость, Н/м|Масса, г',p.cm,m.E,s.t,m.U,m.kinetic,m.v,p.k,p.mass)
 case 'clocks':return row('Дождись десяти циклов. Запиши время для 250 и 1000 г при одинаковых k и длине нити.','Масса, г|На пружине, с|На нити, с|Циклов пружины|Циклов нити|Жёсткость, Н/м|Длина нити, м',p.mass,m.ts,m.tp,m.cs,m.cp,p.k,p.length)
 }
}
