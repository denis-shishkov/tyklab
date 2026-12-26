import {illustrateLab} from './exhibit-art.js'
import {labById} from './exhibits.js'
import {throwsArt} from './throws-art.js'
import {flightArt} from './flight-art.js'
import {elasticArt} from './elastic-art.js'
import {illustrate} from './motion-art.js'
import {motion,paper} from './school-model.js'
export const fmt=n=>String(+n.toFixed(4)).replace('.',',')
const gold='#ffbb63',ice='#6ce2fc',mint='#84eed0',white='#eff8ff',mid='#92b1cb'
export function paintSchool(id,s,c){
 const dpr=Math.min(devicePixelRatio||1,3),width=Math.max(360,c.parentElement.clientWidth)
 const w=Math.round(width*dpr),h=Math.round(w*420/640)
 if(c.width!==w||c.height!==h){c.width=w;c.height=h}
 const g=c.getContext('2d')
 g.setTransform(w/640,0,0,h/420,0,0)
 const box=(x,y,w,h,r,fill)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill()}
 const dot=(x,y,r,col)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=col;g.fill()}
 const line=(x,y,a,b,col,l=2)=>{g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=col;g.lineWidth=l;g.stroke()}
 const text=(v,x,y,col=white,sz=20,align='center')=>{g.fillStyle=col;g.font='720 '+sz+'px Manrope,system-ui';g.textAlign=align;g.fillText(String(v),x,y)}
 const grad=(x,y,u,v,a,b)=>{const p=g.createLinearGradient(x,y,u,v);p.addColorStop(0,a);p.addColorStop(1,b);return p}
 g.fillStyle=grad(0,0,560,420,'#112941','#091325');g.fillRect(0,0,640,420)
 for(let x=10;x<640;x+=20)for(let y=10;y<420;y+=20)dot(x,y,1,'#2b4259')
 if(labById.has(id))return illustrateLab(labById.get(id),s,{g,box,line,text,dot,grad})
 if(['arcs','target','spread','pool','cradle'].includes(id))return throwsArt(s,{g,box,line,text,dot,grad})
 if(['chaos','film','chute'].includes(id))return flightArt(s,{g,box,line,text,dot,grad})
 if(['sensors','springs','launcher','clocks'].includes(id))return elasticArt(s,{g,box,line,text,dot,grad})
 if(!['scale','stack','robot'].includes(id))return illustrate(id,s,{g,box,line,text,dot,grad})
 if(id==='scale'){
  text('ДЛИНА',28,40,mid,18,'left');text((s.right-s.left)+' мм',28,86,white,42,'left')
  const x=v=>50+v*9
  box(x(11),132,37*9,88,16,'#050d18');box(x(11),122,37*9,87,16,grad(0,122,0,209,'#ffb9b1','#ed777d'))
  box(x(11)+2,122,37*9-4,69,15,'#ffcac0')
  box(226,115,176,98,6,'#204f8d');box(226,115,176,78,6,grad(226,115,396,192,'#3692cb','#265184'))
  for(let i=0;i<5;i++)line(245+i*6,127,245+i*6,181,'#6accef',2)
  text('ТЫК ЛАБ',331,162,white,22)
  box(24,240,592,96,12,grad(0,240,0,336,'#e1f3ff','#98cbe2'))
  for(let i=0;i<=60;i+=s.step){
   const big=i%10===0
   line(x(i),240,x(i),big?283:i%5===0?272:258,'#163752',big?3:2)
   if(big&&(!s.blind||i===0||i===60))text(i,x(i),315,'#173952',23)
  }
  for(const [side,color] of [['left',ice],['right',gold]]){
   const v=s[side],u=x(v)
   line(u,105,u,340,'#0c1826',6);line(u,105,u,340,color,3)
   dot(u,107,9,color);box(u-34,339,68,54,18,color)
   text(s.blind?'↔':v,u,374,'#0d1e34',25)
  }
  if(s.zoom){
   box(207,15,327,82,17,'#203d56')
   for(let j=0;j<=10;j+=s.step){const u=234+j*27;line(u,27,u,j===0||j===10?58:45,j===0||j===10?gold:ice,3)}
   if(!s.blind)for(let j of [0,10])text(j,234+j*27,82,white,19)
   else text('10 мм',369,81,white,19)
  }else text('шкала в мм',360,60,mid,20)
 }else if(id==='stack'){
  const {h,N,d,error}=paper(s),H=N*s.thickness*23,base=348
  text('ТОЛЩИНА ЛИСТА',28,40,mid,18,'left');text(fmt(d)+' ± '+fmt(error)+' мм',28,86,white,36,'left')
  box(59,base,516,14,7,'#3b5870')
  box(80,base-H,360,H,2,'#d7e6ee')
  for(let i=0;i<N;i++)line(80,base-i*H/N,440,base-i*H/N,i%5?'#b9ccdd':'#7798b4',.95)
  g.beginPath();g.moveTo(80,base-H);g.lineTo(121,base-H-19);g.lineTo(481,base-H-19);g.lineTo(440,base-H);g.fillStyle='#f8fcff';g.fill()
  g.beginPath();g.moveTo(440,base);g.lineTo(481,base-19);g.lineTo(481,base-19-H);g.lineTo(440,base-H);g.fillStyle='#7fa2bd';g.fill()
  box(497,69,88,294,8,'#c7e8f6')
  for(let i=0;i<=11;i++){let y=base-i*23;line(497,y,i%5?520:532,y,'#143258');text(i,560,y+6,'#143258',18)}
  const y=base-h*23
  line(66,base-H,492,base-H,ice,2);line(465,y,529,y,gold,5)
  box(314,y-43,125,36,13,'#553e27');text(h+' мм',376,y-18,gold,22)
  text(N+' листов',80,395,mint,24,'left');text('деление 1 мм',555,395,mid,19,'right')
 }else{
  const {x,v}=motion(s),X=i=>70+86*i,Y=n=>363-34*n
  text('x, м',20,143,ice,19,'left')
  text('t = '+fmt(+s.t.toFixed(2))+' с',30,34,white,21,'left')
  text('x = '+fmt(+x.toFixed(2))+' м',199,34,mint,21,'left')
  text('v = '+fmt(v)+' м/с',381,34,gold,21,'left')
  line(70,105,586,105,'#779bb4',5)
  for(let i=0;i<=6;i++){
   const u=X(i),y=Y(i)
   line(u,105,u,118,'#80a6bd');text(i,u,139,mid,17)
   line(u,159,u,363,'#395672');line(70,y,586,y,'#395672')
   text(i,u,392,mid,19);text(i,46,y+6,mid,19)
   if(i)line(X(i-1),Y(s.points[i-1]),u,Y(s.points[i]),ice,5)
  }
  text('t, с',617,393,white,17)
  const u=X(x)
  box(u-31,54,62,43,13,grad(0,54,0,97,'#ffdc98','#ed873c'));box(u-22,60,44,21,9,'#14283d')
  for(const dx of [-1,1]){dot(u+dx*17,96,10,'#0b1325');dot(u+dx*17,96,5,mid);dot(u+dx*10+Math.sign(v)*4,70,4,ice)}
  line(u,54,u,46,gold,3);dot(u,46,4,gold)
  for(let i=0;i<=6;i++){dot(X(i),Y(s.points[i]),i===s.selected?13:10,ice);dot(X(i),Y(s.points[i]),6,'#10273e')}
  const cursor=X(s.t);line(cursor,154,cursor,365,gold,2);dot(cursor,Y(x),9,gold)
 }
}
