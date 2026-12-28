import {relay} from './optic-model.js'
const periscope=p=>relay(p.a,p.b,320,70,180,56,557,35)
import {exhibit as E,field as F,choice as C,sin,cos,tan,asin,acos,atan,atan2,PI,sqrt,abs,hypot,min,max,round,floor,exp,log,pow,tau,D,G,clamp,range,gold,ice,green,red,white,muted,dark,violet,blue,fmt as f} from './exhibit.js'

function drop(b,n){
 const a=asin(b),r=asin(b/n),u=a-r,v=PI+a-3*r,w=PI+2*a-4*r
 const x=342,y=169,R=119
 const A=[x-R*cos(a),y-R*sin(a)]
 const point=(P,l,k)=>[P[0]+l*cos(k),P[1]+l*sin(k)]
 const B=point(A,2*R*cos(r),u),C=point(B,2*R*cos(r),v)
 return {angle:180-w/D,points:[[38,A[1]],A,B,C,point(C,344,w)]}
}
function lens(k,x,y,h,c=ice,dir=1){
 k.line(x,y-h,x,y+h,c,5)
 for(const i of [-1,1])k.path([[x-12,y+i*(h-15*dir)],[x,y+i*h],[x+12,y+i*(h-15*dir)]],c,4)
}
function focus(n){
 const real=n===63
 return E(n,real?'Фокус на ощупь':'Мнимый фокус',{l:F('Линза — экран',32,5,50,.5,'см'),...(real?{}:{b:C('Продолжения','Нет|Показать',1)})},'Диаметр, см|Экран, см|Фокус, см',
 'D = D₀ |1 − ℓ/f| ≈ @A см'.replace('|1 − ℓ/f|','· abs(1 − ℓ/f)'),
 (p,t,s)=>[12*abs(1-p.l/s.custom.focus),p.l,s.custom.focus],
 kPaint,{init:s=>s.custom={focus:real?20:-20,open:!real},buttons:real?{'Другая линза':s=>{s.custom={focus:15+floor(Math.random()*16),open:false};s.ref=null},'Проверить':s=>{s.custom.open=true;s.note=abs(s.p.l-s.custom.focus)<.5?'Фокус найден!':'Фокус на '+s.custom.focus+' см.'}}:{'Вплотную':{l:5},'Отодвинуть':{l:40}},
 value:(i,s)=>i===2&&!s.custom.open?'?':null,touch:(s,x,y,set)=>set({l:(x-225)/7}),note:'Параксиальная модель, входной пучок диаметром 12 см. Перетащи экран. Формула и замер открывают параметры линзы.'})
 function kPaint(k,p,v,t,s){
  const {line,path,dot,label}=k,X=225+p.l*7,Foc=225+7*v[2]
  line(28,166,611,166,muted,1)
  lens(k,225,166,112,ice,real?1:-1)
  for(const a of [-42,-21,0,21,42]){
   const y=166+a*(1-p.l/v[2])
   path([[26,166+a],[225,166+a],[X,y]],gold,2.4)
   if(p.b)path([[225,166+a],[Foc,166]],green,1.8,[6,6])
   dot(X,y,4,white)
  }
  if(s.custom.open){dot(Foc,166,6,green);label('F',Foc,145,green)}
  line(X,41,X,291,white,4)
  label('Экран',X,318,white,19)
 }
}
export const rays=[
 E(58,'Свет пикселя',{r:F('Красный',255,0,255),g:F('Зелёный',255,0,255),b:F('Синий',0,0,255),zoom:C('Пиксель','Смесь|Субпиксели')},'Отклик L, отн.|Отклик M, отн.|Отклик S, отн.',
 'L = (0,7R + 0,3G) / 255 ≈ @A|M = (0,2R + 0,8G) / 255 ≈ @B|S = B / 255 ≈ @C',
 p=>[(.7*p.r+.3*p.g)/255,(.2*p.r+.8*p.g)/255,p.b/255],
 ({box,label,line,bar},p,v)=>{
  label('Экран',157,33);label('Один цвет',455,33)
  const mix='rgb('+[p.r,p.g,p.b]+')'
  box(48,52,224,69,8,mix);box(352,52,224,69,8,'#ffff00')
  if(p.zoom)for(let i=0;i<3;i++)box(48+75*i,52,74,69,3,'rgb('+[i?0:p.r,i===1?p.g:0,i===2?p.b:0]+')')
  for(const a of [48,352])line(a,219,a+224,219,muted)
  for(const [x,h,c] of [[85,p.b,blue],[159,p.g,green],[228,p.r,red],[480,255,'#ffff00']])line(x,219,x,219-h*.3,c,7)
  for(let i=0;i<3;i++){label('LMS'[i],43,251+28*i,white,17);bar(62,239+28*i,200,v[i],[red,green,blue][i]);bar(360,239+28*i,200,[1,1,0][i],[red,green,blue][i])}
 },{buttons:{'Жёлтый':{r:255,g:255,b:0},'Белый':{r:255,g:255,b:255}},note:'Спектры показаны условными линиями. Отклики трёх каналов — упрощённая иллюстрация метамерии, без калибровки глаза и экрана. Оба образца выводит RGB-экран.'}),
 E(59,'Слепое пятно',{eye:C('Открыт глаз','Правый|Левый'),x:F('Положение метки',8,-24,24,.25,'°'),show:C('Схема сетчатки','Скрыть|Открыть')},'Угол, °|Метка видна, 1/0|Центр зоны, °',
 'Δθ = @x° − (@C°)|Модельная граница при abs(Δθ) = 2,5°',
 p=>[p.x,+sol(p),p.eye?-15:15],
 ({box,line,dot,label},p,v,t,s)=>{
  box(22,46,596,158,14,'#e4f0fe')
  line(309,125,331,125,dark,4);line(320,114,320,136,dark,4)
  if(v[1])dot(320+p.x*11,125,10,red)
  if(p.show){
   line(39,263,603,263,muted)
   box(320-v[2]*11-27.5,238,55,50,5,'#90466b')
   dot(320-p.x*11,264,9,gold);label('Проекция на сетчатке',320,316,white)
  }
  for(const x of s.custom.marks||[])line(320+x*11,187,320+x*11,218,green,4)
 },{buttons:{'Отметить край':s=>s.custom.marks=[...(s.custom.marks||[]).slice(-1),s.p.x]},touch:(s,x,y,set)=>set({x:(x-320)/11}),note:'Метка программно скрывается в условном диапазоне. Смотри на крест и веди пальцем по полю. Это демонстрация устройства глаза.'}),
 E(60,'Книга и доска',{d:F('До текста',2,.25,6,.25,'м'),a:F('Аккомодация',0,0,5,.05,'дптр'),l:F('Очки',0,-5,2,.25,'дптр')},'Фокус, мм|До сетчатки, мм|Смещение, мм',
 'b = [1000;62 + @a + (@l) − 1/@d] ≈ @A мм|Δ = b − 16,667 ≈ @C мм',
 p=>{const b=1000/(62+p.a+p.l-1/p.d);return [b,1000/60,b-1000/60]},
 (k,p,v)=>{
  const {ring,line,path,dot,g,label}=k
  ring(350,170,134,muted,4);line(483,77,483,260,green,4);lens(k,235,170,106)
  const x=235+248*v[0]/v[1]
  for(const h of [-75,-35,35,75])path([[100,170+h*(1-.12/p.d)],[235,170+h],[550,170+h*(1-315/(x-235))]],gold,2)
  dot(x,170,7,gold)
  label('Сетчатка',470,48,green);label('Ф',59,196,white,70)
  g.save();g.filter='blur('+min(10,abs(v[2])*4)+'px)';label('Ф',573,196,ice,65);g.restore()
  label(abs(v[2])<.025?'Резко':v[2]<0?'Перед сетчаткой':'За сетчаткой',306,317,ice)
 },{buttons:{'Книга':{d:.25},'Доска':{d:5},'Коррекция':{l:-2}},note:'Приведённый глаз с миопией 2 дптр. Аккомодация добавляет оптическую силу. Размытие буквы условное.'}),
 E(61,'Радуга в капле',{b:F('Высота входа',86,5,98,1,'%'),one:C('Спектр','Все цвета|Красный и фиолетовый')},'Красный, °|Фиолетовый, °|Разность, °',
 'i = arcsin (@b / 100)|r = arcsin (sin i / n)|θ = 4r − 2i',
 p=>{const a=drop(p.b/100,1.331).angle,b=drop(p.b/100,1.343).angle;return [a,b,a-b]},
 ({dot,ring,path,label},p)=>{
  dot(342,169,119,'#205077');ring(342,169,119,ice)
  const colors=[red,gold,'#ffff38',green,ice,blue,violet]
  colors.forEach((c,i)=>{if(!p.one||i===0||i===6)path(drop(p.b/100,1.331+.002*i).points,c,i===0?5:2)})
  label('К наблюдателю',120,297,white,17)
 },{touch:(s,x,y,set)=>set({b:100*(169-y)/119}),note:'Углы отсчитаны от обратного направления падающего света. Показаны два преломления и одно внутреннее отражение. Показатели воды от 1,331 до 1,343.'}),
 E(62,'Зеркало и пятно',{a:F('Поворот',5,-20,20,.5,'°')},'Зеркало, °|Изменение луча, °|Сдвиг, см',
 'Δβ = 2 · (@a°) = @B°|s = 100 tan Δβ ≈ @C см',
 p=>[p.a,2*p.a,100*tan(2*p.a*D)],
 ({line,path,arrow,ball,label},p,v)=>{
  const a=p.a*D
  line(320-157*cos(a),230+157*sin(a),320+157*cos(a),230-157*sin(a),white,9)
  path([[320,230],[320,45]],muted,2,[6,6])
  line(320,230,320-168*sin(a),230-168*cos(a),ice,3)
  arrow(167,77,320,230,gold)
  const P=u=>[320+211*cos(u-PI/4),230+211*sin(u-PI/4)]
  const X=P(-2*a)
  path([[320,230],P(0)],muted,2,[6,6]);arrow(320,230,...X,gold);ball(...X,8)
  label('Нормаль',159,295,ice);label('Поворот луча '+f(v[1])+'°',439,305,gold)
 },{buttons:{'Плюс 5°':s=>{s.p.a=min(20,s.p.a+5)},'Ноль':{a:0}},note:'Сдвиг измеряется на плоском экране в 1 м перпендикулярно исходному отражённому лучу. На рисунке показаны направления.'}),
 focus(63),focus(64),
 E(65,'Перископ',{a:F('Верхнее зеркало',45,30,60,1,'°'),b:F('Нижнее зеркало',45,30,60,1,'°'),eye:C('Ракурс','Разрез|Окуляр')},'Отклонение, °|Промах, см|В окуляре, 1/0',
 'Δ = 2(β − α) = @A°|x ≈ 20 tan(2α − 90°) ≈ @B см',
 p=>{const a=periscope(p);return [a.out,20*tan((2*p.a-90)*D),+a.ok]},
 ({space,label,ring,dot,arrow},p,v)=>{
  if(p.eye){ring(320,164,137,muted,10);dot(320,164,127,dark);if(v[2])arrow(318+v[0]*5,223,318+v[0]*5,90,green,13);else label('Луч не попал',320,166,gold);return}
  space(({rod,block})=>{
   block([210,225,0],80,200,62,'#435f80')
   rod([69,70,0],[320,70,0],3,gold)
   for(const [a,y] of [[p.a,70],[p.b,250]]){
    const o=block([320,y,0],112,7,48,ice);if(o)o.rotation.z=-a*D
   }
   const {x,y,hit,ey}=periscope(p);rod([320,70,0],hit?[x,y,0]:[320-12*v[1],310,0],3,gold)
   if(hit)rod([x,y,0],[557,ey,0],3,gold)
   block([557,250,0],9,70,44,green)
  })
 },{space:true,buttons:{'Выровнять':{a:45,b:45}},note:'Два плоских зеркала с перепадом 20 см. Промах измеряется на высоте центра второго зеркала. Для попадания нужны отражение от самого зеркала и выход в зелёное окно. Угол вычислен для двух отражений.'}),
 E(66,'Световод',{r:F('Радиус изгиба',6,2,20,.5,'см'),n:F('Оболочка',1.33,1,1.49,.01)},'Падение, °|Критический, °|Внутри, 1/0',
 'sin i = [R;R + 0,5]|iкр = arcsin [@n;1,5]|i ≈ @A°',
 p=>{const a=asin(p.r/(p.r+.5)),b=asin(p.n/1.5);return [a/D,b/D,+(a>b)]},
 ({ring,path,label,line},p,v)=>{
  const r=230,th=115/(p.r+.5),a=PI/2-v[0]*D
  ring(221,294,r-th,'#1b5872',2*th,-PI/2,0)
  for(const w of [0,2*th])ring(221,294,r-w,ice,3,-PI/2,0)
  const at=t=>[221+r*sin(t),294-r*cos(t)]
  const pts=[[34,294-r+th]]
  for(let i=a;i<=PI/2;i+=2*a){pts.push(at(i));if(!v[2]){const u=i-PI/2+asin(clamp(1.5*sin(v[0]*D)/p.n));const q=pts.at(-1);pts.push([q[0]+240*cos(u),q[1]+240*sin(u)]);break}}
  if(v[2]){const q=pts.at(-1),b=2*a*(pts.length-1);pts.push([q[0]+(294-q[1])/tan(b),294])}
  path(pts,gold,4);label(v[2]?'Свет удержан':'Утечка',159,240,v[2]?green:gold)
 },{note:'Сердцевина толщиной 1 см с n = 1,5. Луч входит по центру в изгиб на 90°. При утечке показано первое преломление.'}),
 E(67,'Карандаш в воде',{d:F('Погружение',10,3,14,.5,'см'),a:F('Угол в воздухе',45,5,75,1,'°'),n:F('Жидкость',1.33,1,1.55,.01)},'Глубина, см|Кажущаяся, см|Угол в воде, °',
 'β = arcsin (sin α / n) ≈ @C°|h′ = h [tan β;tan α] ≈ @B см',
 p=>{const b=asin(sin(p.a*D)/p.n);return [p.d,p.d*tan(b)/tan(p.a*D),b/D]},
 ({box,line,path,arrow,dot,label},p,v)=>{
  const y=139,d=p.d*11,x=252+d*tan(v[2]*D)
  box(39,y,563,181,4,'#164f74');line(39,y,602,y,ice)
  line(109,42,252,y+d,gold,10)
  const base=109+143*97/(97+d)
  line(base,y,252,y+v[1]*11,white,8)
  path([[252,y+d],[x,y],[x+160*sin(p.a*D),y-160*cos(p.a*D)]],green,3)
  path([[x,y],[252,y+v[1]*11]],white,2,[6,5]);dot(252,y+v[1]*11,6,white)
  label('Мнимый кончик',458,302,white,18)
 },{note:'Глубина по обратному продолжению одного луча до вертикали через кончик. Белым показан видимый фрагмент, жёлтым — реальный.'})
]
function sol(p){return abs(p.x-(p.eye?-15:15))>2.5}
