import {exhibit as E,field as F,choice as C,sin,cos,tan,asin,acos,atan,atan2,PI,sqrt,abs,hypot,min,max,round,floor,exp,log,pow,tau,D,G,clamp,range,gold,ice,green,red,white,muted,dark,violet,blue,fmt as f} from './exhibit.js'

// Incoherent circular-aperture intensity near the diffraction maximum.
// x is measured in first-zero radii. Evaluate J1 by its convergent series.
function airy(x){
 const z=abs(x)*3.831706
 if(z>19)return 0
 let term=1,sum=1
 for(let k=1;k<=34;k++){term*=-z*z/(4*k*(k+1));sum+=term}
 return sum*sum
}
function pair(n){
 const micro=n===72
 return E(n,micro?'Детали клетки':'Двойная звезда',
 {dist:micro?F('Между точками',.55,.2,1.5,.05,'мкм'):F('Разделение',1.8,.5,4,.1,'″'),
  a:micro?F('Числовая апертура',.5,.2,1.3,.05):F('Диаметр',60,40,240,5,'мм'),
  z:F('Увеличение',100,40,180,10,'×'),l:F('Длина волны',550,400,700,10,'нм')},
 (micro?'Предел, мкм|Расстояние, мкм':'Предел, ″|Угол, ″')+'|Разрешены, 1/0',
 micro?'d ≈ [0,61 λ;NA] ≈ [0,61 · @l;1000 · @a] ≈ @A мкм':'θ ≈ [1,22 λ;D] рад|θ ≈ [0,25164 · @l;@a] ≈ @A″',
 p=>{const r=(micro?.00061:.25164)*p.l/p.a;return [r,p.dist,+(p.dist>=r)]},
 ({g,box,label,graph,line},p,v)=>{
  const scale=p.z*(micro?.94:.38),r=v[0]*scale,x=p.dist*scale/2
  box(32,14,562,181,20,'#030915')
  g.save();g.beginPath();g.rect(33,16,560,178);g.clip();g.globalCompositeOperation='lighter'
  for(const a of [-x,x]){
   const c=g.createRadialGradient(315+a,104,0,315+a,104,2*r)
   for(let i=0;i<=60;i++)c.addColorStop(i/60,'rgba(163,218,255,'+clamp(.88*airy(i/30))+')')
   g.fillStyle=c;g.fillRect(32,14,562,181)
  }
  g.restore()
  graph(u=>airy(((u-.5)*562+x)/r)+airy(((u-.5)*562-x)/r),0,2,32,211,562,80,ice,280)
  line(315,212,315,291,muted,1)
  label(v[2]?'Порог Релея пройден':'Ближе предела Релея',315,318,v[2]?green:gold)
 },{buttons:{'Увеличить':{z:170},'Открыть':{a:micro?1.2:200}},note:'Два одинаковых некогерентных источника. Внизу профиль суммы интенсивностей. Критерий Релея — ориентир различимости. Боковые кольца вдали от центра обрезаны.'})
}
function corner(p){
 const point=[.82,.81,.76],d=[-1,-p.a,-p.b],pts=[point],signs=[...d],axes=[]
 for(let i=0;i<p.n;i++){
  const start=pts.at(-1),time=min(...signs.map((v,j)=>v<0?-start[j]/v:Infinity))
  const next=signs.map((v,j)=>start[j]+v*time)
  if(next.some(x=>x>1.3))break
  const j=next.findIndex((v,j)=>abs(v)<1e-8&&signs[j]<0)
  next[j]=0;pts.push(next);signs[j]*=-1;axes.push(j)
 }
 pts.push(pts.at(-1).map((v,j)=>v+signs[j]*.5))
 const angle=acos(clamp(signs.reduce((x,v,j)=>x+d[j]*v,0)/hypot(...d)**2,-1,1))/D
 return {pts,axes,out:[angle,axes.length,signs[0],signs[1],signs[2]]}
}
function cloak(p){
 const a=20,b=5,gap=2*b*(a+b)/(a-b),d=gap*p.g/100
 const paths=range(21,i=>{
  let y=(i-10)*.6,m=p.a*D,x=0
  const start=y,points=[[x,y]]
  for(const [f,l] of [[a,25],[b,d/2],[Infinity,d/2],[b,25],[a,0]]){
   m-=y/f;x+=l;y+=l*m;points.push([x,y])
  }
  const hit=abs(points[2][1]-p.y)<1.1,clip=points.some(([x,y])=>abs(y)>6.01)
  return {hit,clip,points,shift:y-start-x*p.a*D}
 })
 return {paths,d,out:[paths.filter(a=>a.hit).length,paths.filter(a=>!a.clip&&!a.hit).length,d,paths.at(-1).shift]}
}
export const images=[
 E(68,'Половина линзы',{cover:F('Закрытая ширина',50,0,100,5,'%'),source:C('Пучки','Оба|Верх|Низ')},'Поток, %|Высота, см|Закрыто, %',
 'Φ / Φ₀ = 1 − [@cover;100]|Относительный поток @A %',
 p=>[100-p.cover,4,p.cover],
 ({line,path,box,arrow,g,label},p,v)=>{
  line(29,162,610,162,muted);line(318,54,318,270,ice,10)
  const edge=54+p.cover*2.16
  for(const i of [-1,1])if(!p.source||p.source===1&&i<0||p.source===2&&i>0){
   for(let h=60;h<=270;h+=11)if(h>=edge)path([[76,162+i*56],[318,h],[560,162-i*56]],i<0?gold:ice,1.4)
  }
  arrow(76,218,76,106,green,7)
  box(304,54,28,max(0,edge-54),4,'#74859a')
  g.save();g.globalAlpha=v[0]/100;arrow(560,106,560,218,green,8);g.restore()
  label('Объект',86,295);label('Экран',543,295)
 },{touch:(s,x,y,set)=>set({cover:(y-54)/2.16}),note:'Равномерное освещение прямоугольной апертуры. При полном закрытии света нет, высота указана для геометрического изображения.'}),
 E(69,'Резкий плакат',{b:F('До экрана',60,30,90,5,'см'),a:F('До слайда',12,11,16,.1,'см')},'Масштаб, ×|Фокус на, см|Расфокус, см',
 '[1;F] = [1;a] + [1;b]|b = [10a;a − 10] ≈ @B см|Масштаб на экране = [@b;@a] ≈ @A',
 p=>[p.b/p.a,10*p.a/(p.a-10),p.b-10*p.a/(p.a-10)],
 ({line,path,label,g},p,v)=>{
  const X=167+p.b*4.45,H=16*v[0],Y=167-4.45*p.a
  line(167,45,167,284,ice,6);line(X,29,X,302,muted,4)
  for(const h of [-51,0,51])path([[Y,146],[167,162+h],[X,162+H+h*(1-p.b/v[1])]],gold,2)
  label('Р',Y-16,162,white,33)
  g.save();g.translate(X,161);g.rotate(PI);g.filter='blur('+min(10,abs(v[2])*.34)+'px)';label('Р',0,H*.5,green,H*1.6);g.restore()
  label(abs(v[2])<1?'В фокусе':'Сдвинь объектив',299,314,white)
 },{buttons:{'Навести резкость':(s,set)=>{s.p.a=10*s.p.b/(s.p.b-10)}},note:'Фокусное расстояние 10 см. Расфокус — разность между положением экрана и резким изображением. Автонастройка точнее шага ползунка.'}),
 E(70,'Две стороны ложки',{d:F('До лица',16,3,35,1,'см'),side:C('Сторона','Вогнутая|Выпуклая')},'Фокус, см|Изображение, см|Увеличение, ×',
 p=>p.d===10&&!p.side?'d = F, выходящие лучи параллельны':'b = [Fd;d − F] ≈ @B см|Γ = − [b;d] ≈ @C',
 p=>{const a=p.side?-10:10,b=p.d===a?0:a*p.d/(p.d-a);return [a,b,-b/p.d]},
 ({dot,ring,line,label,g},p,v)=>{
  function face(x,y,r,inverted,c){
   g.save();g.translate(x,y);if(inverted)g.rotate(PI)
   dot(0,0,r,c);for(const d of [-1,1])dot(d*r*.33,-r*.22,r*.09,dark)
   ring(0,0,r*.56,dark,3,.3,PI-.3);g.restore()
  }
  face(122,151,43,false,gold)
  const side=p.side?1:-1
  ring(308+side*185,157,185,ice,7,side>0?PI-.6:-.6,side>0?PI+.6:.6)
  if(v[1])face(485,152,min(99,43*abs(v[2])),v[2]<0,green)
  label(v[1]?(v[2]<0?'Перевёрнутое':'Прямое'):'На бесконечности',483,292,green)
  label('Предмет',116,292,gold)
 },{value:(i,s,m)=>!m.out[1]&&i?'∞':null,buttons:{'Внутри':{d:6,side:0},'Снаружи':{d:20,side:0}},note:'Сферическое зеркало, малые углы. Слева предмет, справа отдельное окно изображения с ограничением масштаба. При d = F конечного изображения нет, в таблице для b и Γ записан 0 как признак отсутствия.'}),
 E(71,'Призмы бинокля',{n:F('Число призм',2,0,2),step:F('Показать отражения',4,0,4)},'Отражений|Ось вверх|Ось вправо',
 'Две призмы дают четыре отражения|Число показанных отражений = @A',
 p=>{const i=min(p.n*2,p.step);return [i,i>=2?1:-1,i>=4?1:-1]},
 ({space,arrow,label},p,v)=>{
  const q=[[57,83,0],[370,83,0],[370,229,0],[190,229,0],[190,229,110],[430,229,110]]
  space(({rod,block})=>{
   for(let i=1;i<=p.n*2;i++){
    const o=block(q[i],i>2?72:64,i>2?49:6,i>2?7:53,ice,.65)
    if(o){if(i>2)o.rotation.y=i===3?PI/4:-PI/4;else o.rotation.z=i===1?-PI/4:PI/4}
   }
   for(let i=0;i<=v[0];i++)rod(q[i],i===p.n*2&&i<4?[i===2?54:430,q[i][1],q[i][2]]:q[i+1],3,gold)
  })
  const x=530,y=162
  arrow(x,y+47*v[1],x,y-47*v[1],green,7);arrow(x,y,x+42*v[2],y,ice,5)
  label('Метка',529,254,white);label('Отражение '+v[0],221,302,muted)
 },{space:true,tilt:.28,az:-.25,note:'Схема развёртки Порро показывает ход центрального луча. Ориентация метки обновляется после каждой полной пары отражений. Объектив даёт перевёрнутое изображение.'}),
 pair(72),pair(73),
 E(74,'Колесо в кадре',{n:F('Спицы',8,3,16),w:F('Обороты в секунду',2.8,.1,8,.1,'Гц'),fps:F('Частота съёмки',24,8,60,1,'кадр/с'),ex:F('Выдержка от кадра',20,0,100,5,'%'),mark:C('Одна спица','Как все|Цветная')},'Истинная, Гц|В кадре, Гц|Кадр',
 'fвид = f − k [ν;N]|k = round ( [fN;ν] )|fвид ≈ @B Гц',
 (p,t)=>{const n=p.mark?1:p.n;return [p.w,p.w-round(p.w*n/p.fps)*p.fps/n,floor(t*p.fps+1e-8)]},
 ({g,ring,line,dot,label},p,v,t)=>{
  for(let i=0;i<2;i++){
   const x=167+i*300,y=149
   ring(x,y,104,muted,8);dot(x,y,13,gold)
   g.save()
   const samples=i&&p.ex?15:1
   g.globalAlpha=1/sqrt(samples)
   for(let j=0;j<samples;j++)for(let n=0;n<p.n;n++){
    const a=tau*(p.w*(i?(v[2]+j/samples*p.ex/100)/p.fps:t)+n/p.n)
    line(x,y,x+102*sin(a),y-102*cos(a),p.mark&&!n?red:ice,5)
   }
   g.restore();label(i?'По кадрам':'Непрерывно',x,295)
  }
 },{end:3,rate:.24,buttons:{'−1 кадр':(s,set,go)=>go((floor(s.t*s.p.fps+1e-8)-1)/s.p.fps),'+1 кадр':(s,set,go)=>go((floor(s.t*s.p.fps+1e-8)+1)/s.p.fps)},note:'Выбираем ближайшее положение похожей спицы. Минус у видимой частоты означает обратное вращение.'}),
 E(75,'Уголковый отражатель',{n:F('Зеркала',3,1,3),a:F('Направление по y',.66,.35,1.2,.01),b:F('Направление по z',1.12,.4,1.3,.01)},'Разворот, °|Отражений|Компонента x|Компонента y|Компонента z',
 'v⃗вх = (−1, −@a, −@b)|v⃗вых = (@C, @D, @E)',
 corner,({space,label},p,v,t,s,m)=>{
  const P=([x,y,z])=>[245+x*173,270-y*171,-116+z*168]
  space(({rod,block,sphere})=>{
   const sizes=[220,220,220]
   for(const axis of m.axes){
    const c=[.65,.65,.65],size=sizes.slice();size[axis]=3;c[axis]=0
    block(P(c),...size,ice,.29)
   }
   for(let i=1;i<m.pts.length;i++){
    rod(P(m.pts[i-1]),P(m.pts[i]),4,i===1?gold:green);sphere(P(m.pts[i-1]),7,white)
   }
  })
  label('Выход  ('+v.slice(2).map(a=>f(a,2)).join('  ')+')',321,313,green,18,390)
 },{space:true,az:.55,tilt:.29,note:'Идеальные взаимно перпендикулярные зеркала. При каждом отражении меняется знак нормальной компоненты. Вне апертуры луч может пройти меньше трёх граней.'}),
 E(76,'Плащ из линз',{g:F('Средний промежуток',100,60,140,5,'%'),y:F('Высота преграды',3,-5,5,.25,'см'),a:F('Угол взгляда',0,-7,7,.25,'°')},'На преграде|Прошло лучей|Между линзами, см|Сдвиг крайнего, см',
 'f₁ = 20 см, f₂ = 5 см|d = [2f₂ (f₁ + f₂);f₁ − f₂] ≈ 16,67 см|Промежуток = @C см',
 cloak,({space,label},p,v,t,s,m)=>{
  const X=x=>55+x*7.25
  space(({rod,block})=>{
   for(const x of [0,25,25+m.d,50+m.d])rod([X(x),67,0],[X(x),261,0],7,ice)
   block([X(25+m.d/2),164-16*p.y,0],12,35,48,red)
   for(const {points,hit,clip} of m.paths){
    const P=([x,y])=>[X(x),164-16*y,0]
    for(let i=1;i<(hit?3:5);i++){rod(P(points[i-1]),P(points[i]),1,clip?muted:hit?gold:green);if(abs(points[i][1])>6)break}
   }
  })
  label(v[0]?'Есть тень':v[1]===21?'Пучок обходит предмет':'Края пучка отсечены',320,314,green)
 },{space:true,tilt:.1,buttons:{'Настроить':{g:100,a:0,y:3},'В ось':{y:0}},note:'Четыре тонкие линзы, 21 параксиальный луч в одном сечении. Нужны одновременно свободный путь и верные расстояния. Сплошная невидимость во всех направлениях невозможна.'})
]
