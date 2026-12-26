import {model} from './throws-model.js'
import {space} from './throws-space.js'
import {nice as f} from './motion-art.js'
const sun='#ffb357',sky='#66dfff',mint='#84eed0',white='#eff8ff',mid='#a8bfd9',night='#08182a'
export function throwsArt(s,kit){
 const {g,box,line,text,dot,grad}=kit,{id,p,t}=s,m=model(s)
 if(id==='pool'||id==='cradle')return space(s,m,kit)
 function path(pts,col,width=3,dash=[]){
  g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
  g.lineWidth=width;g.lineJoin='round';g.setLineDash(dash);g.strokeStyle=col;g.stroke();g.setLineDash([])
 }
 const points=(end,func)=>Array.from({length:85},(_,i)=>func(i*end/84))
 function ball(x,y,c,size=10){
  dot(x+1,y+2,size+1,night);dot(x,y,size,grad(x-5,y-7,x+5,y+7,white,c));dot(x-3,y-3,2,white)
 }
 function ground(y,max,x0,w){
  box(x0,y,w,8,4,'#508393')
  for(let i=0;i<=max;i+=max/5){
   const x=x0+w*i/max
   line(x,y,x,y+12,mid);text(i,x,y+32,mid,17)
  }
  text('м',Math.min(620,x0+w+30),y+32,mid,16)
 }
 function launcher(x,y,angle){
  line(x,y,x+44*Math.cos(angle),y-44*Math.sin(angle),'#81a6c4',14)
  dot(x,y,14,'#54779b');dot(x,y,6,white)
 }
 if(id==='arcs'){
  const base=306,X=x=>50+x*9,Y=y=>base-y*8.15
  ground(base,60,50,540)
  for(const [a,col,label,x] of [[m.A,sun,'А',20],[m.B,sky,'Б',322]]){
   const pt=u=>{const [x,y]=a.at(u);return [X(x),Y(y)]}
   const r=Math.min(a.time,t)
   path(points(a.time,pt),col,2,[5,6]);path(points(r,pt),col,4)
   const hit=X(a.range)
   line(hit,base,hit,base-23,col,3)
   box(x,353,288,56,11,night)
   text(label+'   '+f(a.range,2)+' м  ·  '+f(a.time,2)+' с',x+144,389,col,21)
   ball(...pt(r),col)
  }
  text('А  '+p.a+'°',25,37,sun,24,'left');text('Б  '+p.b+'°',145,37,sky,24,'left')
  text(f(t,2)+' с',552,37,white,22,'right')
  if(!t)launcher(50,base,p.a*Math.PI/180)
  return
 }
 if(id==='target'){
  const scale=Math.min(38,242/Math.max(p.height,m.vy*m.cross)),X=x=>120+scale*x,Y=y=>318-y*scale
  ground(318,10,120,10*scale)
  g.save();g.beginPath();g.rect(0,51,640,302);g.clip()
  const pt=u=>[X(m.vx*u),Y(m.vy*u-m.g*u*u/2)]
  path([[X(0),Y(0)],[X(10),Y(p.height)]],mid,2,[7,7])
  if(!p.zero){
   path([[X(0),Y(0)],[X(m.x),Y(m.vy*t)]],sky,2,[5,6])
   dot(X(10),Y(p.height),13,'#6ce2fc55');line(X(10),Y(p.height),X(10),Y(m.h),mid,2)
  }
  const cx=X(10),cy=Y(m.h)
  for(const [r,c] of [[19,'#ff7468'],[13,white],[7,'#eb5655']])dot(cx,cy,r,c)
  line(cx-26,cy,cx+26,cy,white);line(cx,cy-26,cx,cy+26,white)
  const guide=10
  path([[X(0),Y(0)],[X(guide),Y(m.vy*guide/m.vx)]],sun,2,[4,8])
  path(points(t,pt),sun,4)
  launcher(X(0),Y(0),Math.atan2(m.vy,m.vx));ball(...pt(t),sun)
  g.restore()
  text(f(m.angle,1)+'°   ·   '+f(p.speed)+' м/с',24,39,sun,23,'left')
  text(p.zero?'Без тяжести':'Земля',547,39,sky,23,'right')
  box(14,364,612,46,10,night)
  text(f(t,3)+' с',32,395,white,22,'left');text('Снижение обоих  '+f(m.drop,2)+' м',603,395,mint,21,'right')
  return
 }
 const X=v=>49+17*(v-10),Y=n=>345-139*n/Math.max(1,...m.bins)
 text(m.n+' бросков',23,35,sky,24,'left')
 text(s.hidden?'Загадка':'Угол 35°',548,35,sun,22,'right')
 for(const e of m.entries){
  const pt=t=>{const [x,y]=e.at(t);return [44+x*13.9,158-y*9.5]}
  path(points(e.time,pt),m.n<10?'#69dcffba':'#69dcff2c',1.8)
  dot(...pt(e.time),3,sun)
 }
 line(40,162,610,162,mid,2)
 box(13,177,614,229,14,night)
 for(let i=0;i<=32;i+=4){line(X(10+i),216,X(10+i),345,'#233c55',1);text(10+i,X(10+i),366,mid,16)}
 for(let i=0;i<32;i++){
  const n=m.bins[i],x=X(10+i)
  if(n)box(x+1,Y(n),15,345-Y(n),3,grad(x,Y(n),x,346,sky,'#217bb3'))
 }
 text('Число',26,202,mid,16,'left');text(Math.max(...m.bins),32,222,mid,17);line(49,206,561,206,'#92c4d533',1)
 text('м',612,367,mid,17)
 path([[X(m.reference),197],[X(m.reference),346]],mint,3,[4,5])
 line(X(m.mean),198,X(m.mean),346,sun,3)
 text('Среднее  '+f(m.mean)+' м',28,395,sun,20,'left')
 text('σ = '+f(m.sigma)+' м',600,395,sky,20,'right')
}
