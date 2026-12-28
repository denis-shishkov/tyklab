// Distances in the public controls are in cm unless otherwise marked. Angles in degrees.
export const rad=Math.PI/180
export const fmt=(n,d=2)=>Number(n.toFixed(d)).toString().replace('.',',').replace('-','−')
export const signed=(n,d)=> (n>0?'+':'')+fmt(n,d)
export const power=F=>100/F
export const imageAt=(F,u)=>u===F?Infinity:F*u/(u-F)
export function bend(angle,n1,n2){
 const k=n1*Math.sin(angle*rad)/n2
 return k>1+1e-12?null:Math.asin(Math.min(1,k))/rad
}
export function shadow(h,d){
 // Lamp and obstruction heights, source at x=0, screen at 60 cm.
 const m=60/d,outer=5*m+h/2*(m-1),core=5*m-h/2*(m-1)
 return {outer,core,umbra:2*Math.max(0,core),partial:outer-Math.max(0,core)}
}
export function relay(a,b,x0=150,y0=56,drop=126,length=49,sensor=354,aperture=8){
 // y points down. Intersect the first reflected ray with the finite second mirror.
 const i=2*a*rad,t=drop*Math.cos(b*rad)/Math.sin(i-b*rad)
 const x=x0+t*Math.cos(i),y=y0+t*Math.sin(i),out=2*(b-a)
 const hit=Math.hypot(x-x0,y-y0-drop)<=length
 const ey=y+(sensor-x)*Math.tan(out*rad)
 return {x,y,hit,out,ey,ok:hit&&Math.abs(ey-y0-drop)<=aperture}
}
const range=(key,title,min,max,step,v,unit=' см')=>({key,title,min,max,step,v,unit})
const select=(key,title,options,v=0)=>({key,title,options,v})
const angle=(v=30,max=75)=>range('a','Угол падения',0,max,1,v,'°')
const lens=[select('type','Форма',['Собирающая','Рассеивающая']),range('R','Радиус кривизны',10,50,5,40)]
export const panels={
 b45:[select('on','Лампа',['Выключена','Включена'],1),range('y','Высота щели',0,20,1,16),select('wall','Карточка',['На месте','Убрана'])],
 b46:[range('h','Высота лампы',0,12,1,4),range('d','От лампы до мяча',20,45,5,30)],
 b41:[select('path','До цели',['Луна','Спутник','Солнце']),select('echo','Сигнал',['Туда','Туда и обратно']),range('time','Ход сигнала',0,100,1,0,' %')],
 b47:[angle(30,60),range('d','Высота над зеркалом',5,20,1,12)],
 b48:[angle(45),select('water','На пути луча',['Вода','Стекло','Воздух'])],
 z22:[angle(35,80),select('solid','В воздух из…',['Стекла','Воды'])],
 b49:lens,l7:[select('sample','Образец',['Линза А','Линза Б','Линза В']),range('v','Метка на линейке',-50,50,5,10)],
 b50:[range('u','До предмета',5,40,1,30),range('v','До экрана',5,40,1,20)],
 eye:[select('mode','Глаз',['Близорукость','Норма','Дальнозоркость']),range('g','Очки',-5,5,.5,0,' дптр'),select('near','Текст',['Вдали','В 25 см']),range('acc','Усилие хрусталика',0,6,.5,0,' дптр')],
 b55:[range('a','Верхнее зеркало',35,55,1,41,'°'),range('b','Нижнее зеркало',35,55,1,48,'°')],
 z23:[select('target','Объект',['Пейзаж','Цветок','Бабочка']),range('v','Объектив → матрица',50,100,1,60,' мм'),select('ap','Отверстие',['Широкое','Узкое'])]
}
export function initial(id){return Object.fromEntries(panels[id].map(c=>[c.key,c.v]))}
export function solve(id,s){
 switch(id){
 case 'b45':return {pass:!!s.on&&Math.abs(s.y-10)<=1,seen:!!s.on&&Math.abs(s.y-10)<=1&&!s.wall}
 case 'b46':return shadow(s.h,s.d)
 case 'b41':{
  const dist=[384400,36000,149600000][s.path],total=dist*(1+s.echo)/300000
  return {dist,total,elapsed:total*s.time/100,travel:s.time*(1+s.echo)/100}
 }
 case 'b47':return {gap:2*s.d,angle:s.a*2}
 case 'b48':case 'z22':{
  const ni=id==='b48'?1:[1.5,4/3][s.solid],nt=id==='b48'?[4/3,1.5,1][s.water]:1
  const b=bend(s.a,ni,nt)
  return {ni,nt,b,limit:ni>nt?Math.asin(nt/ni)/rad:null}
 }
 case 'b49':case 'l7':{
  const F=id==='l7'?[50,25,-20][s.sample]:s.R*(s.type?-1:1)
  return {F,D:power(F)}
 }
 case 'b50':{
  const v=imageAt(10,s.u)
  return {v,m:-v/s.u,sharp:Math.abs(v-s.v)<.001,blur:Math.abs(1-s.v/v)}
 }
 case 'eye':{
  const base=[53,50,48][s.mode],p=base+s.g+s.acc-s.near*4
  return {base,p,v:1000/p,blur:4*Math.abs(1-p/50),sharp:p===50}
 }
 case 'b55':return relay(s.a,s.b)
 case 'z23':{
  const u=[Infinity,300,100][s.target],v=s.target?imageAt(50,u):50
  return {u,v,blur:(s.ap?5:15)*Math.abs(1-s.v/v),sharp:s.v===v}
 }
 }
}
