import {exhibit as E,field as F,choice as C,sin,cos,tan,asin,acos,atan,atan2,PI,sqrt,abs,hypot,min,max,round,floor,exp,log,pow,tau,D,G,clamp,range,gold,ice,green,red,white,muted,dark,violet,blue,fmt as f} from './exhibit.js'

const elements=['','H','He','Li','Be','B','C','N','O','F','Ne']
const hc=1239.841984
function colour(w){
 const h=clamp(270-(w-390)*.89,0,278)
 return w<380||w>760?muted:'hsl('+h+' 96% 65%)'
}
const spectral=[[410.17,434.05,486.13,656.28],[540.06,585.25,588.19,594.48,603,614.31,626.65,633.44,640.22,650.65,659.9,692.95]]
const wavelength=n=>hc/(13.6*(.25-1/n**2))
function scatter(p){
 const a=1.439965*79/p.e,R=p.model?130:0
 let x=-2500,y=p.b,u=sqrt(1-2*a/hypot(x,y)),v=0
 const pts=[]
 const force=()=>a/max(R,hypot(x,y))**3
 for(let j=0;j<3200;j++){
  const h=min(4,max(R,hypot(x,y))*.026),K=force()*h/2
  u+=x*K;v+=y*K;x+=u*h;y+=v*h
  const L=force()*h/2;u+=x*L;v+=y*L
  if(hypot(x,y)<195)pts.push([x,y])
  if(hypot(x,y)>2501)break
 }
 const theta=2*atan2(a,abs(p.b))/D
 return {pts,out:[p.model?abs(atan2(v,u))/D:theta,theta,a]}
}
function radiation(l,t){const x=1.438777e7/(l*t);return (x/4.965114)**5*Math.expm1(4.965114)/Math.expm1(x)}
const phi=[2.28,4.25]
function photo(p){
 const W=phi[p.m],E=hc/p.l,U=max(0,E-W)
 return [E,U,U>0?p.i:0,hc/W,W]
}
function amplify(p,t){
 const r=p.r/100,gain=p.g/100,trace=[.01]
 let x=.01,z=0
 for(let i=0;i<100;i++){
  const y=x*(1+gain/(1+x/30))*.95
  if(i<floor(t))z=y*(1-r)
  x=y*r+.01
  trace.push(x)
 }
 return {trace,out:[(1+gain)*.95*r,trace[floor(t)],z,100*(1/(r*.95)-1)]}
}
export const atom=[
 E(128,'Собрать ион',{z:F('Протоны',6,1,10),n:F('Нейтроны',6,0,12),e:F('Электроны',6,0,10)},
 'Заряд, e|Массовое число|Номер элемента',
 'Z = @z|A = Z + N = @z + @n = @B|q / e = @z − @e = @A',
 p=>[p.z-p.e,p.z+p.n,p.z],
 ({dot,ball,label,ring},p,v,t,s)=>{
  for(let i=0;i<v[1];i++){
   const a=i*2.39996,r=11*sqrt(i)
   ball(185+r*cos(a),164+r*sin(a),10,i<p.z?red:muted)
  }
  for(let j=0;j<2;j++){
   const r=88+44*j,n=j?max(0,p.e-2):min(2,p.e)
   ring(185,164,r,'#4e719a',2)
   for(let i=0;i<n;i++)ball(185+r*cos(tau*i/n+j*.42),164+r*sin(tau*i/n+j*.42),8,ice)
  }
  label(elements[p.z],462,190,white,70)
  const c=(i,a)=>s.ref&&s.ref[i]!==v[i]?gold:a
  label(v[1],402,135,c(1,muted),29);label(v[2],402,202,c(2,red),29);label(v[0]?(v[0]>0?'+':'−')+abs(v[0]):'0',533,132,c(0,ice),28)
  label(v[0]===0?'Нейтральный атом':v[0]>0?'Катион':'Анион',471,265,green)
 },{buttons:{'Нейтральный':(s,set)=>set({e:s.p.z}),'− электрон':(s,set)=>{s.ref=[s.p.z-s.p.e,s.p.z+s.p.n,s.p.z];set({e:s.p.e-1})},'+ нейтрон':(s,set)=>{s.ref=[s.p.z-s.p.e,s.p.z+s.p.n,s.p.z];set({n:s.p.n+1})}},note:'Модель счёта частиц. Не все комбинации устойчивы. Кольца показывают заполнение оболочек, орбитами частиц они не являются. Золотом отмечены изменения.'}),
 E(129,'Опыт Резерфорда',{b:F('Прицельное расстояние',42,-95,95,1,'фм'),e:F('Энергия α',5,4,8,.1,'МэВ'),model:C('Заряд золота','В ядре|В шаре')},
 'Отклонение, °|Для ядра, °|Масштаб a, фм',
 'a = [1,439965 · 79;@e] ≈ @C фм|θядра = 2 arctg(a / abs(b))|θ ≈ @A°',
 scatter,
 ({path,dot,ring,line,ball,label},p,v,t,s,m)=>{
  const P=([x,y])=>[320+1.5*x,168-y*1.5]
  if(p.model){dot(320,168,195,'#ff808025');ring(320,168,195,red)}
  else ball(320,168,11,red)
  const pts=m.pts.map(P)
  path(pts,ice,3);path([[18,168],[622,168]],muted,1,[5,5])
  ball(...pts[round(t*(pts.length-1))],8,gold)
  label('+79 e',320,200,red);label('α',56,192-1.5*p.b,gold,22)
 },{end:1,timeUnit:'доля пути',rate:.25,buttons:{'Лоб в лоб':{b:0},'По касательной':{b:92}},status:s=>'Ракурс сверху · '+f(100*s.t,0)+' % показа',touch:(s,x,y,set)=>set({b:(168-y)/1.5}),note:'Двигай линию запуска. Кулоновское отталкивание от неподвижного центра, для сравнения — однородный положительный шар радиусом 130 фм. Траектория интегрируется численно, время показа условное. 1 фм = 10⁻¹⁵ м.'}),
 E(130,'Газ в вывеске',{gas:F('Номер образца',1,0,1),ref:C('Эталон','Скрыт|Водород|Неон'),l:F('Указатель',585,390,700,.1,'нм'),level:F('Мощность разряда',80,0,100,5,'%')},
 'На шкале, нм|Энергия, эВ|Ближайшая, нм',
 'E = [hc;λ] ≈ [1239,842;@l] ≈ @B эВ',
 p=>[p.l,hc/p.l,spectral[p.gas].reduce((a,b)=>abs(p.l-a)<abs(p.l-b)?a:b)],
 ({g,label,box,line,path},p,v)=>{
  const X=x=>50+(x-390)*540/310
  for(let i=0;i<2;i++){
   const y=70+129*i
   label(i?['Выбери эталон','Водород','Неон'][p.ref]:'Трубка X',312,y-18)
   box(45,y,550,74,8,'#020817')
   if(!i||p.ref)for(const l of spectral[i?p.ref-1:p.gas]){
    g.globalAlpha=i?1:p.level/100
    line(X(l),y+3,X(l),y+71,colour(l),4)
   }
   g.globalAlpha=1
  }
  path([[X(p.l),61],[X(p.l),289]],white,1.5,[5,4])
  label('390',55,313);label('700 нм',558,313);label(f(p.l)+' нм',320,313,colour(p.l))
 },{hide:k=>k==='gas',buttons:{'Ещё образец':(s,set)=>set({ref:0,gas:1-s.p.gas}),'Проверить':s=>{s.note=!s.p.ref?'Выбери эталон':s.p.gas===s.p.ref-1?'Верно, положения линий совпали.':'Линии не совпадают. Сравни другой газ.'}},touch:(s,x,y,set)=>set({l:390+310*(x-50)/540}),note:'Часть видимых линий по таблицам NIST. Яркость условная, показаны длины волн в воздухе. Коснись линии для оценки энергии фотона.'}),
 E(131,'Ступени водорода',{l:F('Длина волны',486.2,380,700,.1,'нм'),n:F('Верхний уровень',4,3,7),model:C('Модель','Уровни|Сплошная')},
 'Фотон, эВ|Переход, эВ|Линия, нм|Поглощение',
 'ΔE = 13,6 ( [1;2²] − [1;@n²] ) ≈ @B эВ|λ = [1239,842;@B] ≈ @C нм',
 p=>[hc/p.l,hc/wavelength(p.n),wavelength(p.n),+(p.model||abs(p.l-wavelength(p.n))<.5)],
 ({line,label,arrow,box,dot},p,v)=>{
  const x=l=>36+(l-380)*1.76,y=e=>283-68*e
  for(let j=2;j<=7;j++){
   const Y=y(13.6*(.25-1/j**2))
   line(60,Y,240,Y,j===2||j===p.n?gold:muted,j===p.n?4:1.6)
  }
  arrow(157,282,157,y(v[0]),colour(p.l),4)
  label('n = 2',95,312,gold);label('n = '+p.n,289,y(v[1])+6,gold)
  for(let l=380;l<=700;l++)line(x(l),19,x(l),38,colour(l),2)
  dot(x(p.l),44,6,white)
  label(v[3]?'Поглотится':'Пройдёт',460,162,v[3]?green:muted,24)
  label('Линия '+f(v[2],1)+' нм',456,211,white)
 },{touch:(s,x,y,set)=>set({l:380+(x-36)/1.76}),buttons:{'На линию':(s,set)=>set({l:wavelength(s.p.n)}),'Красная':{n:3,l:656.4}},note:'Атом подготовлен на n = 2. Проверяем выбранный переход с допуском прибора ±0,5 нм. Сплошная модель допускает поглощение любой длины в диапазоне для сравнения.'}),
 E(132,'Цвет звезды',{t:F('Температура',5800,2000,11000,50,'К'),view:C('Шкала','Широкая|Видимая'),l:F('Метка',500,100,3000,1,'нм')},
 'Максимум, нм|λT, мм·К|У метки, %',
 'λₘ = [2897772;@t] ≈ @A нм|Bλ ∝ [1;λ⁵ (exp(hc / λkT) − 1)]',
 p=>[2897772/p.t,2.897772,100*radiation(p.l,p.t)],
 ({graph,label,line,dot},p,v)=>{
  const lo=p.view?380:100,hi=p.view?750:3000,X=l=>55+(l-lo)*537/(hi-lo)
  graph(a=>radiation(lo+a*(hi-lo),p.t),0,1.05,55,49,537,200,white,320)
  for(let l=380;l<=750;l++)line(X(l),251,X(l),268,colour(l),2)
  for(const [w,c] of [[p.l,ice],[v[0],gold]])if(w>=lo&&w<=hi){
   const y=249-200*radiation(w,p.t)/1.05
   line(X(w),y,X(w),250,c);dot(X(w),y,6,c)
  }
  label(v[0]<lo||v[0]>hi?'Пик вне окна':'Максимум '+f(v[0],1)+' нм',312,32,gold)
  label(lo,63,306);label(hi+' нм',550,306)
 },{touch:(s,x,y,set)=>set({l:(s.p.view?380:100)+(x-55)/537*(s.p.view?370:2900)}),buttons:{'Как Солнце':{t:5800},'На пик':(s,set)=>set({l:2897772/s.p.t})},note:'Плотность излучения абсолютно чёрного тела по длине волны. Высота нормирована на собственный максимум. Золотая точка — пик, голубая — твоя метка.'}),
 E(133,'Фотоэффект',{m:C('Катод','Натрий|Цинк'),l:F('Длина волны',630,200,750,1,'нм'),i:F('Поток фотонов',70,0,100,5,'%'),u:F('Задерживающее напряжение',.5,0,5,.05,'В')},
 'Фотон, эВ|Порог U, В|Выбито, %|Красная граница, нм|Выход, эВ',
 'Eγ = [1239,842;@l] эВ|eUз = max(0, Eγ − @E эВ)|λкр = [1239,842;@E] ≈ @D нм',photo,
 ({line,dot,path,label,box,arrow},p,v,t)=>{
  box(196,61,24,222,6,muted);box(520,61,24,222,6,blue)
  for(let j=0;j<10;j++){
   if(j*10>=p.i)break
   const y=80+19*j
   path(range(51,i=>[28+i*3.3,y+4*cos(i*.52-t*22)]),colour(p.l),2.5)
   if(v[1]>0){
    const q=(t*(.5+sqrt(v[1]))+j*.314)%1,h=p.u>=v[1]?v[1]/p.u*4*q*(1-q):q
    dot(225+287*h,y,5,ice)
   }
  }
  label(v[2]&&v[1]>p.u?'Ток идёт':v[2]?'Возвращаются':'Эмиссии нет',364,39,v[2]&&v[1]>p.u?green:gold)
  label('− '+f(p.u)+' В',524,316,ice);label(f(p.l)+' нм',128,316,white)
 },{end:6,live:true,buttons:{'Красный':{l:650},'УФ':{l:245},'Найти границу':(s,set)=>set({l:floor(hc/phi[s.p.m])})},note:'Работа выхода Na 2,28 эВ, Zn 4,25 эВ. Условная эффективность одинакова выше порога. Показаны самые быстрые электроны. Для сравнения меняй длину волны при постоянном потоке фотонов.'}),
 E(134,'Два зеркала',{g:F('Усиление без насыщения',40,0,120,1,'%'),r:F('Отражение выхода',85,40,100,1,'%')},
 'Множитель|Внутри, усл. ед.|Вышло, усл. ед.|Порог, %',
 'K = (1 + [@g;100]) · 0,95 · [@r;100]|Kпорог = 1|Gпорог = [1;0,95 R] − 1',
 amplify,
 ({box,path,label,line,dot,graph},p,v,t,s,m)=>{
  box(53,45,13,91,5,white);box(427,45,13,91,5,ice)
  line(67,89,426,89,red,1+min(18,sqrt(v[1])))
  if(v[2])line(440,89,606,89,red,min(17,sqrt(v[2])*2))
  dot(68+356*abs(t%2-1),89,7,gold)
  label(v[0]>1?'Выше порога':'Ниже порога',260,34,v[0]>1?green:muted)
  graph(q=>m.trace[round(q*100)],0,max(1,...m.trace),64,170,515,112,ice)
  line(64+5.15*t,170,64+5.15*t,282,gold,2)
  label('100 обходов',502,314)
 },{end:100,timeUnit:'обходы',rate:12,status:s=>'Обход '+floor(s.t),buttons:{'Глухое зеркало':{r:100},'Открыть выход':{r:80}},note:'Итерационная модель за полный обход. Потери 5 %, насыщение усиления при 30 усл. ед., затравка 0,01 за обход. График показывает накопление, вертикальная черта — текущий обход.'}),

 E(135,'Карта изотопов',{a:C('Элемент','Водород|Углерод',1),i:F('Позиция в ряду',3,1,3)},
 'Протоны|Нейтроны|Массовое число|Период, лет',
 (p,v)=>'A = @A + @B = @C|'+(v[3]?'N(t) = N₀ · 2⁻ᵗ⁄ᵀ|T½ = @D лет':'Стабильный изотоп'),
 p=>{const z=p.a?6:1,n=p.i-1+(p.a?6:0);return [z,n,z+n,p.i===3?p.a?5730:12.32:0]},
 ({box,label,line},p,v)=>{
  for(let i=0;i<2;i++){
   label(i?'C  ·  6 p':'H  ·  1 p',92,99+i*118,muted)
   for(let j=1;j<=3;j++){
    const x=75+j*141,y=90+118*i,sel=p.a===i&&p.i===j,c=j===3?gold:green
    box(x-62,y-46,124,96,10,sel?c:dark)
    label((i?'C-':'H-')+(i?11+j:j),x,y-6,sel?dark:c,23)
    label(j<3?'стабилен':i?'5730 лет':'12,32 года',x,y+25,sel?dark:white,17)
   }
  }
  label('Число нейтронов растёт →',331,306,white)
 },{touch:(s,x,y,set)=>set({a:y>150?1:0,i:(x-75)/141}),buttons:{'Устойчивый сосед':(s,set)=>set({i:s.p.i===2?1:2})},note:'Два фрагмента карты ядер. Строки сдвинуты, по горизонтали добавляется нейтрон. Для стабильных изотопов в журнале период отмечен нулём.'}),
 E(136,'Баланс распада',{d:C('Преобразование','α · Уран-238|β⁻ · Углерод-14')},
 'Заряд ядра, e|Масса A|Улетело, e|Улетело A',
 p=>p.d?'¹⁴₆C → ¹⁴₇N + e⁻ + ν̅ₑ|6 = 7 − 1|14 = 14 + 0':'²³⁸₉₂U → ²³⁴₉₀Th + ⁴₂He|92 = 90 + 2|238 = 234 + 4',
 p=>p.d?[7,14,-1,0]:[90,234,2,4],
 ({ball,label,line,arrow},p,v,t)=>{
  const q=clamp(t/2),x=307-135*q,X=307+216*q
  ball(x,147,p.d?48:72,blue);label(t===0?(p.d?'C':'U'):(p.d?'N':'Th'),x,159,dark,34)
  if(q>0){
   ball(X,147-q*34,p.d?10:29,gold)
   label(p.d?'электрон':'ядро He',X,207,gold,19)
   if(p.d){arrow(307,147,X,147+94*q,green);label('антинейтрино',X,269,green,18)}
  }
  label(p.d?'¹⁴C → ¹⁴N':'²³⁸U → ²³⁴Th',321,42,white,25)
  label('Заряд   '+(v[0]+v[2])+' = '+v[0]+(p.d?' − 1':' + 2'),178,308,ice)
  label('A   '+(v[1]+v[3])+' = '+v[1]+' + '+v[3],467,308,gold)
 },{end:2,buttons:{'После распада':(s,set,go)=>go(2)},note:'Показано одно превращение. Табло сразу показывает продукты. Направления и длительность показа условные. При β⁻ нейтрон превращается в протон, электрон и электронное антинейтрино.'}),
 E(137,'Случайный распад',{n:C('Ядер','10|1000'),seed:F('Серия',1,1,500),T:F('Период',2,1,5,.5,'с')},
 'Осталось|Ожидание|Остаток, %|Разброс σ, %',
 'P = 2^(−t / @T)|⟨N⟩ = N₀ P ≈ @B|σ = 100 √(P(1−P) / N₀)',
 decay,
 ({path,label,line,dot},p,v,t,s,m)=>{
  const N=p.n?1000:10
  for(let j=0;j<=4;j++){line(49+j*134,52,49+j*134,270,'#486580',1);label(j+'T',49+j*134,306)}
  line(49,161,585,161,muted,1)
  path(range(201,j=>[49+536*j/200,270-218*2**(-j/50)]),white,3)
  m.series.forEach((xs,i)=>{
   const a=[[49,52]]
   for(let j=0;j<xs.length&&xs[j]<=4;j++){const x=49+134*xs[j];a.push([x,52+218*j/N],[x,52+218*(j+1)/N])}
   a.push([585,a.at(-1)[1]]);path(a,[gold,ice,violet][i],i?1.4:3)
  })
  dot(49+134*t/p.T,270-218*v[0]/N,8,gold)
  label('Три серии  ·  белая линия — прогноз',318,34,white,19,470)
 },{end:p=>4*p.T,buttons:{'Через T':(s,set,go)=>go(s.p.T),'Ещё серия':(s,set,go)=>{set({seed:s.p.seed%500+1});go(s.p.T)}},note:'Для каждого ядра независимо выбрано случайное время жизни. Серия воспроизводима по номеру. На табло — золотая кривая, σ — ожидаемое отклонение доли в процентных пунктах.'}),
 E(138,'Возраст дерева',{q:F('Остаток ¹⁴C',25,5,95,.5,'%'),err:F('Погрешность',2,.5,4,.5,'п. п.')},
 'Возраст, лет|От, лет|До, лет|Периоды',
 't = 5730 · [ln(100 / @q);ln 2] ≈ @A лет|tₘᵢₙ ≈ @B лет|tₘₐₓ ≈ @C лет',
 p=>[age(p.q),age(p.q+p.err),age(p.q-p.err),age(p.q)/5730],
 ({graph,line,label,dot,ring,box},p,v)=>{
  graph(x=>100*2**(-7*x),0,100,54,49,520,218,green)
  const X=t=>54+t/5730*520/7,y=267-2.18*p.q
  box(X(v[1]),49,X(v[2])-X(v[1]),218,1,'#ffb55555')
  line(54,y,X(v[0]),y,gold);dot(X(v[0]),y,8,gold)
  for(let j=0;j<=7;j++)label(j+'T',54+520*j/7,298,muted,17)
  label('Интервал '+f(v[2]-v[1],0)+' лет',421,95,gold)
 },{touch:(s,x,y,set)=>set({q:(267-y)/2.18}),buttons:{'Половина':{q:50},'Четверть':{q:25}},note:'Модель закрытого образца, исходная доля известна. Здесь используется физический период 5730 лет. Реальные календарные даты требуют калибровки.'}),
]
function age(q){return 5730*log(100/q)/log(2)}
let cache
function decay(p,t){
 const N=p.n?1000:10,a=2**(-t/p.T)
 if(cache?.n!==N||cache.seed!==p.seed){
  let j=(p.seed*117293)>>>0
  const series=range(3,()=>range(N,()=>{j=(Math.imul(j,1664525)+1013904223)>>>0;return -log((j+.5)/4294967296)/log(2)}).sort((a,b)=>a-b))
  cache={n:N,seed:p.seed,series}
 }
 const k=cache.series[0].filter(x=>x>t/p.T).length
 return {series:cache.series,out:[k,N*a,100*k/N,100*sqrt(a*(1-a)/N)]}
}
