import {exhibit as E,field as F,choice as C,sin,cos,tan,asin,acos,atan,atan2,PI,sqrt,abs,hypot,min,max,round,floor,exp,log,pow,tau,D,G,clamp,range,gold,ice,green,red,white,muted,dark,violet,blue,fmt as f} from './exhibit.js'

const day=86400,year=365.25*day
function stars({dot}){
 for(let j=1;j<=65;j++)dot(320+311*sin(j*91),167+151*cos(j*71),j%3===0?1.6:.8,'#bddfff99')
}
function phase({dot,line,ring},x,y,r,a){
 dot(x,y,r,'#203349')
 for(let j=-r;j<=r;j++){
  const w=sqrt(r*r-j*j),k=sin(a)>=0?1:-1
  if(cos(a)<.999999)line(x+k*w*cos(a),y+j,x+k*w,y+j,'#fff1c8',1.25)
 }
 ring(x,y,r,muted,1)
}
const angle=(x,y)=>(atan2(168-y,x-204)/D+360)%360
const lat=F('Широта',55,0,85,1,'°')
function daylight(phi,b){return 24/PI*acos(clamp(-tan(phi*D)*tan(b*D),-1,1))}
function kepler(M,e){
 let u=M
 for(let j=0;j<10;j++)u-=(u-e*sin(u)-M)/(1-e*cos(u))
 return [cos(u)-e,sqrt(1-e*e)*sin(u)]
}
function orbit(p,t){
 const arc=a=>range(81,j=>kepler(tau*(a+p.dt*j/80)/365.25,p.e))
 const A=arc(t/day),B=arc(t/day+365.25/2)
 const len=L=>L.slice(1).reduce((s,[x,y],i)=>s+hypot(x-L[i][0],y-L[i][1]),0)
 const r=hypot(...A[0]),S=PI*sqrt(1-p.e**2)*p.dt/365.25
 return {A,B,out:[29.785*sqrt(2/r-1),len(A),len(B),S,S,r]}
}
const starMass=F('Масса звезды',1,.25,3,.25,'M☉')
const omega=r=>sqrt(37931200/r**3)
export const sky=[
 E(77,'Лунный календарь',{a:F('Угол от новолуния',90,0,360,1,'°')},'Видно света, %|Возраст Луны, сут|Угол, °','k = [1 − cos @a°;2] · 100 % ≈ @A %|t = 29,53 · [@a;360] ≈ @B сут',p=>[50*(1-cos(p.a*D)),29.53*p.a/360,p.a],
 (k,p,v,t,s)=>{
  stars(k)
  const {space,arrow,label,ring,path}=k,a=p.a*D,x=204+112*cos(a),y=168-112*sin(a)
  path([[0,161],[204,143],[204,193],[0,175]],'#406184',1,[],'#050b1b')
  ring(204,168,112,'#527192');for(let i=-1;i<=1;i++)arrow(403,168+i*55,350,168+i*55,gold,2)
  space(({sphere,rod})=>{sphere([204,168],26,blue);sphere([x,y],15,white);rod([204,168,0],[x,y,0],1,ice)})
  phase(k,x,y,15,PI/2);ring(204,168,26,ice,1.3);label('Земля',204,213,white,16)
  label('Тень',67,145,muted,17);label('Свет',377,85,gold,18)
  phase(k,515,166,83,a)
  label('Вид с Земли',514,49,ice,21)
  label(['Новолуние','Серп растёт','Первая четверть','Растёт','Полнолуние','Убывает','Последняя четверть','Серп убывает'][round(p.a/45)%8],514,291,white,20,211)
  label('Веди Луну по орбите',206,319,gold,19)
 },{space:true,touch:(s,x,y,set)=>set({a:angle(x,y)}),buttons:{'Новолуние':{a:0},'¼':{a:90},'Полная':{a:180},'¾':{a:270}},note:'Вид с севера. Угол и фаза для круговой орбиты, тень показана условно. Наклон и затмения исследуй на соседнем стенде.'}),
 E(78,'В узле орбиты',{a:F('Новолуние от узла',13,-90,90,1,'°'),i:F('Наклон орбиты',5.15,0,8,.05,'°'),r:F('До Луны',370,356,406,1,'тыс. км')},
 'Смещение, км|Полутень, км|Конус, км','h = 1000 · @r · sin @i° · sin @a°|R₊ = 1737 + [697737 · 1000 · @r;149600000 − 1000 · @r]|R₋ = 1737 − [694263 · 1000 · @r;149600000 − 1000 · @r]',
 p=>{const r=1000*p.r;return [r*sin(p.i*D)*sin(p.a*D),1737+697737*r/(149600000-r),1737-694263*r/(149600000-r)]},
 (k,p,v)=>{
  stars(k)
  const {space,label,path,line}=k,l=min(.014,122/(abs(v[0])+v[1])),y=164-v[0]*l,rm=1737*l
  line(65,164,607,164,'#45627d',1)
  path([[204,y-rm],[518,y-v[1]*l],[518,y+v[1]*l],[204,y+rm]],gold,2,[],'#ffb55533')
  for(const z of [-1,1]){
   line(44,y-z*109,204,y+z*rm,gold,1.5)
   line(44,y+z*109,204,y+z*rm,gold,1.5)
   line(204,y+z*rm,518,y+z*v[2]*l,red,2)
  }
  space(({sphere})=>{sphere([0,y,0],115,gold);sphere([204,y,0],rm,white);sphere([518,164,-95],6371*l,blue)})
  line(518,y-v[1]*l,518,y+v[1]*l,gold,5)
  label(abs(v[0])>6371+v[1]?'Тень мимо Земли':abs(v[0])>6371+abs(v[2])?'Только частное':v[2]>0?'Возможна полная фаза':'Возможна кольцевая фаза',337,31,ice,22,370)
  label('Полутень',329,304,gold);label('Ось тени',531,304,red)
 },{space:true,touch:(s,x,y,set)=>set({a:(165-y)*.25}),buttons:{'Узел':{a:0},'Мимо':{a:42},'Дальняя Луна':{r:405,a:0}},note:'Геометрическая оценка в плоскости центра Земли. Отрицательный радиус конуса соответствует антитени. Продольный масштаб сжат, поперечный меняется для обзора.'}),
 E(79,'Два полушария',{a:F('Дни от 21 марта',92,0,365,1,'сут'),i:F('Наклон оси',23.5,0,45,.5,'°'),lat},
 'Север, ч|Юг, ч|Склонение, °|Высота С, °|Высота Ю, °','δ = arcsin(sin @i° · sin(360° · [@a;365,25]))|t = [24 ч;π] arccos(−tg φ · tg δ)|h = 90° − abs(φ − δ)',
 p=>{const b=asin(sin(p.i*D)*sin(tau*p.a/365.25))/D;return [daylight(p.lat,b),daylight(-p.lat,b),b,90-abs(p.lat-b),90-abs(p.lat+b)]},
 (k,p,v)=>{
  const {space,line,arrow,label,bar}=k,b=v[2]*D
  for(let i=0;i<5;i++)arrow(82,85+40*i,23,85+40*i,gold,3)
  space(({sphere,rod})=>{
   const P=(u,r,z)=>[210+u*sin(b)+r*cos(b),165-u*cos(b)+r*sin(b),z]
   sphere(P(0,0,0),101,blue);rod(P(-134,0,0),P(134,0,0),2,white)
   for(let h of [1,-1]){
    let point=a=>P(h*102*sin(p.lat*D),102*cos(p.lat*D)*cos(a),102*cos(p.lat*D)*sin(a))
    for(let i=0;i<40;i++)rod(point(i*tau/40),point((i+1)*tau/40),2,h>0?ice:gold)
   }
  })
  for(let i=0;i<2;i++){
   const y=65+i*135,c=i?gold:ice
   label((i?'Юг':'Север')+' · '+p.lat+'°',484,y,c,23);bar(373,y+19,217,v[i]/24,c,19)
   label('Полдень  '+f(v[3+i],1)+'°',483,y+68)
  }
  label('Свет справа',206,318,gold,17)
 },{space:true,buttons:{'Июнь':{a:91},'Декабрь':{a:274},'Без наклона':{i:0}},note:'Ось показана в разрезе по направлению на Солнце. Длительность дня без рефракции и сумерек. За полярным кругом возможны 0 или 24 часа.'}),
 E(81,'Яблоко и Земля',{m:F('Яблоко',.2,.1,1,.05,'кг'),M:F('Планета',1,.1,3,.1,'M⊕'),r:F('Между центрами',1,1,6,.1,'R⊕')},
 'Каждая сила, Н|Яблоко, м/с²|Планета, м/с²','F = G · [m M;r²] ≈ @A Н|a₁ = [@A;@m] ≈ @B м/с²|a₂ = [@A;@M · 5,972 · 10²⁴] ≈ @C м/с²',
 p=>{const a=3.986e14*p.M/(6371e3*p.r)**2;return [a*p.m,a,a*p.m/(5.972e24*p.M)]},
 ({arrow,label,line,ball,dot,bar},p,v)=>{
  const x=302+(p.r-1)*51,r=80*v[0]/(2+v[0])
  ball(119,134,74,blue);ball(x,134,22,red);line(x,113,x+5,98,green,5);dot(x+11,102,6,green)
  arrow(119,134,119+r,134,gold,5);arrow(x,134,x-r,134,gold,5)
  label('F = '+f(v[0])+' Н  в обе стороны',320,34,gold,22,440)
  label('Ускорения  ·  разные шкалы',320,237)
  bar(44,258,245,v[2]/2e-24,ice);bar(351,258,245,v[1]/30,red)
  label('0 … 2·10⁻²⁴ м/с²',166,303,ice);label('0 … 30 м/с²',472,303,red)
 },{buttons:{'У поверхности':{r:1},'Вдвое дальше':(s,set)=>set({r:2*s.p.r})},touch:(s,x,y,set)=>set({r:1+(x-302)/51}),note:'Радиус планеты принят равным земному при любой массе. Две стрелки силы в единой сжатой шкале. Справа показан модуль ускорения яблока.'}),

 E(82,'Гонка кометы',{e:F('Эксцентриситет',.63,0,.9,.01),dt:F('Интервал',25,5,50,1,'сут')},
 'Скорость, км/с|Дуга 1, а.е.|Дуга 2, а.е.|Площадь 1, а.е.²|Площадь 2, а.е.²|Радиус, а.е.',
 'E − e sin E = [2π t;T]|S₁ = S₂ = πa² √(1 − @e²) · [@dt;365,25]|v = 29,785 √(2 / @F − 1) км/с',orbit,
 (k,p,v,t,s,m)=>{
  stars(k)
  const {path,label,ball,dot}=k,scale=146+97*p.e,pt=([x,y])=>[320+scale*(x+p.e),165-scale*y],o=pt([0,0])
  path(range(151,i=>pt(kepler(i*tau/150,p.e))),muted,2)
  for(const [a,c] of [[m.A,gold],[m.B,ice]]){
   path([o,...a.map(pt),o],c,1,[],c+'42');path(a.map(pt),c,5);ball(...pt(a[0]),8,c)
  }
  ball(...o,13,gold);label('S₁ = S₂',74,42,green);label(f(v[3],4)+' а.е.²',74,71,green,18,140)
  label('День '+f(t/day,1),538,310,muted,18)
 },{end:year,rate:24*day,status:s=>'День '+f(s.t/day,2)+' · отмечены следующие '+s.p.dt+' сут',buttons:{'У звезды':(s,set,go)=>go(0),'Вдали':(s,set,go)=>go(.5*year)},note:'Звезда в фокусе, большая полуось 1 а.е. Дуги вычислены по 80 хордам, площади — по закону Кеплера. Второе окно сдвинуто на половину года.'}),
 E(83,'Планетные годы',{a:F('Орбита 1',1,.5,2,.25,'а.е.'),b:F('Орбита 2',4,.5,8,.25,'а.е.'),m:starMass},
 'Год 1, лет|Год 2, лет|Отношение, раз|T₁²/a₁³|T₂²/a₂³',
 'T₁ = √([@a³;@m]) ≈ @A года|T₂ = √([@b³;@m]) ≈ @B года|[T₁²;a₁³] = [T₂²;a₂³] ≈ @D',
 p=>[sqrt(p.a**3/p.m),sqrt(p.b**3/p.m),(p.b/p.a)**1.5,1/p.m,1/p.m],
 (k,p,v,t)=>{
  stars(k)
  const {ball,label,ring,bar}=k
  for(let i=0;i<2;i++){
   const r=(i?p.b:p.a)*141/max(p.a,p.b),q=t/year/v[i],c=i?ice:gold
   ring(187,167,r,c,2);ball(187+r*cos(q*tau),167-r*sin(q*tau),8,c)
   label((i?'Вторая':'Первая')+' · '+f(q,2)+' об.',474,85+108*i,c,19)
   bar(373,104+108*i,206,q%1,c,17)
   label('T² / a³ = '+f(v[3+i]),475,150+108*i)
  }
  ball(187,167,10,gold)
 },{end:p=>year*sqrt(p.b**3/p.m),rate:.35*year,buttons:{'В 4 раза дальше':(s,set)=>set({b:4*s.p.a}),'Год второй':(s,set,go)=>go(1e12)},status:s=>'Прошло '+f(s.t/year,2)+' земных лет',note:'Условные единицы с T = 1 год при a = 1 а.е. и M = 1 масса Солнца. Взаимным притяжением планет пренебрегаем.'}),
 E(84,'Кольца Сатурна',{r:F('Ближний край',74,70,95,1,'тыс. км'),R:F('Дальний край',135,100,140,1,'тыс. км'),solid:C('Жёсткая метка','Скрыть|Наложить',1)},
 'Внутри, ч|Снаружи, ч|Сдвиг, °',
 'ω = √([GM;r³])|T = [2π;ω] · [1;3600] ч|Δφ = (ω₁ − ω₂) t ≈ @C°',
 (p,t)=>{const a=omega(p.r*1e3),b=omega(p.R*1e3);return [tau/a/3600,tau/b/3600,(a-b)*t/D]},
 (k,p,v,t)=>{
  stars(k)
  const {space,label}=k
  space(({sphere,rod,saturn})=>{
   const point=(r,w)=>[320+1.84*r*cos(w),165,1.84*r*sin(w)]
   saturn([320,165,0],106)
   for(let j=0;j<=4;j++){
    const r=p.r+(p.R-p.r)*j/4
    for(let i=0;i<42;i++)rod(point(r,tau*i/42),point(r,tau*(i+1)/42),j===2?1:1.55,j===2?'#526881':'#8197ab')
   }
   for(let i=0;i<=38;i++){
    const r=p.r+(p.R-p.r)*i/38,a=omega(r*1e3)*t
    sphere(point(r,a),4,i<19?gold:ice);sphere(point(r,a+.05*sin(i*7)),2.5,white)
   }
   if(p.solid){const a=omega(500*(p.R+p.r))*t;rod(point(p.r,a),point(p.R,a),3,green)}
  })
  label('Частицы',95,36,ice);if(p.solid)label('Жёсткая метка',528,304,green)
 },{space:true,tilt:.46,az:-.25,end:24*3600,rate:2800,live:true,status:s=>f(s.t/3600,2)+' ч · поверни систему пальцем',note:'Тестовые частицы не сталкиваются. Жёсткая метка вращается с угловой скоростью середины кольца. GM ≈ 37 931 200 км³/с².'}),
 E(85,'Двойная звезда',{a:F('Масса 1',2,.5,8,.25,'M☉'),b:F('Масса 2',1,.5,8,.25,'M☉'),r:F('Между звёздами',2,.5,5,.25,'а.е.')},
 'Радиус 1, а.е.|Радиус 2, а.е.|Период, лет',
 'r₁ = [@b · @r;@a + @b] ≈ @A|r₂ = @r − @A ≈ @B|T = √([@r³;@a + @b]) ≈ @C лет',
 p=>[p.b*p.r/(p.a+p.b),p.a*p.r/(p.a+p.b),sqrt(p.r**3/(p.a+p.b))],
 (k,p,v,t)=>{
  stars(k)
  const {line,ball,ring,label}=k,a=t*tau/(v[2]*year)
  for(let i=0;i<2;i++){
   const c=i?ice:gold,r=139*v[i]/max(v[0],v[1]),x=320+r*cos(a+i*PI),y=166-r*sin(a+i*PI)
   ring(320,166,r,c,1);line(320,166,x,y,c);ball(x,y,10+6*sqrt(i?p.b:p.a),c)
   label(f(i?p.b:p.a)+' M☉',i?550:90,80,c,24)
   label('m·r = '+f(v[i]*(i?p.b:p.a),2),i?550:90,115,c,18,168)
  }
  line(310,166,330,166,white,3);line(320,156,320,176,white,3)
 },{end:p=>year*sqrt(p.r**3/(p.a+p.b)),rate:year/6,buttons:{'Близнецы':{a:2,b:2},'Обмен':(s,set)=>set({a:s.p.b,b:s.p.a})},status:s=>'В барицентре · '+f(s.t/year,3)+' года',note:'Круговые орбиты, расстояние между звёздами задано в астрономических единицах. Крестик остаётся в центре масс.'}),

 E(86,'Посадка на Луну',{a:F('Тяга на единицу массы',5,2,9,.1,'Н/кг'),delay:F('Начать тормозить',7,0,20,.01,'с'),fuel:F('Запас Δv',50,10,75,1,'м/с'),chute:C('Парашют','Сложить|Раскрыть')},
 'Высота, м|Вниз, м/с|Запас Δv, м/с|Касание, м/с|Последний старт, с',
 'g = 1,62 м/с²|v = 8 + g t − @a · tдв|h = 180 − 8t − gt²/2 + @a · tдв (t − t₀ − tдв/2)|vкас ≈ @D м/с',
 land,
 (k,p,v,t,s,m)=>{
  stars(k)
  const {box,ball,line,label,path,bar,ring}=k,y=273-v[0]*.98
  path([[0,299],[65,276],[117,300],[299,300],[358,282],[400,300],[640,300],[640,333],[0,333]],muted,2,[],'#516277')
  for(const z of [-1,1]){line(201,y,201+z*28,y+26,white,5);line(194+z*28,y+26,208+z*28,y+26,gold,5)}
  if(m.on)path([[191,y+15],[201,y+31+10*abs(sin(t*41))],[211,y+15]],gold,4,[],ice)
  if(p.chute){ring(201,y-26,40,red,4,PI,tau);for(const z of [-1,1])line(201,y,201+z*40,y-26,white)}
  box(177,y-12,48,28,5,gold);box(186,y-21,30,17,7,ice);box(192,y-19,18,11,4,dark)
  label('Двигатель',461,54,muted)
  label(s.finished?(v[3]<=2?'Мягкая посадка':'Жёсткая посадка'):m.on?'Торможение':t<p.delay?'Ждём старта':'Выключен',461,96,s.finished&&v[3]>2?red:green,24)
  bar(335,121,251,v[2]/p.fuel,green,17)
  label('До старта  '+f(max(0,p.delay-t),2)+' с',462,183)
  label(s.finished?'Скорость касания':'Прогноз касания',462,229,muted,18)
  label(f(v[3],2)+' м/с',462,266,v[3]>2?red:gold,27)
 },{end:p=>land(p,0).end,live:true,buttons:{'Тормози сейчас':(s,set)=>{if(!s.finished&&s.t<=s.p.delay)set({delay:s.t})},'Вручную':(s,set,go)=>{go(0);set({delay:20});s.playing=true},'Рассчитать старт':(s,set,go)=>{go(0);const a=land(s.p,0).out[4];if(a<0)s.note='Увеличь запас Δv';else set({delay:a})}},status:s=>'Полёт '+f(s.t,2)+' с · цель до 2 м/с',note:'Старт с высоты 180 м вниз со скоростью 8 м/с. Тяга отключается при остановке, исчерпании Δv или касании. Последний старт рассчитан для нулевой скорости, −1 означает нехватку Δv. Ползунки пересчитывают весь полёт.'}),
 E(87,'Маятник Фуко',{lat:F('Широта',60,-90,90,1,'°'),frame:C('Камера','На полу|Без вращения'),speed:F('Ход часов',2,.5,6,.5,'ч/с')},
 'Смещение, °|За час, °|Время, ч',
 'ω = −[360°;23,934 ч] sin @lat°|φ = ω · @C ≈ @A°',
 (p,t)=>[-360*t/86164*sin(p.lat*D),-360*3600/86164*sin(p.lat*D),t/3600],
 ({space,label},p,v,t)=>{
  const a=v[0]*D,plane=p.frame?0:-a,floor=p.frame?a:0
  space(({sphere,rod})=>{
   const P=(r,u,h=253)=>[320+r*cos(u),h,r*sin(u)]
   for(let j=0;j<36;j++){const b=floor+j*tau/36;rod(P(j%3?147:125,b),P(160,b),j%3?1.5:3,j===0?red:muted)}
   rod(P(-136,floor),P(136,floor),1.5,red)
   rod(P(-139,plane),P(139,plane),2,ice)
   const z=.59*sin(t*tau/5100),b=P(218*sin(z),plane,12+218*cos(z))
   sphere([320,12,0],6,white);rod([320,12,0],b,2.4,white);sphere(b,17,gold)
  })
  label('Пол',87,57,red);label('Качание',534,57,ice)
 },{space:true,tilt:.53,end:86164,rate:7200,live:true,change:s=>s.rate=s.p.speed*3600,buttons:{'Полюс':{lat:90},'Экватор':{lat:0},'Юг':{lat:-60}},status:s=>'Часы · '+f(s.t/3600,2)+' ч',note:'Вид сверху. Положительные углы против часовой стрелке на экране в координатах сцены. Период качания растянут для обзора. Вторая камера исключает местное вращение вокруг вертикали.'}),
 E(88,'Световые часы',{b:F('Скорость в долях c',.75,0,.98,.01),h:F('Между зеркалами',3,1,6,.1,'м'),frame:C('Наблюдатель','Земля|Каюта')},
 'Тик на Земле, нс|В каюте, нс|Замедление, раз|Путь за полтика, м',
 'c² Δt² = L² + v² Δt²|γ = [1;√(1 − @b²)] ≈ @C|T₀ = [2 · @h;c] ≈ @B нс|T = γ T₀ ≈ @A нс',
 p=>{const g=1/sqrt(1-p.b**2),u=2*p.h/.299792458;return [g*u,u,g,p.h*g]},
 (k,p,v,t)=>{
  stars(k)
  const {space,label}=k,q=t*1e9/v[p.frame],r=p.frame?0:p.b*v[2],h=min(185,235/max(.01,r)),dx=h*r,
  P=a=>[320+(2*a-1)*dx,166+h*(.5-2*min(a,1-a)),0]
  space(({block,sphere,rod})=>{
   rod(P(0),P(.5),2,ice);rod(P(.5),P(1),2,ice)
   rod(P(0),[320,P(0)[1],0],2,green);rod([320,P(0)[1],0],P(.5),2,muted)
   for(let z of [0,.5])block([P(q)[0],P(z)[1]+(z?-7:7),0],80,8,56,blue)
   sphere(P(q),10,gold)
  })
  label('Путь за полтика  '+f(p.frame?p.h:v[3],2)+' м',320,34,ice,21,380)
  label('Сдвиг  '+f(p.h*r,2)+' м',320,314,green)
 },{space:true,tilt:.16,end:p=>2*p.h/299792458/(p.frame?1:sqrt(1-p.b*p.b)),rate:6e-9,buttons:{'Полтика':(s,set,go)=>go(1e-9*2*s.p.h/.299792458/(s.p.frame?1:sqrt(1-s.p.b**2))/2)},status:s=>f(s.t*1e9,3)+' нс · '+(s.p.frame?'в каюте':'на Земле'),note:'Тик — путь туда и обратно. В формулах Δt — половина тика. Масштаб подстраивается под длину пути, c = 299 792 458 м/с.'})
]
function land(p,t){
 const g=1.62,a=p.a,b=a-g,d=p.delay,v0=8,h0=180,impact=sqrt(v0**2+2*g*h0),free=(impact-v0)/g
 const u=v0+d*g,H=h0-v0*d-g*d*d/2,disc=u*u-2*b*H
 const hit=disc>=0&&H>=0?2*H/(u+sqrt(disc)):Infinity
 const burn=d>=free?0:min(p.fuel/a,u/b,hit),rest=max(0,H-u*burn+.5*b*burn*burn),w=max(0,u-b*burn)
 const end=d>=free?free:d+burn+(sqrt(w*w+2*g*rest)-w)/g
 const dt=clamp(t-d,0,burn),speed=sqrt((1-g/a))*impact
 return {end,on:t>=d&&t<d+burn&&t<end,out:[max(0,h0-v0*t-.5*g*t*t+a*dt*(t-d-.5*dt)),v0+g*t-a*dt,max(0,p.fuel-a*dt),max(0,v0+g*end-a*burn),speed*a/b>p.fuel?-1:(speed-v0)/g]}
}
