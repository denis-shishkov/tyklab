import {exhibit as E,field as F,choice as C,sin,cos,tan,asin,acos,atan,atan2,PI,sqrt,abs,hypot,min,max,round,floor,exp,log,pow,tau,D,G,clamp,range,gold,ice,green,red,white,muted,dark,violet,blue,fmt as f} from './exhibit.js'

const sinc=a=>abs(a)<1e-8?1:sin(a)/a
const drive=(f,n,z)=>1/hypot(1-(f/n)**2,2*z*f/n)
function strand(p){
 const c=sqrt(p.T/.01),n=round(clamp(2*p.L*p.freq/c,1,16)),w=n*c/(2*p.L)
 return [w,n,c,drive(p.freq,w,.045),2*p.L/n]
}
const roots=[2.4048255577,3.8317059702,5.1356223018,5.5200781103]
function bessel(m,x){
 let t=m===0?1:m===1?x/2:x*x/8,r=t
 for(let k=1;k<=18;k++){t*=-x*x/(4*k*(k+m));r+=t}
 return r
}
function drum(p,r,a){
 const m=p.n===3?0:p.n
 if(r>=1||abs(cos(m*a))<1e-12||p.n===3&&abs(r-roots[0]/roots[3])<1e-9)return 0
 return bessel(m,r*roots[p.n])*cos(m*a)/[1,.581865,.486499,1][p.n]
}
const emit=F('Частота',440,200,880,5,'Гц')
const echoEnd=p=>2*p.h/p.c
const machCross=p=>p.u>340?(p.x+p.y*sqrt((p.u/340)**2-1))/p.u:-1
const beat=(p,x)=>cos(tau*p.a*x)+cos(tau*p.b*x)
export const sounds=[
 E(102,'Линейка волн',{freq:F('Частота',3,1,8,.25,'Гц'),v:F('Скорость',1.5,1,3,.1,'м/с')},
 'Длина, м|Период, с|Скорость, м/с',
 'λ = [v;f] = [@v;@freq] ≈ @A м|T = [1;@freq] ≈ @B с',
 p=>[p.v/p.freq,1/p.freq,p.v],
 ({path,label,line,dot},p,v,t,s)=>{
  for(let i=0;i<2;i++){
   if(i&&!s.ref){label('Нажми «Сравнить» для второй волны',320,222,ice,21,510);continue}
   const a=i&&s.ref?s.ref:v,c=i?ice:gold,y=77+i*132,q=t%a[1]/a[1],w=184*a[0]
   line(44,y,596,y,muted,1)
   path(range(601,j=>[44+j*552/600,y-36*cos(tau*(3*j/600/a[0]-q))]),c,3)
   label((i&&s.ref?'Образец':'Сейчас')+' · '+f(a[0])+' м',163,y+62,c,19)
   for(let j=0;j<=3/a[0]-q;j++)dot(44+w*(q+j),y-36,4,white)
  }
  for(let i=0;i<=30;i++){const x=44+i*18.4;line(x,284,x,i%5?292:299,white);if(i%5===0)label(f(i/10)+' м',x,320,muted,16)}
 },{end:6,rate:.23,buttons:{'Чаще':(s,set)=>{s.ref=[s.p.v/s.p.freq,1/s.p.freq,s.p.v];set({freq:min(8,2*s.p.freq)})}},note:'Чаще — удвоить частоту до 8 Гц. Нажми «Сравнить» для наложения исходных параметров на общую линейку. Обе волны идут по часам опыта.'}),
 E(104,'За щелью',{a:F('Ширина щели',5,1,15,.25,'см'),l:F('Длина волны',4,2,8,.25,'см'),angle:F('Датчик',25,-80,80,1,'°')},
 'Щель / λ|Амплитуда, %|Интенсивность, %',
 'β = π · [@a;@l] · sin @angle°|A = A₀ · abs([sin β;β])|I / I₀ = (A / A₀)²',
 p=>{const a=abs(sinc(PI*p.a/p.l*sin(p.angle*D)));return [p.a/p.l,100*a,100*a*a]},
 ({line,path,ring,dot,label,graph},p,v,t)=>{
  const w=p.l*9,q=t%1,h=p.a*4.5
  for(let x=151-(1-q)*w;x>10;x-=w)line(x,39,x,286,ice,2)
  line(155,24,155,165-h,white,9);line(155,165+h,155,298,white,9)
  for(let j=0;j<90;j++){
   const a=-PI/2+j*PI/90,c=abs(sinc(PI*v[0]*sin(a)))
   for(let r=(q+.1)*w;r<143;r+=w)ring(155,165,r,'rgba(103,227,255,'+(.03+.97*c)+')',3,a,a+.036)
  }
  const theta=p.angle*D
  line(155,165,155+146*cos(theta),165-146*sin(theta),gold,2)
  dot(155+146*cos(theta),165-146*sin(theta),6,gold)
  label('Амплитуда',461,57);graph(x=>abs(sinc(PI*v[0]*sin((x-.5)*PI))),0,1,343,81,257,159,ice,280)
  dot(343+(p.angle+90)/180*257,240-1.59*v[1],7,gold)
  label('−90°',348,269,muted,17);label('0°',471,269);label('90°',594,269,muted,17)
  label('Датчик  '+p.angle+'°',470,308,gold)
 },{end:6,live:true,touch:(s,x,y,set)=>set({angle:x<329?atan2(165-y,max(1,x-155))/D:(x-343)/257*180-90}),buttons:{'Одна λ':(s,set)=>set({a:s.p.l})},note:'Угловой профиль в дальней зоне одной щели. При β = 0 берётся предел 1. Дуги схематически показывают амплитуду по направлениям.'}),
 E(105,'Струна и узлы',{T:F('Натяжение',64,16,144,1,'Н'),L:F('Длина',1,.5,1.5,.1,'м'),freq:F('Частота привода',120,10,245,.01,'Гц'),show:C('Составляющие','Скрыть|Обе волны',1)},
 'Резонанс, Гц|Петли|Скорость, м/с|Усиление, раз|Длина волны, м',
 'c = √([@T;0,01]) ≈ @C м/с|fₙ = [n c;2L] = [@B · @C;2 · @L]|λₙ = [2 · @L;@B] ≈ @E м',
 strand,
 ({line,dot,path,label},p,v,t)=>{
  const n=v[1],w=t*tau*p.freq,A=min(100,9*v[3])
  line(39,155,601,155,muted)
  for(let j=0;j<=n;j++){const x=39+j*562/n;line(x,48,x,265,'#446078',1);dot(x,155,5,white)}
  if(p.show)for(let k of [-1,1])path(range(401,j=>[39+562*j/400,155+.5*A*sin(n*PI*j/400+k*w)]),k<0?ice:red,2)
  path(range(401,j=>[39+562*j/400,155+A*sin(n*PI*j/400)*cos(w)]),gold,5)
  label('Частота привода  '+p.freq+' Гц',320,32,white,20,390)
  label('Узлы  ·  '+(n+1),150,307,white);label('Усиление × '+f(v[3],2),465,307,gold)
 },{end:.16,rate:.009,buttons:{'В резонанс':(s,set)=>set({freq:strand(s.p)[0]}),'Основной тон':(s,set)=>set({freq:sqrt(s.p.T/.01)/(2*s.p.L)})},note:'Плотность струны 0,01 кг/м. Показан вклад ближайшей моды с относительным затуханием 0,045. На резонансе две бегущие волны складываются в стоячую. Стрелка времени замедлена.'}),
 E(106,'Голос барабана',{n:C('Мода мембраны','01|11|21|02',2),r:F('От центра',55,0,100,.000001,'%'),a:F('Азимут',5,0,360,1,'°'),c:F('Скорость волны',80,40,120,1,'м/с')},
 'Частота, Гц|Отклик, %|Диаметры|Внутренние кольца',
 'f = [α · @c;2π · 0,25] ≈ @A Гц|u ∝ Jₘ(α r/R) cos(mφ)',
 p=>[roots[p.n]*p.c/(tau*.25),100*abs(drum(p,p.r/100,p.a*D)),p.n===3?0:p.n,p.n===3?1:0],
 ({space,label,path,dot,line,ring},p,v,t)=>{
  const amp=50*drum(p,p.r/100,p.a*D)*cos(t*tau*v[0])
  let map
  space(({project})=>{map=project})
  const point=(r,a,up=true)=>map([305+222*r*cos(a),164-(up?amp*drum(p,r,a):0),222*r*sin(a)])
  for(let j=0;j<=13;j++){
   const r=j/13
   path(range(81,i=>point(r,i*tau/80)),j===13?white:ice,j===13?4:1.6)
  }
  for(let j=0;j<40;j++)path(range(18,i=>point(i/17,tau*j/40)),'#72bdfc',1.3)
  for(let j=0;j<v[2];j++){const a=PI*(j+.5)/v[2];line(...point(1,a,false),...point(1,a+PI,false),green,4)}
  if(v[3])path(range(71,j=>point(roots[0]/roots[3],tau*j/70,false)),green,4)
  dot(...point(p.r/100,p.a*D),10,gold);label('Удар',74,52,gold);label('Узлы',559,300,green)
 },{space:true,tilt:.6,end:.05,rate:.003,live:true,
 touch:(s,x,y,set,go,q)=>{
  if(abs(sin(s.tilt))<.08)return false
  const dx=x-320,dy=(y-165+cos(s.tilt))/sin(s.tilt)
  const u=dx*cos(s.az)+dy*sin(s.az)+15,z=dy*cos(s.az)-dx*sin(s.az)
  if(q.hit==null)q.hit=hypot(u,z)<=230
  if(!q.hit)return false
  set({r:round(100*hypot(u,z)/222),a:(atan2(z,u)/D+360)%360})
 },buttons:{'В центр':{r:0},'В узел':(s,set)=>set(s.p.n===3?{r:100*roots[0]/roots[3]}:s.p.n?{a:90/s.p.n}:{r:100}),'Всплеск':{r:57,a:0}},note:'Коснись сетки для удара или веди рядом для поворота. Круглая мембрана радиусом 25 см с закреплённым краем. Выбрана одна собственная форма. α — нуль функции Бесселя Jₘ. Отклик пропорционален значению формы в точке удара.'}),
 E(107,'Раскачать качели',{freq:F('Толчки',.76,.2,2,.01,'Гц'),n:F('Собственная частота',1,.5,1.3,.05,'Гц'),z:F('Доля затухания',.12,.04,.65,.01)},
 'Усиление, раз|Пик, Гц|Размах ±, см',
 'r = [@freq;@n]|K = [1;√((1 − r²)² + (2 · @z · r)²)]|fпик = @n √(1 − 2 · @z²)',
 p=>{const a=drive(p.freq,p.n,p.z);return [a,p.n*sqrt(1-2*p.z*p.z),a*2]},
 ({line,box,ball,graph,label,dot},p,v,t)=>{
  const a=v[0]*.059*cos(t*tau*p.freq-atan2(2*p.z*p.freq/p.n,1-(p.freq/p.n)**2)),x=161+174*sin(a),y=61+174*cos(a)
  line(68,59,253,59,muted,8)
  for(let i of [-1,1])line(161+26*i,61,x+26*i,y,ice,3)
  box(x-36,y-6,72,13,5,gold);ball(x,y-20,14,red)
  graph(a=>drive(2*a,p.n,p.z),0,13,324,74,268,187,green,256)
  dot(324+134*v[1],261-187*drive(v[1],p.n,p.z)/13,7,white)
  dot(324+134*p.freq,261-v[0]*187/13,6,gold)
  label('Пик',454,43,white);label('0',327,290);label('2 Гц',578,290)
  label(f(p.freq)+' Гц',153,300,gold)
 },{end:10,live:true,buttons:{'На пик':(s,set)=>set({freq:max(.2,s.p.n*sqrt(1-2*s.p.z**2))}),'Погасить':{z:.6}},touch:(s,x,y,set)=>set({freq:(x-324)/134}),note:'Линейная модель малых колебаний. На графике показано установившееся усиление. Статическое смещение 2 см. Амплитуда движения на рисунке увеличена.'}),

 E(108,'Звонок в вакууме',{p:F('Давление',40,0,100,1,'кПа'),amp:F('Ход мембраны',80,0,100,1,'%'),hard:C('Опора','Изолировать|Соединить')},
 'Через газ, %|Опора, %|Датчик, %',
 'Aгаз = A · [p;100 кПа] = @A %|Aоп = 0,25 · @amp · @hard|Aдат = @A + @B ≈ @C %',
 p=>[p.amp*p.p/100,p.amp*.25*p.hard,p.amp*(p.p/100+.25*p.hard)],
 ({line,label,box,ring,path,dot,graph},p,v,t)=>{
  ring(171,170,130,ice,4,PI,tau);for(const x of [41,301])line(x,170,x,266,ice,4)
  box(28,263,280,15,4,muted)
  for(let i=0;i<100;i++)if(i<p.p)dot(172+108*sin(i*31),171+60*cos(i*11),2,blue)
  const x=121+.2*p.amp*sin(tau*t*4)
  path([[75,201],[97,139],[x,139],[x+20,201],[75,201]],gold,3,[],gold)
  box(222,144,31,60,14,green);line(237,204,237,254,green,5)
  if(p.hard)line(106,202,106,267,white,8)
  graph(a=>sin(4*tau*(a-t))*v[2],-125,125,345,95,253,152,green)
  label('Датчик',473,68,green);label(p.p?'Воздух':'Вакуум',169,312,ice);label(p.hard?'Жёсткая связь':'Зазор',476,305)
 },{end:6,live:true,rate:.38,buttons:{'Откачать':{p:0},'Впустить':{p:100}},note:'Условные амплитуды. Для постоянной температуры принят отклик газа, пропорциональный давлению. Отдельный путь через опору даёт четверть сигнала в той же фазе.'}),
 E(109,'Эхолот',{h:F('Глубина',60,10,120,1,'м'),c:F('Скорость звука',1500,1400,1600,5,'м/с')},
 'Задержка, мс|Путь, м|Глубина, м',
 'Δt = [2 · @h;@c] с ≈ @A мс|h = [@c · @A;2000] ≈ @C м',
 (p,t)=>[echoEnd(p)*1000,p.c*t,p.c*t/2],
 ({line,path,box,label,arrow,dot},p,v,t,s)=>{
  const y=77+1.83*p.h,q=t/echoEnd(p),x=q<.5?226:284
  box(20,65,601,252,11,'#1c527d')
  path([[169,47],[338,47],[316,72],[190,72]],white,2,[],gold);box(222,19,64,28,5,white)
  arrow(226,75,226,y,ice,3);arrow(284,y,284,75,gold,3)
  line(48,y,588,y,muted,6)
  dot(x,77+2*min(q,1-q)*(y-77),10,q<.5?ice:gold)
  label(s.finished?'Эхо принято':q<.5?'Туда':'Обратно',459,133,white,21)
  label(f(t*1000,1)+' мс',459,178,gold,28);label('Глубина  '+p.h+' м',470,39)
 },{end:echoEnd,rate:.014,buttons:{'Отражение':(s,set,go)=>go(echoEnd(s.p)/2),'Принять':(s,set,go)=>go(echoEnd(s.p))},touch:(s,x,y,set)=>set({h:(y-77)/1.83}),value:(i,s,m)=>i===2&&!s.finished?'ждём эхо':null,status:s=>'Прошло '+f(s.t*1e3,2)+' мс',note:'Передвинь дно пальцем. Задержка даётся для полного пути. До прихода эха в журнале записывается текущая половина пройденного пути.'}),
 E(110,'Сирена на ходу',{u:F('Скорость',55,5,160,1,'м/с'),f:emit},
 'До, Гц|После, Гц|Сейчас, Гц|Интервал до, мс|После, мс',
 'f₊ = @f · [340;340 − @u] ≈ @A Гц|f₋ = @f · [340;340 + @u] ≈ @B Гц|Δt = [1000;f′] мс',
 (p,t)=>{const a=p.f*340/(340-p.u),b=p.f*340/(340+p.u);return [a,b,t<1?a:b,1e3/a,1e3/b]},
 ({ring,label,box,line,dot,arrow},p,v,t)=>{
  const scale=1.6,x=320+(t-1)*scale*p.u
  for(let j=0;j<20;j++){const h=(j+(t*10)%1)/10;ring(x-p.u*scale*h,162,h*340*scale,ice,1.8)}
  line(320,121,320,219,white,3);box(308,134,24,49,12,green)
  box(x-29,142,58,32,8,gold);dot(x-15,176,7,dark);dot(x+15,176,7,dark);arrow(x-16,157,x+18,157,dark,3)
  box(51,247,538,62,12,dark)
  label('До  '+f(v[3],3)+' мс',175,286,t<1?gold:white)
  label('После  '+f(v[4],3)+' мс',463,286,t>=1?gold:white)
 },{end:2,rate:.25,buttons:{'До':(s,set,go)=>go(.55),'После':(s,set,go)=>go(1.45),'Слушать до и после':s=>signal(s,[[340*s.p.f/(340-s.p.u),1,0,1],[340*s.p.f/(340+s.p.u),1,1.1,1]])},note:'Проезд по линии через микрофон. Скорость звука 340 м/с. Для обзора отмечен фронт каждые 0,1 с. Переход тона в точке проезда идеализирован.'}),
 E(111,'Конус Маха',{u:F('Скорость',680,170,1020,5,'м/с'),x:F('Датчик впереди',380,120,560,5,'м'),y:F('В стороне',110,20,180,5,'м')},
 'Число M|Полуугол, °|Приход, с','M = [@u;340] ≈ @A|При M > 1   μ = arcsin [1;M]|t = [x + y √(M² − 1);u]',
 p=>[p.u/340,p.u>340?asin(340/p.u)/D:0,machCross(p)],
 ({line,ring,arrow,dot,label,path},p,v,t)=>{
  const x=179+t*p.u*.47,Y=112,X=179+p.x*.47,y=Y+p.y*.47
  for(let j=0;j<23;j++){const dt=(j+(t*7%1))/7;ring(x-p.u*.47*dt,Y,dt*340*.47,'#589bbf',1.5)}
  if(v[0]>1)for(let k of [-1,1])line(x,Y,x-1000,Y+k*1000*tan(v[1]*D),gold,3)
  arrow(x-37,Y,x,Y,white,7);dot(X,y,10,v[2]>0&&t>=v[2]?gold:green)
  label(v[2]<0?'Нет конуса':t>=v[2]?'Фронт прошёл датчик':'Перемести датчик',314,304,white)
 },{end:p=>max(.8,machCross(p)+.25),rate:.19,buttons:{'Поймать фронт':(s,set,go)=>{if(machCross(s.p)<0)s.note='Разгонись быстрее звука';else go(machCross(s.p))}},value:(i,s,m)=>i&&m.out[2]<0?'—':null,touch:(s,x,y,set)=>set({x:(x-179)/.47,y:(y-112)/.47}),note:'Равномерное движение издалека, t = 0 при x = 0. Датчик ниже траектории. Дозвуковой случай без конуса в таблице обозначен временем −1.'}),
 E(112,'Биения',{a:F('Первый тон',440,420,460,1,'Гц'),b:F('Второй тон',443,420,460,1,'Гц')},
 'Биения, Гц|Максимумы|Период, мс',
 'fб = abs(@a − @b) = @A Гц|A(t) = 2 abs(cos(π · @A · t))',
 p=>{const b=abs(p.a-p.b);return [b,b,b?1e3/b:0]},
 ({graph,line,label,dot,path},p,v,t)=>{
  const A=a=>abs(cos(PI*v[0]*a))
  graph(q=>beat(p,t+q*.015),-2,2,44,52,548,85,ice,350)
  graph(A,0,1,44,191,548,92,gold,660)
  for(let j=0;j<v[0];j++)dot(44+j*548/v[0],191,4,white)
  line(44+t*548,191,44+t*548,283,green,3)
  label('Суммарный сигнал · 15 мс',315,33,ice);label('Огибающая · 1 с',315,174,gold);label('0',43,311);label('1 с',589,311)
 },{end:1,rate:.2,buttons:{'Послушать':s=>signal(s,[[s.p.a,.5],[s.p.b,.5]]),'В унисон':(s,set)=>set({b:s.p.a}),'3 Гц':{a:440,b:443}},value:(i,s,m)=>i===2&&!m.out[0]?'—':null,note:'Максимумы считаются от 0 включительно до 1 с исключительно. При совпадении тонов огибающая постоянна, биений нет, в журнале период отмечен нулём.'}),
 E(113,'Собрать тембр',{f:emit,a:F('Вторая гармоника',50,0,100,5,'%'),b:F('Третья гармоника',30,0,100,5,'%'),show:C('Показать','Сумму|Составляющие',1)},
 'Период, мс|Вторая, Гц|Третья, Гц',
 'T = [1000;@f] ≈ @A мс|s(t) = sin ωt + [@a;100] sin 2ωt + [@b;100] sin 3ωt',
 p=>[1000/p.f,p.f*2,p.f*3],
 ({path,label,line,box},p)=>{
  const A=[1,p.a/100,p.b/100],c=[gold,ice,green]
  line(28,169,410,169,muted)
  const wave=(j,x)=>A[j]*sin(tau*2*x*(j+1))
  for(let j=0;j<3;j++){
   if(p.show)path(range(401,i=>[28+382*i/400,169-48*wave(j,i/400)]),c[j],2)
   box(441+j*58,247-146*A[j],32,146*A[j],4,c[j]);label((j+1)+'f',457+j*58,274,c[j],18)
  }
  path(range(401,i=>[28+382*i/400,169-48*A.reduce((a,b,j)=>a+wave(j,i/400),0)]),white,4)
  label('Два периода',198,37);label('Спектр',515,59)
 },{buttons:{'Послушать':s=>signal(s,[[s.p.f,1],[s.p.f*2,s.p.a/100],[s.p.f*3,s.p.b/100]]),'Чистый тон':{a:0,b:0},'Нечётные':{a:0,b:35}},note:'Белая кривая — сумма. Уровень прослушивания ограничен, звуковая проба длится три секунды.'}),
 E(114,'От антенны до антенны',{f:F('Частота',2,1,5,.1,'МГц'),r:F('Дальность',390,60,600,5,'м'),b:F('Другая точка',170,60,600,5,'м')},
 'Задержка, мкс|Фаза, °|Другая, °|Другая задержка, мкс',
 'λ = [299,792458;@f] м|Δt = [@r;299,792458] ≈ @A мкс|φ = 360° · f Δt  (по модулю 360°)',
 p=>[p.r/299.792458,360*((p.r*p.f/299.792458)%1),360*((p.b*p.f/299.792458)%1),p.b/299.792458],
 ({path,line,dot,label},p,v,t)=>{
  for(let i=0;i<2;i++){
   const h=i?234:94,x=i?p.b:p.r,c=i?ice:gold
   const P=r=>[43+.902*r,h-38*sin(tau*p.f*max(0,t*1e6-r/299.792458))]
   line(43,h,585,h,muted);path(range(601,j=>P(j)),c,3)
   for(let r of [0,x]){
    const [u,y]=P(r);line(u,h-48,u,h+48,white,3);dot(u,y,8,c)
   }
   label(x+' м · '+f(i?v[3]:v[0],3)+' мкс',302,h+73,c,18)
  }
 },{end:4e-6,rate:5e-7,buttons:{'Первый приём':(s,set,go)=>go(s.p.r/299792458)},touch:(s,x,y,set)=>set({[y<165?'r':'b']:(x-43)/.902}),status:s=>f(s.t*1e6,3)+' мкс',note:'Колебания поля в вакууме без убывания амплитуды. Показано отставание фазы после прихода сигнала. Заряды остаются у антенн.'})
]
let context,stopSignal
function signal(s,parts){
 try{
  stopSignal?.()
  const enabled=()=>{try{const p=JSON.parse(localStorage.getItem('tyklab-sound-v1')||'{}');return p.muted?0:(p.lab??45)/100}catch{return .45}}
  if(!enabled()){s.note='Включи звук опытов в настройках';return}
  context??=new (window.AudioContext||window.webkitAudioContext)()
  const ctx=context,bus=ctx.createGain(),t=ctx.currentTime,route=location.hash
  ctx.resume().catch(()=>{s.note='Звук недоступен'})
  bus.connect(ctx.destination);bus.gain.value=enabled()*.09
  const gain=max(1,parts.reduce((a,x)=>a+x[1],0))
  const sources=parts.map(([f,a,start=0,len=3])=>{
   const o=ctx.createOscillator(),v=ctx.createGain(),u=t+start
   o.frequency.value=f;o.connect(v);v.connect(bus)
   v.gain.setValueAtTime(0,u);v.gain.linearRampToValueAtTime(a/gain,u+.03);v.gain.setValueAtTime(a/gain,u+len-.04);v.gain.linearRampToValueAtTime(0,u+len)
   o.start(u);o.stop(u+len);return o
  })
  const timer=setInterval(()=>{bus.gain.value=.09*enabled();if(document.hidden||location.hash!==route||!enabled()||ctx.currentTime>t+3.1||window.frameElement?.closest('[hidden]'))stop()},80)
  function stop(){clearInterval(timer);sources.forEach(o=>{try{o.stop()}catch{}});bus.disconnect();if(stopSignal===stop)stopSignal=null}
  stopSignal=stop;setTimeout(stop,3500)
 }catch{s.note='Нет доступа к аудиовыходу'}
}
