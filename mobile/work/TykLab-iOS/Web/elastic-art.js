import {model,assembly,gravity,layouts} from './elastic-model.js'
import {nice as f} from './motion-art.js'
const sun='#ffbb63',sky='#76deff',mint='#84eed0',white='#eff8ff',mid='#a8bfd8',ink='#09192c',rail='#54728e'
export function elasticArt(s,{g,box,line,text,dot,grad}){
 const {id,p,t}=s,m=model(s)
 g.lineCap='round';g.lineJoin='round'
 const dash=(x,y,u,v,col=rail)=>{g.setLineDash([6,7]);line(x,y,u,v,col,2);g.setLineDash([])}
 function coil(x,y,u,v,n=9,r=12,color=sky){
  g.save();g.translate(x,y);g.rotate(Math.atan2(v-y,u-x))
  const d=Math.hypot(u-x,v-y)
  line(0,0,6,0,mid,3);line(d-6,0,d,0,mid,3)
  for(let i=0;i<2*n;i++){
   const h=(d-12)/(2*n)
   line(6+i*h,i?r*(i%2?1:-1):0,6+(i+1)*h,i===2*n-1?0:r*(i%2?-1:1),i%2?color:'#6e91b1',3)
  }
  g.restore()
 }
 function cart(x,y,w,c,label){
  for(const side of [-1,1]){
   const u=x+w*.29*side
   dot(u,y-12,13,'#030d17');dot(u,y-12,9,rail);dot(u,y-12,4,white)
  }
  box(x-w/2,y-58,w,38,7,grad(0,y-58,0,y-20,white,c))
  box(x-w/2-3,y-26,w+6,10,5,c)
  text(label,x,y-33,ink,20)
 }
 function weight(x,y,w,c,label){
  box(x-w/2,y,w,34,7,grad(x,y,x+w/3,y+38,white,c))
  text(label,x,y+24,ink,19)
 }
 const card=(x,y,str,c=white,sz=20)=>text(str,x,y,c,sz,'left')
 if(id==='sensors'){
  const space=126/(m.span*p.speed),u=196+m.xa*space,v=279+m.xb*space
  card(19,31,'А  '+f(-m.f,1)+' Н',sun,22);text(f(1000*t,1)+' мс',320,31,white,20);text('Б  '+f(m.f,1)+' Н',551,31,sky,22,'right')
  line(20,157,620,157,rail,6)
  for(let j=25;j<621;j+=25)line(j,159,j,165,mid)
  cart(u-44,155,82,sun,f(p.a)+' кг');cart(v+44,155,82,sky,f(p.b)+' кг')
  coil(u,119,Math.min(v,u+83),119,6,8,mint)
  for(const [x,d,c] of [[u,-1,sun],[v,1,sky]]){
   box(x-5,98,10,33,3,c)
   if(m.f>.01){
    const y=76,end=x+d*(16+74*m.f/m.peak)
    line(x,y,end,y,c,5);line(end,y,end-10*d,y-7,c,4);line(end,y,end-10*d,y+7,c,4)
   }
  }
  card(25,198,'a А = '+f(m.aa,1)+' м/с²',sun);text('a Б = '+f(m.ab,1)+' м/с²',609,198,sky,20,'right')
  box(17,214,606,191,16,'#08182b')
  const X=j=>86+495*j,Y=(j,d)=>310+d*68*Math.sin(Math.PI*(j-.25)*2)
  for(let j=0;j<=4;j++)line(X(j/4),237,X(j/4),381,'#1c374f')
  line(86,310,584,310,rail);dash(X(.5),234,X(.5),385)
  card(28,243,'F, Н',mid,17);card(42,316,'0',mid,17);card(548,395,'t, мс',mid,16)
  for(const [d,c] of [[1,sun],[-1,sky]]){
   for(let j=0;j<100;j++){
    const a=j/100,b=(j+1)/100
    const y=k=>k<.25||k>.75?310:Y(k,d)
    g.globalAlpha=b<=t/m.end+.00001?1:.27;line(X(a),y(a),X(b),y(b),c,3)
   }
   g.globalAlpha=1
   dot(X(t/m.end),310+d*68*m.f/m.peak,6,c)
  }
  line(X(t/m.end),232,X(t/m.end),382,white,1.5)
  card(94,247,'Б',sky,18);card(94,383,'А',sun,18)
  text(f(m.span*1000,1),X(.5),398,mid,16)
 }else if(id==='springs'){
  for(let j=0;j<3;j++){
   const a=assembly({...p,layout:j}),x=112+208*j,c=[sun,sky,mint][j],base=j===1?184:119
   const bottom=base+203*a.x
   box(x-98,12,196,395,17,j===p.layout?'#23425b':'#0c2036')
   if(j===p.layout){g.strokeStyle=c;g.lineWidth=2;g.stroke()}
   text(layouts[j],x,46,c,22)
   box(x-68,60,136,9,4,rail)
   dash(x-81,base,x+81,base)
   if(j===1){
    const h=(69+bottom)/2
    coil(x,69,x,h,6,13,c);dot(x,h,5,white);coil(x,h,x,bottom,6,13,c)
   }else for(const d of j===2?[-32,32]:[0])coil(x+d,69,x+d,bottom,6,13,c)
   line(x-42,bottom,x+42,bottom,white,4)
   line(x,bottom,x,bottom+9,white,3)
   weight(x,bottom+9,95,c,p.mass+' г')
   line(x+70,base,x+70,bottom,c,3);for(const y of [base,bottom])line(x+64,y,x+76,y,c,2)
   text(f(100*a.x)+' см',x,371,c,23);text(f(a.K)+' Н/м',x,396,mid,18)
  }
 }else if(id==='launcher'){
  const end=186-22*m.x*100
  // The drawing magnifies travel in centimetres.
  const X=186-22*p.cm+2200*m.travel
  card(23,34,'Сжатие  '+f(m.x*100)+' см',sun,21);text('Скорость  '+f(m.v)+' м/с',551,34,sky,21,'right')
  line(20,142,616,142,rail,5);box(21,62,15,80,5,rail)
  dash(186,54,186,149);coil(36,101,end,101,8,13,sun)
  cart(X+44,140,84,sky,p.mass+' г')
  box(16,162,315,239,14,ink)
  const gx=cm=>69+cm*46,gy=force=>353-force*15
  card(34,193,'F, Н',mid,17)
  for(let i=0;i<=5;i++){line(gx(i),205,gx(i),353,'#1e3952');text(i,gx(i),376,mid,16)}
  line(69,353,300,353,mid);line(69,204,69,353,mid)
  for(const [cm,c] of [[4,sky],[2,sun],[p.cm,mint]]){
   g.beginPath();g.moveTo(69,353);g.lineTo(gx(cm),gy(p.k*cm/100));g.lineTo(gx(cm),353);g.closePath()
   g.fillStyle=c+'38';g.fill();g.strokeStyle=c;g.lineWidth=2;g.stroke()
  }
  dot(gx(m.x*100),gy(m.force),6,white)
  card(246,396,'x, см',mid,15);card(81,198,'F₀ = '+f(p.k*p.cm/100)+' Н',white,18)
  for(const [j,label,value,c] of [[0,'Пружина',m.U,sun],[1,'Тележка',m.kinetic,sky]]){
   const y=195+j*67
   card(355,y,label,c);text(f(1000*value,1)+' мДж',614,y,c,19,'right')
   box(355,y+13,259,13,6,'#213d55')
   if(value>1e-8)box(355,y+13,259*value/m.E,13,6,c)
  }
  card(355,340,'2 см   '+f(.2*p.k)+' мДж',sun,21)
  card(355,381,'4 см   '+f(.8*p.k)+' мДж',sky,21)
 }else{
  const length=108+68*p.length,Y=174+(p.mass/1000*gravity/p.k)*83+28*m.ys
  const x=475+length*Math.sin(m.theta),y=81+length*Math.cos(m.theta)
  for(const [u,label,c] of [[165,'Пружина',sun],[475,'Нить',sky]]){
   box(u-145,14,290,392,17,'#0b2035');text(label,u,48,c,23)
   box(u-100,69,200,11,5,rail)
  }
  coil(165,80,165,Y,12,21,sun);weight(165,Y,101,sun,p.mass+' г')
  dash(475,80,475,282);line(475,80,x,y,white,3);dot(475,80,6,mid)
  dot(x,y,p.mass===250?20:29,sky);dot(x-6,y-8,6,white)
  for(const [u,a,n,c] of [[165,m.ts,m.cs,sun],[475,m.tp,m.cp,sky]]){
   text(f(a,3)+' с',u,330,c,27);text(n+' из 10',u,361,mid,20)
   for(let i=0;i<10;i++)box(u-115+23*i,377,18,8,4,i<n?c:'#294259')
  }
 }
}
