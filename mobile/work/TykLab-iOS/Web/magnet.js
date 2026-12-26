import {exhibit as E,field as F,choice as C,sin,cos,tan,asin,acos,atan,atan2,PI,sqrt,abs,hypot,min,max,round,floor,exp,log,pow,tau,D,G,clamp,range,gold,ice,green,red,white,muted,dark,violet,blue,fmt as f} from './exhibit.js'

function compass(p,x,y){
 const z=p.z
 let u=0,v=0
 for(const [a,dir] of [[-1,p.left?-1:1],[1,p.right?-1:1]]){
  const dx=x-a*16,r2=max(.01,dx*dx+y*y+z*z)
  u+=dir*(3*dx*dx/r2-1)*1e5/r2**1.5
  v+=dir*3*dx*y*1e5/r2**2.5
 }
 return [u,v]
}
function magnet({block},x,y,w,sign=1,a=0){
 for(const i of [-1,1]){
  const o=block([x+i*w*.25*cos(a),y+i*w*.25*sin(a),0],w/2,36,32,i*sign>0?red:blue)
  if(o)o.rotation.z=-a
 }
}
function coil({rod},x,y,n,width=136,r=46){
 const steps=min(18,round(n/10)+4)*10
 let point=[x-width/2,y+r,0]
 for(let i=1;i<=steps;i++){
  const q=[x-width/2+width*i/steps,y+r*cos(tau*i/10),r*sin(tau*i/10)]
  rod(point,q,3,'#e89356');point=q
 }
}
function pulse(p,t){
 const a=t/p.d,u=a<1?a:a<=2?1:3-a,phase=PI*u
 return [(1-cos(phase))*.5,-PI*.5*sin(phase)*(a<=1?1:a>=2?-1:0)/p.d,u]
}
function motor(p,t,s){
 const key=[p.i,p.flip].join()
 if(key!==s.custom.key){
  const points=[]
  let a=0,w=0
  for(let i=0;i<=4800;i++){
   const j=p.i*(p.flip?1:Math.sign(cos(a))),torque=.04*j*cos(a)
   points.push({a,w,j,torque})
   w+=(torque-.012*w)/(.025*480);a+=w/480
  }
  s.custom={key,points}
 }
 const q=s.custom.points[round(t*480)]
 return {...q,out:[q.torque,q.w,q.j]}
}
function rc(p){
 const C=8.854*p.S*.1/p.d,T=p.r*C*.001
 return {C,T}
}
function tuned(p){
 const f0=1e3/(tau*sqrt(p.l*p.c)),I=f=>1/hypot(p.r,tau*f*p.l-1e6/(tau*f*p.c))
 return {f0,I}
}
function bridge(p,t,s){
 const key=[p.c,p.link].join()
 if(s.custom.key!==key){
  const rows=[]
  let v=0
  for(let i=0;i<=1200;i++){
   const input=6*sin(i*PI/200),source=p.link?abs(input):max(0,input),prev=p.c?v*exp(-.00005/(1000*p.c*1e-6)):0
   v=max(source,prev)
   rows.push({input,v,conduct:source>=prev&&source>.0001})
  }
  const last=rows.slice(-400).map(q=>q.v)
  s.custom={rows,key,ripple:max(...last)-min(...last)}
 }
 const {rows,ripple}=s.custom,q=rows[round(t*20000)]
 return {...q,rows,out:[q.input,q.v,ripple]}
}
export const magnetLab=[
 E(47,'Компас между магнитами',{left:C('Левый магнит','S → N|N → S'),right:C('Правый магнит','S → N|N → S'),x:F('Координата x',0,-20,20,1,'см'),y:F('Координата y',4,-10,10,1,'см'),z:F('Высота',3,2,12,1,'см')},'Поле в плоскости, мкТл|Направление, °|Высота, см',
 'B⃗ = B⃗₁ + B⃗₂|Bгор = √(Bₓ² + Bᵧ²) ≈ @A мкТл',
 p=>{const [u,v]=compass(p,p.x,p.y);return [hypot(u,v),atan2(v,u)/D,p.z]},
 ({space,label},p,v)=>{
  space(k=>{
   const {rod,sphere}=k
   for(const a of [-1,1])magnet(k,320+a*192,165,94,(a<0?p.left:p.right)?-1:1)
   for(let i=-5;i<=5;i++)for(let j=-2;j<=2;j++){
    const [u,v]=compass(p,4*i,4*j),l=hypot(u,v)
    if(l<1e-6)continue
    const a=[320+48*i,165-48*j,p.z*4],b=[a[0]+u*26/l,a[1]-v*26/l,a[2]]
    rod(a,b,1.3,muted);sphere(b,3,ice)
   }
   const x=320+p.x*12,y=165-12*p.y,z=4*p.z+8
   rod([x,y,z-4],[x,y,z],31,dark)
   if(v[0]>1e-6)for(const d of [-1,1])rod([x,y,z],[x+d*25*cos(v[1]*D),y-d*25*sin(v[1]*D),z],5,d>0?red:white)
  })
  label(v[0]<1e-6?'Компенсация':'Красный конец — N',278,30,white)
 },{space:true,touch:(s,x,y,set,go,q)=>q.x<65||s.az||s.tilt?false:set({x:(x-320)/12,y:(165-y)/12}),buttons:{'Сверху':s=>{s.az=s.tilt=0},'В центр':{x:0,y:0}},value:(i,s,m)=>i===1&&m.out[0]<1e-6?'—':null,note:'Два идеальных диполя по 1 А·м². Точки отмечают конец каждой стрелки. Стрелка компаса реагирует на горизонтальное поле. В точном нуле направление не определено. Для поворота тяни слева.'}),
 E(48,'Магнитный кран',{n:F('Витки',80,20,180,10),i:F('Ток',1,-3,3,.1,'А'),core:C('Сердечник','Воздух|Железо',1)},'Поле, мТл|Скрепки, шт.|Ампер-витки',
 'B₀ = μ₀ NI / ℓ|NI = @n · (@i) = @C|B ≈ @A мТл',
 p=>{const x=p.n*p.i,B=p.core?120*Math.tanh(x/190):.012566*x;return [B,floor(12*(B/120)**2),x]},
 ({space,label},p,v)=>{
  space(k=>{
   const {rod}=k
   if(p.core)rod([172,118,0],[460,118,0],34,'#6a86a5')
   coil(k,310,118,p.n,240)
   for(let i=0;i<12;i++){
    const x=i<v[1]?421+(i%4)*19:80+i*41,y=i<v[1]?147+floor(i/4)*34:282
    rod([x,y,3],[x+7,y+24,3],3,white);rod([x+7,y+24,3],[x+10,y,3],2,ice)
   }
  })
  if(p.i){label(p.i>0?'S':'N',116,128,ice,28);label(p.i>0?'N':'S',507,128,gold,28)}
 },{space:true,tilt:.15,buttons:{'Сменить полюса':(s,set)=>set({i:-s.p.i}),'Заморозить ток':s=>{s.custom.lock=!s.custom.lock;s.note=s.custom.lock?'Ток зафиксирован':'Ток доступен'}},hide:(k,s)=>k==='i'&&s.custom.lock,note:'Оценочная модель. Длина катушки 10 см. Для сердечника B = 120 tanh(NI/190) мТл. Число скрепок условно пропорционально квадрату поля и округлено вниз.'}),
 E(49,'Магнит и катушка',{n:F('Витки',80,20,180,10),d:F('Время ввода',1,.5,2,.25,'с')},'Поток, мВб|ЭДС, мВ|Витков',
 'ℰ = −N [dΦ;dt] ≈ @B мВ',
 (p,t)=>{const [phi,rate,u]=pulse(p,t);return {out:[phi,-p.n*rate,p.n],u}},
 ({space,path,line,label},p,v,t,s,m)=>{
  space(k=>{coil(k,394,100,p.n,149,50);magnet(k,117+274*m.u,100,152)})
  line(61,251,585,251,muted)
  for(const i of [0,1])path(range(151,j=>[61+j*3.48,251-pulse(p,p.d*j/50)[i]*[51,-19][i]]),i?gold:ice,3)
  const x=61+522*t/(3*p.d)
  line(x,184,x,316,white);label('Поток',133,183,ice);label('ЭДС',509,183,gold)
 },{space:true,end:p=>3*p.d,rate:.6,buttons:{'Ввод':(s,set,go)=>go(.5*s.p.d),'Стоп':(s,set,go)=>go(1.5*s.p.d),'Вывод':(s,set,go)=>go(2.5*s.p.d)},note:'Поток одного витка задан плавным косинусным профилем от 0 до 1 мВб. Графики в разных масштабах. Перематывай опыт по нижней полосе.'}),
 E(50,'Генератор фары',{n:F('Число витков',100,20,200,10),f:F('Частота',2,.5,6,.5,'Гц')},'ЭДС, В|Амплитуда, В|Период, с',
 'ℰ₀ = 2πfNΦ₀ ≈ @B В|T = [1;@f] ≈ @C с',
 (p,t)=>{const A=tau*p.n*p.f*.001;return [A*sin(tau*p.f*t),A,1/p.f]},
 ({space,graph,line,label,dot},p,v,t)=>{
  space(k=>{magnet(k,166,121,144,1,tau*p.f*t);coil(k,389,126,p.n,142,54)})
  dot(535,126,21+abs(v[0])*2,abs(v[0])>.2?gold:muted)
  graph(u=>v[1]*sin(tau*p.f*u*2),-8,8,52,216,532,90)
  line(52+266/p.f,208,52+266/p.f,309,gold)
  const x=52+266*t;line(x,211,x,312,green,3)
  label('Один оборот до жёлтой метки',333,204,white,16)
 },{space:true,end:2,rate:.35,note:'Максимальный магнитный поток одного витка 1 мВб. Ширина графика 2 с. Лампа показывает модуль ЭДС, без учёта нагрузки.'}),
 E(51,'Мотор и коллектор',{i:F('Ток',2,-3,3,.25,'А'),flip:C('Коллектор','Работает|Отключён')},'Момент, Н·м|Скорость, рад/с|Ток рамки, А',
 'M = k I cos θ ≈ @A Н·м|Iрамки = @C А',
 motor,({space,label,arrow},p,v,t,s,m)=>{
  space(({rod,block})=>{
   for(const d of [-1,1]){
    block([320+210*d,166,0],72,158,133,d<0?red:blue)
    const x=320+122*d*cos(m.a),y=166-122*d*sin(m.a)
    rod([x,y,-85],[x,y,85],7,gold)
    rod([x,y,85*d],[640-x,332-y,85*d],6,gold)
   }
   rod([320,166,-140],[320,166,140],9,muted)
  })
  for(const d of [-1,1]){const x=320+122*d*cos(m.a),y=166-122*d*sin(m.a);arrow(x,y,x,y-14*d*m.j,green)}
  label('N',109,169,white,24);label('S',528,169,white,24)
 },{space:true,end:10,tilt:.13,rate:.7,buttons:{'Реверс':(s,set)=>set({i:-s.p.i}),'Через 2 с':(s,set,go)=>go(2)},note:'Поле слева направо. Пара сил показана для фронтального вида. k = 0,04 Н·м/А. Момент инерции 0,025 кг·м². Учтено вязкое торможение.'}),
 E(52,'Пучок в поле',{sign:C('Частицы','Электроны|Позитроны'),v:F('Скорость',2,1,4,.25,'Мм/с'),b:F('Магнитное поле',1,.5,3,.1,'мТл')},'Радиус, мм|Период, нс|Скорость, Мм/с',
 'r = [mv;|q|B] ≈ @A мм|T = [2πm;|q|B] ≈ @B нс'.replace('|q|','e').replace('|q|','e'),
 p=>[5.68563*p.v/p.b,35.7239/p.b,p.v],
 ({space,label},p,v,t)=>{
  const sign=p.sign?1:-1,r=111*sqrt(v[0]/45.5),T=v[1]
  space(({rod,sphere})=>{
   for(let i=0;i<9;i++)for(let j=0;j<4;j++)rod([80+60*i,76+62*j,-47],[80+60*i,76+62*j,47],1.7,'#406983')
   const point=a=>[320+r*sin(a),165-sign*r*cos(a),0]
   for(let i=0;i<72;i++)rod(point(i*tau/72),point((i+1)*tau/72),2.5,ice)
   const q=point(t*tau*1e9/T)
   rod([320,165,0],q,2,white);sphere(q,10,sign>0?red:gold)
  })
  label('Поле к наблюдателю',291,30,muted,18)
 },{space:true,tilt:.21,end:p=>35.7239e-9/p.b,rate:1e-8,status:s=>'Время · '+f(1e9*s.t,2)+' нс',note:'Начальная скорость вправо. Для наглядности масштаб меняется с радиусом, сравни показания в мм. Скорости малы по сравнению со скоростью света.'}),

 E(53,'Делитель напряжения',{r:F('Верхний резистор',100,10,500,10,'Ом'),b:F('Нижний резистор',100,10,500,10,'Ом'),load:C('Нагрузка','Нет|Подключена'),l:F('Сопротивление нагрузки',100,10,500,10,'Ом'),u:F('Источник',12,3,18,1,'В')},'Выход, В|Нижнее плечо, Ом|Ток, мА',
 p=>(p.load?'R = [@b · @l;@b + @l] ≈ @B Ом|':'')+'U = [@u · @B;@r + @B] ≈ @A В',
 p=>{const r=p.load?p.b*p.l/(p.b+p.l):p.b;return [p.u*r/(p.r+r),r,1000*p.u/(p.r+r)]},
 ({path,box,line,label,dot},p,v)=>{
  path([[121,128],[121,44],[307,44],[307,285],[121,285],[121,180]],ice,5)
  line(89,138,153,138,gold,6);line(102,169,140,169,white,6);line(121,128,121,138,ice,5);line(121,169,121,180,ice,5)
  label(p.u+' В',68,164,white)
  for(const [x,y,r] of [[307,102,p.r],[307,225,p.b],[482,225,p.l]]){
   if(x===482){if(!p.load)continue;path([[307,163],[482,163],[482,285],[307,285]],green,4)}
   box(x-16,y-32,32,64,5,gold);label(r+' Ом',x+74,y+7,white,19)
  }
  dot(307,163,8,green);label(f(v[0],2)+' В',475,142,green,25)
 },{buttons:{'Пополам':{r:100,b:100,load:0}},hide:(k,s)=>k==='l'&&!s.p.load}),
 E(54,'Заряд вспышки',{S:F('Площадь',100,20,200,10,'см²'),d:F('Зазор',1,.5,3,.1,'мм'),r:F('Сопротивление',10,5,50,5,'МОм')},'Ёмкость, пФ|Постоянная RC, мс|Напряжение, В|Доля заряда, %',
 'C = ε₀ [S;d] ≈ @A пФ|τ = RC ≈ @B мс|U = 6 (1 − exp(−t/τ)) ≈ @C В',
 (p,t)=>{const {C,T}=rc(p),u=1-exp(-t*1000/T);return [C,T,6*u,100*u]},
 ({line,box,graph,label,dot},p,v,t)=>{
  const y=151,h=12*sqrt(p.S)
  for(const i of [-1,1]){
   const x=136+i*18*p.d,c=i>0?ice:red
   box(x-6,y-h/2,12,h,3,c)
   for(let j=0;j<round(v[3]/10);j++)dot(x,y-h*.45+j*h*.1,4,white)
  }
  graph(x=>6*(1-exp(-5*x)),0,6,267,72,320,178)
  label('6 В',268,55);label('5τ',567,279)
  line(331,72,331,250,gold);label('τ',331,279,gold)
  dot(267+64*t*1000/v[1],250-178*v[2]/6,7,green)
  label('t = '+f(1000*t,3)+' мс',305,315,green)
 },{end:p=>.005*rc(p).T,change:s=>s.rate=.001*rc(s.p).T,init:s=>s.rate=.001*rc(s.p).T,buttons:{'Момент RC':(s,set,go)=>go(.001*rc(s.p).T),'Разрядить':(s,set,go)=>go(0)},note:'Плоский воздушный конденсатор без краевых эффектов, источник 6 В. Одна секунда показа соответствует одной постоянной времени.'}),
 E(55,'Настройка приёмника',{l:F('Индуктивность',100,50,200,5,'мкГн'),c:F('Ёмкость',250,100,500,10,'пФ'),r:F('Сопротивление',50,10,200,5,'Ом'),freq:F('Частота',1,.4,2.5,.01,'МГц')},'Резонанс, МГц|Сигнал, МГц|Ток, мА',
 'f₀ = [1;2π√(LC)] ≈ @A МГц|Iₘₐₓ = [1000;@r] мА',
 (p,t,s)=>{const {f0,I}=tuned(p),f=s.custom.tuned&&!t?f0:t>0?.4+2.1*t/6:p.freq;return [f0,f,1000*I(f)]},
 ({graph,line,label,dot},p,v)=>{
  const {I}=tuned(p)
  graph(u=>1000*I(.4+2.1*u),0,100,65,56,510,210,ice,1400)
  const X=f=>65+510*(f-.4)/2.1
  line(X(v[0]),51,X(v[0]),266,gold)
  dot(X(v[1]),266-2.1*v[2],8,green)
  label('100 мА',118,38);label('0,4',65,295);label('2,5 МГц',568,295)
 },{end:6,buttons:{'Развёртка':s=>{s.custom.tuned=false;s.t=0;s.finished=false;s.playing=true},'Резонанс':(s,set,go)=>{go(0);s.custom.tuned=true}},change:s=>s.custom.tuned=false,rewind:s=>s.custom.tuned=false,note:'Последовательная цепь RLC с амплитудой напряжения 1 В. Запусти развёртку или измени частоту вручную.'}),
 E(56,'Диодный мост',{link:C('Схема','Один диод|Мост',1),c:F('Сглаживающая ёмкость',0,0,100,5,'мкФ')},'Вход, В|Выход, В|Пульсации, В',
 'Uвых ≥ 0|ΔU = Uₘₐₓ − Uₘᵢₙ ≈ @C В|τ = RC = @c мс',
 bridge,({path,line,label,dot},p,v,t,s,m)=>{
  const nodes=[[71,164],[173,65],[275,164],[173,263]]
  for(let i=0;i<4;i++){
   const j=(i+1)%4,[x,y]=nodes[i],[a,b]=nodes[j],on=m.conduct&&(i%2===0?m.input>=0:m.input<0)
   if(!p.link&&i>0)continue
   line(x,y,a,b,on?gold:muted,5);dot((x+a)/2,(y+b)/2,14,on?gold:muted);label('D'+(i+1),(x+a)/2,(y+b)/2+5,dark,14)
  }
  label('+',173,44,gold,24);label('−',173,295,ice,24)
  for(const [y,key,col] of [[108,'input',ice],[261,'v',green]]){
   line(319,y,592,y,muted)
   path(range(601,j=>[319+j*273/600,y-8*m.rows[2*j][key]]),col)
  }
  label('Вход',418,38,ice);label('Нагрузка',429,193,green)
  line(319+273*t/.06,51,319+273*t/.06,276,gold)
 },{end:.06,rate:.01,buttons:{'Фильтр':{c:50,link:1},'Без фильтра':{c:0}},note:'Идеальные диоды, синусоида 50 Гц, сопротивление 1 кОм. В мосте подсвечена проводящая пара. Пульсации измерены за последний период.'})
]
