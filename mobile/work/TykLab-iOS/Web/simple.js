import {exhibit as E,field as F,choice as C,sin,cos,tan,asin,acos,atan,atan2,PI,sqrt,abs,hypot,min,max,round,floor,exp,log,pow,tau,D,G,clamp,range,gold,ice,green,red,white,muted,dark,violet,blue,fmt as f} from './exhibit.js'

// Integrate one downhill and uphill pass in arc length using work–energy.
function skate(p,t,s){
 const {h,w,mu}=p,key=[h,w,mu].join()
 if(s.custom.track!==key){
  const pts=[[0,-w,h,0,0]],ds=w/500
  let time=0,d=0,last=0
  for(let i=1;i<=1000;i++){
   let x=i*ds-w,y=h*(x/w)**2
   const prev=pts.at(-1),dist=hypot(ds,y-prev[2])
   let K=h-y-mu*(d+dist),portion=1
   if(K<0){
    portion=last/(last-K);x=prev[1]+ds*portion;y=prev[2]+(y-prev[2])*portion;K=0
   }
   d+=dist*portion
   time+=2*dist*portion/(sqrt(2*G*last)+sqrt(2*G*K)||1)
   pts.push([time,x,y,sqrt(2*G*K),mu*d])
   if(!K)break
   last=K
  }
  s.custom={track:key,pts,time}
 }
 const {pts,time}=s.custom,i=pts.findIndex(a=>a[0]>=t)
 const [_,x,y,v,Q]=pts[i<0?pts.length-1:i]
 return {out:[y,v,Q*G*50,50*G*h],x,time}
}
function loop(p,t,s){
 const {r,k}=p,key=[r,k].join()
 if(key!==s.custom.loop){
  const pts=[],loss=k<2.5,end=loss?acos((2-2*k)/3):tau
  const speed=a=>sqrt(2*G*r*(k-1+cos(a)))
  let time=0
  for(let i=0;i<=720;i++){
   const a=end*i/720
   if(i)time+=r*end/720/speed(a-end/1440)
   pts.push([time,r*sin(a),r*(1-cos(a)),speed(a),max(0,G*(2*k-2+3*cos(a)))])
  }
  const split=time,peak=pts[360][0]
  if(loss){
   const [_,x,y,v]=pts.at(-1),u=v*cos(end),w=v*sin(end)
   const delay=(w+sqrt(w*w+2*G*y))/G
   for(let i=1;i<=180;i++){
    const dt=i*delay/180,X=x+u*dt,Y=max(0,y+w*dt-G*dt*dt/2)
    if(i>2&&hypot(X,Y-r)>r+1e-8)break
    time=split+dt;pts.push([time,X,Y,hypot(u,w-G*dt),0])
   }
  }
  s.custom={loop:key,pts,loss,time,split,peak}
 }
 const {pts,time,loss,split,peak}=s.custom
 const [_,x,y,v,N]=pts.find(row=>row[0]>=t-1e-9)||pts.at(-1)
 return {out:[y,v,N,k*r],x,time,loss,split,peak}
}
export const simple=[
 E(27,'Качели и гири',{m:F('Пассажир слева',30,10,60,5,'кг'),a:F('Плечо слева',3,.5,4,.25,'м'),b:F('Плечо справа',1.5,.5,4,.25,'м'),w:F('Пассажир справа',60,40,90,5,'кг'),guess:F('Проверочная гиря',50,40,90,5,'кг')},'Слева, Н·м|Справа, Н·м|Разность, Н·м',
 'M₁ = @m · 9,81 · @a ≈ @A Н·м|M₂ = @w · 9,81 · @b ≈ @B Н·м|При равновесии m₂ = [m₁ℓ₁;ℓ₂]',
 ({m,a,w,b})=>[m*G*a,w*G*b,G*(m*a-w*b)],
 ({line,dot,path,label,ball,box},p,v,t,s)=>{
  const slope=.21*Math.sign(v[2])
  path([[320,175],[265,289],[375,289]],muted,2,[],blue)
  line(28,289,612,289,muted,4);line(42,175+278*slope,598,175-278*slope,white,14)
  for(const [x,c,M,l] of [[-60*p.a,gold,p.m,p.a],[60*p.b,ice,p.w,p.b]]){
   const X=320+x,y=175-x*slope
   line(320,175,X,y,c,8);line(X,y,X,242,c,1)
   const h=35+(s.custom.hide&&x>0?25:M*.48)
   box(X-25,y-h,50,h-9,11,c);ball(X,y-h-15,17,c)
   label(x>0&&s.custom.hide?'?':M+' кг',X,y-h-40,c,20)
   label(f(l)+' м',320+x*.65,264,c,18,72)
  }
  dot(320,175,10,dark);label(v[2]===0?'Равновесие':v[2]>0?'Перевес слева':'Перевес справа',320,34,green,23)
 },{buttons:{'Скрыть массу':s=>{s.custom.hide=true;s.p.w=[45,60,75,90][floor(Math.random()*4)];s.ref=null},'Проверить':s=>{s.note=s.p.guess===s.p.w?'Верно! '+s.p.w+' кг':s.p.guess<s.p.w?'Гиря легче пассажира':'Гиря тяжелее пассажира';if(s.p.guess===s.p.w)s.custom.hide=false}},
 hide:(k,s)=>k==='w'&&s.custom.hide,value:(i,s)=>s.custom.hide&&i?'?':null,
 touch:(s,x,y,set,go,q)=>set(q.x<320?{a:(320-x)/60}:{b:(x-320)/60}),note:'Моменты показаны для горизонтальной балки. Наклон указывает сторону перевеса. Перетаскивай пассажиров. В режиме загадки проверь ответ гирей до открытия расчётов.'}),
 E(28,'Подъёмный кран',{n:C('Несущие ветви','1|2|4|6',1),m:F('Ящик',40,10,100,5,'кг')},'Сила, Н|Вытянуто, м|Работа, Дж|Высота, м|Ветвей',
 'F = [mg;n] = [@m · 9,81;@E] ≈ @A Н|s = n h = @E · @D = @B м|A = Fs = mgh ≈ @C Дж',
 ({m,n},t)=>{const k=[1,2,4,6][n];return [m*G/k,k*t/4,m*G*t/4,t/4,k]},
 ({line,ring,dot,box,label,arrow},p,[F,l,A,h,n],t)=>{
  const x=296-n*24,y=224-h*112
  box(68,18,490,14,6,muted)
  const wheel=(a,b)=>{dot(a,b,24,'#365779');ring(a,b,24,gold,4);dot(a,b,7,white)}
  for(let i=0;i<n;i++){
   const a=x+i*48
   line(a,i===0&&n>1?24:60,a,y,ice,4)
   if(i%2===0&&n>1)wheel(a+24,y)
   if((n-i)%2===1)wheel(a+24,60)
  }
  const hand=x+n*48
  line(hand,60,hand,115+h*145,gold,4);arrow(hand,112+h*145,hand,163+h*145,gold)
  const mid=x+24*(n-1)
  if(n>1)line(x+24,y,x+(n-1)*48-24,y,white,6)
  line(mid,y,mid,y+33,white,5);box(mid-49,y+28,98,55,7,gold)
  label(p.m+' кг',mid,y+64,dark,23)
  label(n+'×',80,134,ice,32);label(f(h,2)+' м',80,187,white,22)
  label('Тяни ↓',531,95,gold,22)
 },{end:4,touch:(s,x,y,set,go)=>go((y-112)/145*4),buttons:{'Поднять на 1 м':(s,set,go)=>go(4)},note:'Блоки и трос невесомы, трения нет. Положение свободного конца показано схематично. Проведи пальцем вниз.'}),
 E(29,'Пандус',{l:F('Длина пандуса',5,2,9,.5,'м'),h:F('Высота',1,.5,2,.25,'м'),m:F('Масса груза',30,10,80,5,'кг'),mu:F('Коэффициент трения',0,0,.5,.05)},'Тяга, Н|Работа за путь, Дж|КПД, %|Полезная работа, Дж|Потери, Дж',
 'F = mg (sin α + μ cos α) ≈ @A Н|A = @A · @l ≈ @B Дж|η = [mgh;Fs] · 100 % ≈ @C %',
 ({l,h,m,mu})=>{const U=m*G*h,Q=m*G*mu*sqrt(l*l-h*h);return [(U+Q)/l,U+Q,100*U/(U+Q),U,Q]},
 ({line,label,arrow,bar,g},p,v,t)=>{
  const b=sqrt(p.l**2-p.h**2)*54,h=p.h*54,x=83+b*t/4,y=238-h*t/4
  line(24,245,606,245,muted,4);line(83+b,238,83+b,245-h,muted,3)
  line(83,238,83+b,238-h,ice,10)
  g.save();g.translate(x,y);g.rotate(-asin(p.h/p.l));g.fillStyle=gold;g.fillRect(-28,-46,56,40);arrow(0,-29,66,-29,green);g.restore()
  label('Путь '+f(p.l)+' м',155,40,ice,22);label('Подъём '+f(p.h)+' м',420,40,gold,22)
  bar(36,271,560,1,red,13);bar(36,271,560,v[2]/100,green,13)
  label('Подъём '+f(v[3],1)+' Дж',164,313,green);label('Трение '+f(v[4],1)+' Дж',458,313,red)
 },{end:4,buttons:{'Короткий':{l:2},'Длинный':{l:8},'С трением':{mu:.2}},note:'Груз скользит равномерно, сила направлена вдоль опоры. Работа и КПД рассчитаны для полного пути.'}),
 E(30,'Скейт-парк',{h:F('Высота',3,1,4,.25,'м'),w:F('Полуширина',4,2,5,.25,'м'),mu:F('Сопротивление F/mg',0,0,.15,.01)},'Высота, м|Скорость, м/с|Нагрев, Дж|Запас, Дж',
 'E₀ = 50 · 9,81 · @h ≈ @D Дж|E₀ = mgy + [mv²;2] + Q|Q ≈ @C Дж',
 skate,({space,label,bar,line},p,v,t,s,m)=>{
  const P=x=>[320+47*x,280-47*p.h*(x/p.w)**2,0]
  space(({rod,block,sphere})=>{
   for(let j=0;j<52;j++){
    const x=(j/26-1)*p.w,a=P(x),b=P(x+p.w/26)
    for(const z of [-19,19]){a[2]=b[2]=z;rod(a,b,4,ice)}
    if(j%3===0)rod([...a.slice(0,2),-19],a,3,muted)
   }
   const [x,y]=P(m.x),a=atan(2*p.h*m.x/p.w**2)
   const at=(u,h,z=0)=>[x+u*cos(a)-h*sin(a),y-u*sin(a)-h*cos(a),z]
   const panel=(u,h,z,w,H,d,c)=>{
    const o=block(at(u,h,z),w,H,d,c);if(o)o.rotation.z=a
   }
   for(const side of [-1,1]){
    const u=side*16
    rod(at(u,9,-20),at(u,9,20),2.6,muted)
    for(const z of [-19,19]){
     sphere(at(u,9,z),6.2,dark)
     sphere(at(u,9,z+Math.sign(z)*4),3.7,gold)
    }
    for(const z of [-14,14])rod(at(side*23,17,z),at(side*30,21,z),2.7,gold)
    rod(at(side*30,21,-14),at(side*30,21,14),2.7,gold)
    panel(side*10,20,0,9,5,14,blue)
    rod(at(side*10,21),at(side*6,33),3,ice)
   }
   panel(0,16,0,49,5,33,gold)
   panel(0,35,0,22,12,17,blue)
   sphere(at(0,49),13,blue)
   panel(0,49,10,23,11,5,dark)
   for(const side of [-1,1]){
    sphere(at(side*5,49,13),2.2,ice)
    rod(at(side*9,37),at(side*18,32),3,blue)
    sphere(at(side*18,32),4.3,gold)
   }
  })
  label('Старт '+f(p.h)+' м',130,33,white,21);label('50 кг',493,33,gold,20)
  if(!s.az&&!s.tilt)line(56,P(-p.w)[1],584,P(p.w)[1],green,1)
  bar(33,306,574,1,red);bar(33,306,574,1-v[2]/v[3],ice);bar(33,306,574,v[0]/p.h,gold)
 },{end:(p,s)=>skate(p,0,s).time,space:true,tilt:.16,az:-.14,rate:.65,buttons:{'Без потерь':{mu:0},'Трение':{mu:.08},'Финиш':(s,set,go)=>go(100)},touch:(s,x,y,set,go,finger)=>finger.x<300?set({w:(320-x)/47,h:(280-y)/47}):false,note:'Слева измени изгиб пальцем, справа вращай вид. Золотая полоса — потенциальная энергия, голубая — кинетическая, красная — нагрев. Считаем скейт с пассажиром материальной точкой. Сопротивление постоянно вдоль пути. Останавливаемся при первом развороте.'}),
 E(31,'Мёртвая петля',{k:F('Высота в радиусах',2.2,1.1,3.5,.05,'R'),r:F('Радиус',2,1,3,.25,'м')},'Высота, м|Скорость, м/с|Реакция, Н|Старт, м',
 'v² = 2g (h − y) ≈ 2 · 9,81 · (@D − @A)|hₘᵢₙ = 2,5 R = 2,5 · @r м|На вершине N = m ( [v²;R] − g )',
 loop,({space,label},p,v,t,s,m)=>{
  const P=a=>[328+108*sin(a),285-108*(1-cos(a)),0]
  space(({rod,sphere})=>{
   for(let i=0;i<80;i++)rod(P(tau*i/80),P(tau*(i+1)/80),4,ice)
   rod([83,285,0],[558,285,0],4,muted)
   sphere([328+m.x*108/p.r,285-v[0]*108/p.r,0],13,gold)
  })
  label('Старт '+f(p.k)+' R',126,33,white)
  label(m.loss&&t>=m.split-1e-6?'Отрыв':'Контакт',491,33,m.loss&&t>=m.split-1e-6?gold:green)
 },{space:true,rate:.4,end:(p,s)=>loop(p,0,s).time,buttons:{'Граница':{k:2.5},'Отрыв или верх':(s,set,go)=>{const m=loop(s.p,0,s);go(m.loss?m.split:m.peak)}},note:'Старт внизу со скоростью после спуска с высоты h. Точечная тележка массой 1 кг, без трения. После отрыва показан свободный полёт до новой встречи с рельсом.'}),
 E(32,'Вращающийся диск',{r:F('Радиус грузов',1,.25,1,.05,'м'),m:F('Каждый груз',2,1,4,.5,'кг')},'Скорость, рад/с|Момент инерции, кг·м²|Энергия, Дж|Момент импульса, кг·м²/с|Работа, Дж',
 'I = 1 + 2 · @m · @r² ≈ @B|ω = [L;I] ≈ [@D;@B] ≈ @A|E = [Iω²;2] ≈ @C Дж|Работа ≈ @E Дж',
 ({r,m},t,s)=>{const I=1+2*m*r*r,L=(1+2*m)*1.5,E=L*L/(2*I);return [L/I,I,E,L,E-.75*L]},
 ({space,label},p,v,t,s)=>{
  const a=v[0]*t+(s.custom.phase||0)
  space(({rod,sphere})=>{
   rod([320,185,0],[320,209,0],192,'#23617f')
   rod([320,68,0],[320,245,0],7,white)
   for(let i=0;i<12;i++)rod([320+165*cos(a+i*PI/6),182,165*sin(a+i*PI/6)],[320+188*cos(a+i*PI/6),182,188*sin(a+i*PI/6)],3,ice)
   for(const sign of [-1,1]){
    const q=[320+sign*168*p.r*cos(a),160,sign*168*p.r*sin(a)]
    rod([320,160,0],q,5,white);sphere(q,20,sign===1?gold:green)
   }
  })
  label('L = '+f(v[3]),100,36,ice);label(f(v[0]/tau,2)+' об/с',480,36,green)
 },{space:true,tilt:.45,end:18,live:true,buttons:{'К оси':{r:.3},'К краю':{r:1}},init:s=>s.custom.omega=1.5,change:s=>{const p=s.p,o=1.5*(1+2*p.m)/(1+2*p.m*p.r**2);s.custom.phase=(s.custom.phase||0)+(s.custom.omega-o)*s.t;s.custom.omega=o},note:'Меняй радиус на ходу при постоянной массе. Собственный момент инерции платформы 1 кг·м². Начальная скорость 1,5 рад/с при радиусе 1 м. Работа отсчитана от этого состояния.'}),
 E(33,'Обрыв нити',{a:F('Угол отпускания',90,0,360,5,'°'),w:F('Скорость вращения',2,1,4,.25,'рад/с'),guess:F('Прогноз от радиуса',0,-180,180,15,'°')},'Скорость, м/с|Ускорение, м/с²|Путь после, м',
 'v = ωR = @w · 1 = @A м/с|До обрыва a = [v²;R] = @A² м/с²|После обрыва a = 0',
 ({w},t)=>[w,t<1/w?w*w:0,max(0,t*w-1)],
 ({line,arrow,dot,ball,ring,label},p,v,t)=>{
  const a=p.a*D+min(0,t*p.w-1),c=cos(a),b=sin(a),x=320+92*c,y=166-92*b
  ring(320,166,92,muted);dot(320,166,6,white)
  if(v[1]){line(320,166,x,y,white,3);arrow(x,y,x-63*c,y+63*b,red)}
  const u=x-v[2]*92*b,w=y-v[2]*92*c
  line(x,y,u,w,ice,4)
  const r=p.a*D,X=320+92*cos(r),Y=166-92*sin(r)
  arrow(X,Y,X+56*cos(r+p.guess*D),Y-56*sin(r+p.guess*D),gold)
  if(!v[1])arrow(u,w,u-20*b,w-20*c,ice)
  ball(u,w,11);label(v[1]?'Нить натянута':'Свободный полёт',140,32,white)
 },{end:p=>2.15/p.w,rate:.3,buttons:{'Обрыв':(s,set,go)=>go(1/s.p.w),'Проверить':(s,set,go)=>{go(99);s.note=s.p.guess===90?'Точно по касательной!':'Посмотри на угол между радиусом и голубым следом.'}},note:'Радиус 1 м. Угол отсчитывается против часовой стрелки. Оранжевая стрелка — прогноз, красная — ускорение.'})
]
