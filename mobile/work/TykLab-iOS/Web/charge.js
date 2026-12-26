import {exhibit as E,field as F,choice as C,sin,cos,tan,asin,acos,atan,atan2,PI,sqrt,abs,hypot,min,max,round,floor,exp,log,pow,tau,D,G,clamp,range,gold,ice,green,red,white,muted,dark,violet,blue,fmt as f} from './exhibit.js'

function sign(k,x,y,positive,r=14){
 k.dot(x,y,r,positive?red:ice);k.line(x-r*.55,y,x+r*.55,y,dark,2)
 if(positive)k.line(x,y-r*.55,x,y+r*.55,dark,2)
}
function lightning(p){
 const V=1200*p.steps,E=V/(p.d*1000)
 return {out:[V/10,E,E>=3?V/100:V/10,V],spark:E>=3}
}
function vectors(s,x,y){
 const a=s.custom.secret
 const at=(u,v,q)=>{
  const X=(x-u)/120,Y=(y-v)/120,r=max(.05,hypot(X,Y))
  return [9*q*X/r**3,9*q*Y/r**3]
 }
 const A=at(...a,1),B=at(485,105,-s.p.second)
 return [A,B,[A[0]+B[0],A[1]+B[1]]]
}
// In centimetres. Acceleration includes charge-to-mass ratio of the moving disc.
function rink(p,t,s){
 const key=[p.y,p.z,p.q].join()
 if(key!==s.custom.key){
  const pts=[],sources=[[40,165,1],[310,p.y,p.q],[545,p.z,-1]]
  let x=112,y=165,u=0,v=0
  const field=(x,y)=>sources.reduce(([a,b],[X,Y,Q])=>{
   const dx=x-X,dy=y-Y,k=Q*1200000/hypot(dx,dy)**3
   return [a+k*dx,b+k*dy]
  },[0,0])
  for(let i=0;i<=3000;i++){
   const [a,b]=field(x,y)
   pts.push({x,y,u,v,a,b})
   if(x>=510||min(x,y,330-y)<9||sources.some(([X,Y,q])=>q&&hypot(X-x,Y-y)<28))break
   const dt=1/240
   x+=u*dt+a*dt*dt/2;y+=v*dt+b*dt*dt/2
   const [A,B]=field(x,y);u+=dt*(a+A)/2;v+=dt*(b+B)/2
  }
  s.custom={key,pts,sources}
 }
 const {pts,sources}=s.custom,i=min(pts.length-1,round(t*240)),q=pts[i]
 return {...q,pts,i,sources,end:(pts.length-1)/240,out:[hypot(q.u,q.v)/100,hypot(q.a,q.b)/100,(165-q.y)/100]}
}
function lamp(k,x,y,r,u){
 const {dot,ring,line}=k
 if(u>0)dot(x,y,r*1.6,'#ffb55524')
 dot(x,y,r,u>0?'hsl(42,95%,'+(29+55*clamp(u))+'%)':dark);ring(x,y,r,u>0?gold:muted,4)
 for(const i of [-1,1])line(x-r*.6,y-r*.6*i,x+r*.6,y+r*.6*i,u>0?dark:muted,4)
}
export const charge=[
 E(34,'Шарик и стена',{n:F('Перенесено электронов',0,0,12),d:F('Зазор',8,1,10,.5,'см')},'Шарик, e|Ткань, e|Стена, e|Сдвиг, усл. ед.',
 'Q = −@n e + @n e = 0|qстены = 0',
 ({n,d})=>[-n,n,0,n/(1+d)],
 (k,p,v)=>{
  const {box,line,dot,label,ball}=k,x=381-p.d*21
  box(42,41,95,246,14,'#6f487f')
  for(let i=0;i<11;i++)line(50,56+21*i,129,56+21*i,violet,2)
  box(485,22,125,287,8,'#315270')
  line(x,218,x-35,290,white);ball(x,148,74,'#3098db')
  for(let i=0;i<p.n;i++){sign(k,63+i%2*47,67+floor(i/2)*39,true,10);sign(k,x+52*cos(i*tau/p.n),148+52*sin(i*tau/p.n),false,10)}
  for(let j=0;j<6;j++){
   const y=49+46*j,k0=10+min(32,7*v[3])*exp(-((y-148)**2)/15000)
   sign(k,548-k0,y,true,10);sign(k,548+k0,y,false,10)
  }
  label('Ткань',90,320,violet);label('Стена',552,328,ice,16)
 },{buttons:{'Потереть':(s,set)=>set({n:s.p.n+3}),'К стене':{d:1},'Разрядить':{n:0}},touch:(s,x,y,set,go,q)=>{if(x<154){if(!q.prev||abs(y-q.prev)>24){q.prev=y;set({n:s.p.n+1})}}else set({d:(381-x)/21})},note:'Потри ткань пальцем, затем перетащи шарик. На рисунке показаны условные группы зарядов и качественная поляризация.'}),
 E(35,'Искра в зазоре',{steps:F('Шаги по ковру',5,0,10),d:F('Зазор',5,.5,8,.1,'мм')},'До, нКл|Поле до, МВ/м|После, нКл|Напряжение, В',
 'U = [Q;C] = @D В|E ≈ [U;d] ≈ @B МВ/м|Qпосле = @C нКл',lightning,
 ({box,path,ball,label,dot},p,v,t,s,m)=>{
  const x=470-p.d*34
  box(44,258,538,48,9,'#694573')
  for(let i=0;i<p.steps;i++)box(68+50*i,266+11*(i%2),31,13,6,gold)
  box(0,125,x,38,19,'#ffcf97');box(0,137,x-68,86,20,'#ffcf97')
  box(569,40,44,202,9,'#504a55');box(509,124,80,40,6,muted);ball(520,144,50,'#497492')
  if(m.spark)path(range(9,i=>[x+(470-x)*i/8,144+11*sin(i*PI*.75)]),ice,5)
  label(m.spark?'Разряд':'Поле в зазоре',288,47,m.spark?gold:ice,24)
  label(f(p.d)+' мм',(x+470)/2,109,white)
 },{buttons:{'Ещё шаг':(s,set)=>set({steps:s.p.steps+1}),'После разряда':(s,set)=>{if(lightning(s.p).spark)set({steps:0})}},touch:(s,x,y,set)=>set({d:(470-x)/34}),note:'Модельный конденсатор 100 пФ. Условный порог пробоя 3 МВ/м. В модели после одиночной искры остаётся 10 % заряда. Каждая смена зазора повторяет опыт.'}),
 E(36,'Закон Кулона',{a:F('Заряд А',4,-8,8,1,'нКл'),b:F('Заряд Б',-3,-8,8,1,'нКл'),r:F('Расстояние',20,5,80,1,'см')},'Сила на Б, мкН|Сила на А, мкН|Расстояние, м',
 'Fₓ = [kq₁q₂;r²]|Fₓ ≈ [90 · (@a) · (@b);@C²] мкН ≈ @A мкН',
 ({a,b,r})=>[90*a*b/r**2,-90*a*b/r**2,r/100],
 (k,p,v)=>{
  const {line,label,arrow,dot}=k,x=100+5.9*p.r
  line(60,163,605,163,muted,1)
  for(const [u,q,F] of [[100,p.a,v[1]],[x,p.b,v[0]]]){
   if(q)sign(k,u,163,q>0,min(26,p.r*2.7));else dot(u,163,14,muted)
   label(f(q)+' нКл',u,u===100?236:272,white)
   arrow(u,u===100?93:122,u+Math.sign(F)*min(56,10+12*sqrt(abs(F))),u===100?93:122,u===100?gold:ice)
  }
  label(v[0]<0?'Притяжение':v[0]>0?'Отталкивание':'Силы нет',310,41,green,25)
  label(p.r+' см',(100+x)/2,307)
 },{buttons:{'Удвоить r':(s,set)=>{if(s.p.r>40)s.note='Уменьши расстояние до 40 см или меньше.';else set({r:2*s.p.r})},'Сменить знак':(s,set)=>set({b:-s.p.b})},touch:(s,x,y,set)=>set({r:(x-100)/5.9}),note:'Положительное направление вправо. Для удобства длины стрелок показаны в нелинейном масштабе. Округление k до 9·10⁹ Н·м²/Кл².'}),
 E(37,'Невидимый заряд',{second:C('Второй источник','Нет|−1 нКл')},'Поле, Н/Кл|Компонента x, Н/Кл|Компонента y, Н/Кл',
 'E⃗ = E⃗₁ + E⃗₂|E = √((@B)² + (@C)²) ≈ @A Н/Кл',
 (p,t,s)=>{const a=s.custom.sensors.at(-1),[x,y]=vectors(s,...a)[2];return [hypot(x,y),x,-y]},
 (k,p,v,t,s)=>{
  const {space,label}=k
  space(({rod,sphere})=>{
   for(let i=0;i<=10;i++)rod([72+i*48,53,0],[72+i*48,293,0],.65,'#35506a')
   for(let i=0;i<6;i++)rod([72,53+i*48,0],[552,53+i*48,0],.65,'#35506a')
   if(s.custom.reveal)sphere([...s.custom.secret,0],16,red)
   if(p.second)sphere([485,105,0],16,ice)
   for(const a of s.custom.sensors){
    const [x,y]=a,vec=vectors(s,x,y),factor=80/max(...vec.map(q=>hypot(...q)),.01)
    sphere([x,y,4],7,white)
    for(const i of p.second?[0,1,2]:[2]){
     const [u,w]=vec[i],q=[x+u*factor,y+w*factor,4],c=[red,ice,green][i]
     rod([x,y,4],q,2,c);rod([x+u*factor*.8,y+w*factor*.8,4],q,6,c,3)
    }
   }
  })
  label('Датчики · '+s.custom.sensors.length+' / 3',167,33,white)
 },{space:true,init:s=>{s.custom={secret:[225+100*Math.random(),140+80*Math.random()],sensors:[[160,97]],reveal:false}},
 buttons:{'Открыть':s=>s.custom.reveal=!s.custom.reveal,'Новая точка':s=>{s.custom.secret=[210+145*Math.random(),128+80*Math.random()];s.custom.sensors=[[160,97]];s.custom.reveal=false},'Вид сверху':s=>{s.az=s.tilt=0}},
 touch:(s,x,y,set,go,q)=>{if(s.az||s.tilt||q.x<70||q.x>552)return false
  if(!q.added){s.custom.sensors.push([x,y]);s.custom.sensors=s.custom.sensors.slice(-3);q.added=true}
  const a=[clamp(x,85,545),clamp(y,65,278)]
  if([s.custom.secret,[485,105]].every(([u,v])=>hypot(u-x,v-y)>12))s.custom.sensors[s.custom.sensors.length-1]=a
 },note:'Точки ставь на сетке. Поверни её за край. Заряды ±1 нКл. Ячейка 0,4 м. Векторы каждого датчика масштабированы вместе, зелёный — сумма. Показания последнего датчика.'}),
 E(38,'Электрические ворота',{y:F('Средний заряд по вертикали',86,46,284,1,'см'),q:F('Средний заряд',.2,-1,1,.1,'мкКл'),z:F('Правый заряд по вертикали',165,40,290,1,'см')},'Скорость, м/с|Ускорение, м/с²|Высота над осью, м',
 'F⃗ = Σ F⃗ᵢ|a⃗ = [F⃗;m]|a ≈ @B м/с²',rink,
 (k,p,v,t,s,m)=>{
  const {line,path,ball,arrow,label}=k
  for(const [x,y,q] of m.sources)if(q)sign(k,x,y,q>0,17)
  for(const y of [0,212])line(510,y,510,y+118,green,7)
  path(m.pts.slice(0,m.i+1).map(a=>[a.x,a.y]),white)
  for(const [u,w,c] of [[m.u,m.v,ice],[m.a,m.b,gold]]){
   const h=65/(hypot(u,w)||1);arrow(m.x,m.y,m.x+u*h,m.y+w*h,c)
  }
  ball(m.x,m.y,12,red);label('v',170,38,ice,24);label('a',210,38,gold,24)
 },{end:(p,s)=>rink(p,0,s).end,buttons:{'Без среднего':{q:0},'Отклонить':{q:.4,y:65}},touch:(s,x,y,set)=>set(x>420?{z:y}:{y}),status:(s,m)=>s.finished?m.x>=510&&abs(m.y-165)<47?'Гол!':'Мимо ворот':'Заряды можно двигать',note:'Шайба стартует из покоя. Два крайних заряда ±1 мкКл. Положительная шайба с q/m ≈ 1,33·10⁻⁴ Кл/кг. Стрелки показывают направления. Отсчёт высоты вверх от середины, настройки по вертикали — от верхней кромки.'}),

 E(41,'Чёрная коробка',{u:F('Напряжение',6,1,12,.5,'В'),guess:F('Моя оценка',20,5,80,5,'Ом')},'Ток, А|Напряжение, В|Точек',
 'R = [U;I] = [@B;@A] Ом',
 (p,t,s)=>[p.u/s.custom.r,p.u,s.custom.rows.length],
 ({line,box,ring,label,dot,path},p,v,t,s)=>{
  const {rows,r}=s.custom
  box(46,111,170,114,14,'#030916');label(s.custom.open?r+' Ом':'?',130,185,gold,36)
  path([[46,166],[24,166],[24,57],[236,57],[236,166],[216,166]],ice)
  path([[46,166],[27,166],[27,277],[236,277],[236,166]],gold)
  box(54,48,30,18,3,dark);line(61,34,61,80,white,5);line(77,44,77,70,ice,5)
  for(const [y,l,c] of [[57,'А',ice],[277,'В',gold]]){dot(130,y,23,dark);ring(130,y,23,c,3);label(l,130,y+7,c)}
  const X=i=>313+261*i/(12/r),Y=u=>273-18*u
  line(313,46,313,273,muted);line(313,273,594,273,muted)
  label('U, В',319,32,gold,18);label('I, А',564,301,ice,18)
  if(rows.length>=2)line(313,273,X(12/r),Y(12),green,3)
  for(const u of rows)dot(X(u/r),Y(u),7,green)
  ring(X(v[0]),Y(p.u),10,white,3)
 },{init:s=>s.custom={r:30,rows:[]},buttons:{'Поставить точку':s=>{if(!s.custom.rows.includes(s.p.u))s.custom.rows.push(s.p.u)},'Проверить':s=>{s.custom.open=s.p.guess===s.custom.r;s.note=s.custom.open?'Верно!':'Проверь отношение U/I'},'Другая коробка':s=>{s.custom={r:15+5*floor(Math.random()*9),rows:[]};s.ref=null}},note:'Амперметр подключён последовательно с коробкой и источником, вольтметр параллельно коробке. Отметь три точки при разных напряжениях.'}),
 E(42,'Нагрев провода',{mode:C('Постоянная величина','Ток 2 А|Напряжение 1 В'),metal:C('Провод','Медь|Алюминий|Нихром'),l:F('Длина',10,1,20,.5,'м'),a:F('Сечение',.5,.1,2,.1,'мм²')},'Сопротивление, Ом|Мощность, Вт|Ток, А|Напряжение, В|ρ, Ом·мм²/м',
 'R = ρ [ℓ;S] = @E · [@l;@a] ≈ @A Ом|P = I²R ≈ @C² · @A ≈ @B Вт',
 ({mode,metal,l,a})=>{const rho=[.0175,.028,1.1][metal],r=rho*l/a,i=mode?1/r:2;return [r,i*i*r,i,r*i,rho]},
 ({line,ring,bar,label,dot},p,v)=>{
  const X=74+24*p.l
  label('Длина '+f(p.l)+' м',150,38,white);label('Сечение',493,38,ice)
  line(74,164,X,164,['#ec9d68',white,muted][p.metal],13*sqrt(p.a))
  for(let i=0;i<5;i++){const x=74+(i+.5)*(X-74)/5;line(x,138,x,138-14*log(1+v[1]),gold,3)}
  for(const x of [74,X])dot(x,164,9,ice)
  ring(493,88,22*sqrt(p.a),ice,4)
  label('Выделится за 10 с',163,249,muted);label(f(10*v[1],2)+' Дж',473,249,gold,22)
  bar(48,274,545,v[1]/(v[1]+4),gold)
 },{note:'Сравниваем мощность при неизменной температуре проводника. Источник идеальный. Полоса мощности нелинейная.'}),
 E(43,'Реостат',{x:F('Положение контакта',45,0,100,1,'%'),pair:C('Подключение','Край и движок|Два края'),u:F('Напряжение',6,2,12,1,'В')},'Реостат, Ом|Ток, А|Лампа, Вт',
 'R = @A Ом|I = [@u;10 + @A] ≈ @B А|P = @B² · 10 ≈ @C Вт',
 ({x,pair,u})=>{const r=pair?40:.4*x,i=u/(10+r);return [r,i,10*i*i]},
 (k,p,v)=>{
  const {line,box,path,dot}=k,x=95+4.5*p.x,u=p.pair?545:x
  box(87,132,466,83,10,'#354861')
  for(let i=0;i<=50;i++)line(95+9*i,126,95+9*i,222,i*9+95<=u?gold:muted,5)
  path([[95,216],[95,281],[545,281],[545,73],[u,73],[u,132]],ice,4)
  line(95,73,545,73,muted,2);line(u,73,545,73,ice,4);box(x-12,54,24,80,8,white);dot(x,123,8,gold)
  lamp(k,360,281,28,v[2]/5)
  box(179,271,66,21,5,dark);line(200,254,200,308,ice,5);line(222,269,222,295,ice,5)
 },{touch:(s,x,y,set)=>set({x:(x-95)/4.5}),note:'Потяни движок. Сопротивления всей обмотки и лампы равны 40 и 10 Ом. Яркость условно зависит от мощности.'}),
 E(44,'Счётчик энергии',{a:F('Лампа А',60,10,200,10,'Вт'),b:F('Лампа Б',20,10,200,10,'Вт'),u:F('Длительность А',1,.5,6,.5,'ч'),v:F('Длительность Б',3,.5,6,.5,'ч')},'А, Вт·ч|Б, Вт·ч|Вместе, Дж',
 'E = Pt|Eₐ = @a · @u = @A Вт·ч|Eᵦ = @b · @v = @B Вт·ч|E = 3600 · (@A + @B) = @C Дж',
 p=>[p.a*p.u,p.b*p.v,3600*(p.a*p.u+p.b*p.v)],
 (k,p,v)=>{
  for(let i=0;i<2;i++){
   const y=95+140*i,c=i?ice:gold,P=i?p.b:p.a
   lamp(k,100,y,38,P/200)
   k.label(P+' Вт × '+f(i?p.v:p.u)+' ч',323,y-15,c,23)
   k.bar(184,y+15,404,v[i]/max(v[0],v[1]),c,22)
  }
 },{buttons:{'Поровну':{a:60,b:20,u:1,v:3}}}),
 E(45,'Гонка в проводе',{l:F('До лампы',100,10,300,10,'м'),v:F('Дрейф',.2,.1,1,.1,'мм/с'),scale:C('Шкала','Микросекунды|Часы')},'Сигнал, мкс|Дрейф, ч|Прошло, с',
 't₁ = [@l;2 · 10⁸] с ≈ @A мкс|t₂ = [@l;@v · 3,6] ч ≈ @B ч',
 (p,t)=>[p.l/200,p.l/(3.6*p.v),p.scale?t*p.l/(p.v*.004):t*p.l/4e8],
 (k,p,v,t)=>{
  const {label,line,ball,dot}=k
  for(let i=0;i<2;i++){
   const y=106+136*i,x=60+488*clamp(v[2]/(i?v[1]*3600:v[0]*1e-6)),c=i?ice:gold
   label(i?'Меченый электрон':'Изменение поля',242,y-45,c,21)
   line(60,y,548,y,muted,9);line(60,y,x,y,c,8)
   for(let j=0;j<20;j++)dot(65+24*j,y,3,dark)
   ball(x,y,11,c)
  }
  lamp(k,550,106,29,v[2]>=v[0]*1e-6?1:0)
 },{end:4,note:'Время на шкале анимации условное. В модели сигнал идёт со скоростью 2·10⁸ м/с. Дрейф показан отдельно в направлении движения электронов.'}),
 E(46,'Носители заряда',{m:C('Материал','Металл|Изолятор|Полупроводник'),T:F('Температура',300,250,450,10,'К')},'Концентрация, отн.|Подвижность, отн.|Проводимость, отн.',
 'σ = nqμ|σ / σ₀ ≈ @A · @B ≈ @C',
 ({m,T})=>{const n=[1,.00001*exp(6*(1-300/T)),.025*exp(12*(1-300/T))][m],u=(300/T)**(m===2?1.5:1);return [n,u,n*u]},
 ({label,box,ball,line,arrow},p,v,t)=>{
  const gap=[0,125,55][p.m]
  box(48,55,248,81,12,'#195778');box(48,136+gap,248,60,10,'#644876')
  label('Проводимость',172,44,ice);label('Валентная зона',172,171+gap,white,18)
  for(let j=0;j<min(16,round(16*sqrt(v[0])));j++)ball(65+30*(j%8),77+38*floor(j/8),8,ice)
  if(p.m)arrow(170,148+gap,170,125,gold)
  label('Под действием поля',461,85,muted)
  for(let i=0;i<min(28,round(v[0]*28));i++)ball(345+(43*i+t*67*v[1])%228,120+(i%5)*30,8,ice)
  line(340,271,580,271,muted)
 },{end:6,live:true,note:'Учебные зависимости в относительных единицах. Изолятор имеет широкую запрещённую зону. При малой концентрации отдельные носители могут не отображаться.'})
]
