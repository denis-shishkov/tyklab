import {exhibit as E,field as F,choice as C,sin,cos,tan,asin,acos,atan,atan2,PI,sqrt,abs,hypot,min,max,round,floor,exp,log,pow,tau,D,G,clamp,range,gold,ice,green,red,white,muted,dark,violet,blue,fmt as f} from './exhibit.js'

const h=4.135667696,K=.03809982 // eV fs and ħ²/(2mₑ) in eV·nm²
function rng(seed){
 let x=seed*71933
 return ()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)+.5)/4294967296
}
let cached
function slit(p,t){
 const N=min(p.count,1+floor(499*t+1e-9)),key=p.d+'-'+p.seed
 if(cached?.key!==key){
  const u=rng(p.seed)
  const data=range(2,i=>{
   const hits=[]
   while(hits.length<3000){
    const x=2*u()-1,b=PI*x,a=abs(b)<1e-10?1:sin(b)/b
    if(u()<=a*a*(i?1:cos(b*p.d)**2))hits.push([x,u()])
   }
   return hits
  })
  cached={key,data}
 }
 const hist=cached.data.map(hits=>{const counts=range(70,()=>0);for(let i=0;i<N;i++)counts[floor(35*(hits[i][0]+1))]++;return counts})
 return {out:[N,p.path?0:100,hist[p.path].slice(33,37).reduce((a,b)=>a+b)],hits:cached.data[p.path],hist}
}
function barrier(p){
 const k=sqrt((p.h-p.e)/K),a=1/(1+p.h**2*Math.sinh(k*p.w)**2/(4*p.e*(p.h-p.e)))
 return [a*100,100*(1-a),k,p.i*a]
}
function levels(p){
 const z0=.5*p.w*sqrt(5/K)
 let a=(p.n-1)*PI/2,b=min(z0,p.n*PI/2)
 for(let j=0;j<52;j++){const u=(a+b)/2;if(u+asin(u/z0)<p.n*PI/2)a=u;else b=u}
 const z=(a+b)/2,w=K*(2*z/p.w)**2
 return {out:[K*(p.n*PI/p.w)**2,w,p.n-1,1/sqrt((5-w)/K)],z}
}
const width=F('Ширина',2,1,4,.1,'нм')
function cloud(p,t){
 const e=K*(PI/p.w)**2,phase=t*1e15*3*e*tau/h
 const prob=x=>{
  const a=sin(PI*x),b=sin(2*PI*x)
  return p.mode===0?2*a*a:a*a+b*b+(p.mode===1?2*a*b*cos(phase):0)
 }
 return {out:[prob(p.x/100)/p.w,(phase/D)%360,h/(3*e)],prob}
}
const spinProb=p=>p.mode===0?(p.a===180?0:cos(.5*p.a*D)**2):.5
function spin(p){
 const u=rng(p.seed),a=spinProb(p),N=p.n?1000:20,points=range(N,()=>u()<a)
 const q=points.filter(Boolean).length
 return {out:[100*a,q,N-q,100*q/N],points}
}
export const quantum=[
 E(139,'Фотоны по одному',{path:C('Путь','Неизвестен|Измерен'),d:F('Расстояние в ширинах щели',4,2,7,.25),count:F('Число фотонов',1500,100,3000,100),seed:F('Серия',1,1,50)},
 'Попадания|Видимость, %|В центре',
 p=>'β = πa sin θ / λ|I ∝ (sin β / β)²'+(p.path?'':' · cos²(@d β)')+'|N = @A',slit,
 ({label,line,box,dot},p,v,t,s,m)=>{
  const peak=max(...m.hist.flat(),1)
  box(34,53,570,111,8,dark)
  for(let i=0;i<v[0];i++){const [x,y]=m.hits[i];dot(319+274*x,59+98*y,1.8,p.path?ice:gold)}
  for(let j=0;j<2;j++)for(let i=0;i<70;i++){
   const x=40+8*i+j*3
   line(x,287,x,287-101*m.hist[j][i]/peak,j?ice:gold,3)
  }
  label(p.path?'Путь известен':'Путь неизвестен',318,37,white)
  label('Интерференция',171,318,gold,18);label('Путь измерен',465,318,ice,18)
 },{end:p=>(p.count-1)/499,live:true,buttons:{'Заполнить':(s,set,go)=>go(10),'Ещё фотон':(s,set,go)=>go(s.t+1/499+1e-12)},note:'Дальняя зона. Точки выбираются независимо по распределению интенсивности. Две гистограммы построены при равном числе попаданий. В центре считаем четыре средние колонки.'}),
 E(140,'Квантовый барьер',{w:F('Ширина',.35,.05,1,.01,'нм'),h:F('Высота',3,2,6,.1,'эВ'),e:F('Энергия',1.5,.1,1.9,.05,'эВ'),i:F('Поток',500,100,1000,10,'1/с')},
 'Прошло, %|Отражено, %|Затухание, нм⁻¹|Поток за барьером, 1/с',
 'κ = √([@h − @e;0,03810]) нм⁻¹|T = [1;1 + V² sinh²(κa) / (4E(V−E))]|J₂ = J₁ T ≈ @D с⁻¹',
 barrier,
 ({box,path,label,line,arrow,bar},p,v,t)=>{
  const x=207+225*p.w,y=241-31*p.e
  box(207,241-31*p.h,x-207,31*p.h,4,'#586887')
  line(32,241,604,241,white);line(32,y,604,y,gold,2)
  label('V',208+112*p.w,229,white,16)
  path(range(81,j=>[35+j*2.15,y-20*sin(j*.31-6*t)]),ice,3)
  path(range(101,j=>[x+j*(602-x)/100,y-20*sqrt(v[0]/100)*sin(j*.32-6*t)]),green,3)
  arrow(42,95,170,95,ice);label('Вход',105,62,ice);label('Выход',518,64,green)
  bar(447,92,145,v[0]/100,green,18)
  label(f(p.i)+' /с',110,293,ice);label(f(v[3],3)+' /с',502,293,green)
 },{end:6,live:true,touch:(s,x,y,set)=>set({w:(x-207)/225}),buttons:{'Удвоить ширину':(s,set)=>set({w:s.p.w*2})},note:'Прямоугольный барьер для электрона, E ниже V. Прохождение рассчитано по стационарной модели. Волны по краям показывают амплитуды входящего и прошедшего сигналов, фаза условна.'}),
 E(141,'Электрон в яме',{w:width,n:F('Уровень',2,1,4)},
 'Бесконечная, эВ|Конечная, эВ|Узлы внутри|Проникновение, нм',
 'Eₙ = [π² ℏ² n²;2mL²] ≈ @A эВ|z + arcsin(z / z₀) = nπ/2|Eкон = [2ℏ²z²;mL²] ≈ @B эВ',levels,
 ({line,label,path,box},p,v,t,s,m)=>{
  for(let j=0;j<2;j++){
   const X=163+j*311,w=p.w*25+25,y=186
   for(const z of [-1,1])box(z<0?X-w-36:X+w,j?91:48,36,j?166:209,3,'#485a75')
   line(X-w,y,X+w,y,muted);line(X-w,257,X+w,257,white,3)
   const f0=x=>p.n%2?cos(m.z*x):sin(m.z*x)
   const psi=x=>!j?abs(x)<=1?sin(p.n*PI*(x+1)/2):0:abs(x)<=1?f0(x):f0(Math.sign(x))*exp(-(abs(x)-1)*p.w/(2*v[3]))
   path(range(355,i=>{const x=(2*i/354-1)*(w+36)/w;return [X+w*x,y-45*psi(x)]}),j?green:gold,3)
   label(j?'Стенка 5 эВ':'Стенка ∞',X,36,j?green:gold)
   label(f(v[j],3)+' эВ',X,298)
  }
 },{buttons:{'Удвоить ширину':(s,set)=>set({w:s.p.w*2}),'Первый уровень':{n:1}},note:'Волновые функции показаны с общей высотой для сравнения формы. Конечная яма глубиной 5 эВ решается с непрерывной функцией и производной на границах. Уровни отсчитаны от дна.'}),
 E(142,'Движение вероятности',{mode:C('Состояние','Первый уровень|Суперпозиция|Смесь',1),w:width,x:F('Датчик',32,0,100,1,'%')},
 'Плотность, нм⁻¹|Фаза, °|Период, фс',
 p=>'ΔE = E₂ − E₁|T = [h;ΔE] ≈ @C фс|ρ = '+['ψ₁²','(ψ₁² + ψ₂² + 2ψ₁ψ₂ cos φ) / 2','(ψ₁² + ψ₂²) / 2'][p.mode],cloud,
 ({graph,line,label,dot,path},p,v,t,s,m)=>{
  const x=55+5.25*p.x
  graph(m.prob,0,3.3,55,59,525,202,ice,300)
  path(range(201,j=>[55+525*j/200,261-202/3.3*(sin(PI*j/200)**2+sin(tau*j/200)**2)]),gold,2,[7,6])
  line(x,59,x,261,muted);dot(x,261-v[0]*p.w*202/3.3,7,ice)
  label('Выбрано',180,34,ice);label('Сумма вероятностей',411,34,gold,18)
  label('0',55,296);label(f(p.w)+' нм',558,296)
 },{end:p=>h*p.w**2/(3*K*PI**2)*1e-15,rate:2e-15,live:true,touch:(s,x,y,set)=>set({x:(x-55)/5.25}),buttons:{'Полпериода':(s,set,go)=>go(cloud(s.p,0).out[2]*.5e-15)},status:s=>f(s.t*1e15,3)+' фс',note:'Электрон в бесконечной яме. В смеси фазы случайны, в суперпозиции важна разность фаз. Период и фаза относятся к паре уровней. Вертикальная шкала пропорциональна 1/L.'}),
 E(143,'От атомов к зоне',{n:F('Число ям',2,2,12),d:F('Расстояние',.4,.15,1.5,.05,'нм'),state:C('Состояние','Нижнее|Верхнее')},
 'Ширина, эВ|Нижнее, эВ|Верхнее, эВ|Связь, эВ',
 'J = exp(−d / 0,3) эВ|Eₖ = −2 − 2J cos([πk;N + 1]) эВ|ΔE ≈ @A эВ',
 p=>{const J=exp(-p.d/.3),a=2*J*cos(PI/(p.n+1));return [2*a,-2-a,-2+a,J]},
 ({line,box,ball,label,path},p,v)=>{
  const w=min(344/(p.n-1),71+180*p.d)
  for(let j=1;j<=p.n;j++){
   const x=219+(j-(p.n+1)/2)*w,A=sin(PI*j*(p.state?p.n:1)/(p.n+1)),Y=165+91*cos(PI*j/(p.n+1))*v[3]/.607
   line(463,Y,587,Y,(p.state?p.n:1)===j?gold:ice,3)
   ball(x,221,10,muted);line(x,193,x,193-106*A,A<0?gold:green,5);ball(x,193-106*A,9,A<0?gold:green)
  }
  line(28,193,403,193,muted)
  label('Амплитуды',213,41,white);label('Энергия',518,48,ice)
  label(p.n===2?p.state?'Разный знак':'Один знак':'Цепочка из '+p.n+' ям',207,312,white)
 },{buttons:{'Две ямы':{n:2},'Цепочка':{n:10}},note:'Модель сильной связи. По одной орбитали на узел, связь лишь с соседями, открытые края. Цвет показывает знак амплитуды. Расстояния на схеме сжаты.'}),
 E(144,'Два анализатора',{mode:C('Что повторяем','Тот же спин|Новая подготовка|Монетка'),a:F('Угол осей',90,0,180,1,'°'),n:C('Попыток','20|1000'),seed:F('Серия',1,1,500)},
 'Ожидание +, %|Плюс|Минус|Получено +, %',
 p=>p.mode?'P(+) = 1/2|ν = [N₊;N] ≈ @D %':'P(+) = cos²([@a°;2]) ≈ @A %|ν = [N₊;N] ≈ @D %',
 spin,
 ({arrow,line,label,dot,ring,bar},p,v,t,s,m)=>{
  ring(158,157,101,muted)
  if(p.mode!==2){
   arrow(158,157,158,56,ice,6);arrow(158,157,158+101*sin(p.a*D),157-101*cos(p.a*D),gold,5)
   label(p.a+'°',157,297,gold)
  }else label('½',157,175,gold,56)
  label('Первые 20',452,56);for(let j=0;j<20;j++)dot(322+(j%10)*29,98+floor(j/10)*31,10,m.points[j]?green:red)
  bar(316,177,279,v[0]/100,ice,13);bar(316,213,279,v[3]/100,green,13)
  label('Прогноз и серия',454,271,white)
 },{buttons:{'Совпадают':{a:0},'Поперёк':{a:90},'Ещё серия':(s,set)=>set({seed:s.p.seed%500+1})},touch:(s,x,y,set)=>set({a:atan2(abs(x-158),157-y)/D}),note:'В первой серии отобраны частицы с первым результатом +. Повторяем измерение каждой вдоль второй оси. Новая подготовка — независимый неполяризованный пучок. Для монетки считаем орлов.'})
]
