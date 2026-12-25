import {fit,ball,line,text,circle,arrow,sky,brass} from '../renderer.js';
import {fmt} from '../assistant.js';
import {coefficients,flight,initial,remaining} from './fall-model.js';

const colors=[brass,sky];
function ring(g,x,y,r,color,width=1){
 g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.strokeStyle=color;g.lineWidth=width;g.stroke()
}
function shadow(g,x,y,r,color){
 g.save();g.translate(x,y);g.scale(1,.13);
 const gradient=g.createRadialGradient(0,0,0,0,0,r);
 gradient.addColorStop(0,color+'c9');gradient.addColorStop(1,color+'00');
 circle(g,0,0,r,gradient);g.restore();
}
export function hero(c,time){
 const [g,w,h]=fit(c);if(!w)return;
 const t=Math.min(1,((time+3.1)%6)/4.6),R=Math.min(h*.11,w*.076);
 const top=h*.18,H=h*.61,base=top+H+R,left=w*.165;
 const progress=t*t;
 line(g,w*.02,base,w*.96,base,'#c7e1ff66',1.2);
 for(let i=0;i<41;i++){
  const x=w*(.04+i*.022);
  line(g,x,base+5,x,base+(i%5?10:17),'#bdceea88')
 }
 line(g,w*.063,top,w*.063,base-R,'#d7e6ff55');
 for(let i=0;i<=20;i++){
  const y=top+H*i/20;line(g,w*.063,y,w*(i%5?.074:.085),y,'#bddfff99')
 }
 const x=(i,t)=>i?w*(.36+.495*t):left,y=t=>top+H*t*t;
 line(g,left,y(t),x(1,t),y(t),'#ecf5ff8a',1.5,[6,7]);
 for(const i of [0,1]){
  const col=colors[i],X=x(i,t),Y=y(t);
  shadow(g,x(i,1),base,R*(1.9+progress),col);
  for(let j=0;j<=60;j++){
   const k=j/60;
   circle(g,x(i,k),y(k),j%10?1.3:3,col+(k>t?'84':'d9'));
  }
  g.save();g.shadowBlur=14;g.shadowColor=col;
  g.beginPath();for(let j=0;j<=60;j++)g.lineTo(x(i,j*t/60),y(j*t/60));
  g.lineWidth=2.2;g.strokeStyle=col;g.stroke();g.restore();
  ring(g,x(i,0),top,R*.82,col+'77',1.5);
  for(let j=1;j<=4;j++){
   const k=t-.106*j;if(k<0)break;
   g.save();g.globalAlpha=.23-j*.042;ball(g,x(i,k),y(k),R*.94,0,i,true);g.restore();
   ring(g,x(i,k),y(k),R*.94,col+'47')
  }
  ball(g,X,Y,R,0,i,true);
 }
}
export function drawFall(c,s){
 const [g,w,h]=fit(c);if(!w||!h)return;
 const small=w<500,r=small?12:18,top=Math.min(h*.36,small?91:101);
 const base=Math.max(top+10,h-48-r),left=small?52:80,margin=left+Math.min(w*.16,95);
 const p=s.pending?s.last.p:s.p,balls=s.balls;
 const end=balls[1].landed===null?remaining(balls[1],p,1):0;
 // Avoid contracting the x axis while slowing a ball in mid-air.
 const reach=flight(balls[1],end,coefficients(p,1)).x;
 const lo=Math.min(0,...s.history.map(r=>r.balls[1].x),reach),hi=Math.max(0,...s.history.map(r=>r.balls[1].x),reach);
 const maxX=Math.max(16,Math.ceil((hi-lo)/8)*8);
 const minX=lo<0?hi-maxX:0;
 const X=(x,i)=>i?margin+(x-minX)*(w-margin-r-28)/maxX:left;
 const {g:gravity,k}=coefficients(p,1),b=balls[1];
 const peak=b.vy>=0?0:k?Math.log1p(-k*b.vy/gravity)/k:-b.vy/gravity;
 const minD=Math.min(0,flight(b,peak,{g:gravity,k}).d,...s.history.map(r=>r.balls[1].d));
 const Y=d=>top+(d-minD)*(base-top)/(p.height-minD);
 const ground=base+r;
 for(let j=0;j<=10;j++){
  const y=Y(minD+(p.height-minD)*j/10);
  line(g,left-15,y,w-18,y,'#b4d7ff1c',1,[3,6]);
  line(g,left-20,y,left-14,y,'#b4d7ff99');
  if(j===0||j===5||j===10)text(g,String(+((p.height-minD)*(1-j/10)).toFixed(1)).replace('.',','),left-23,y+4,'#c5d5ed',11,'right')
 }
 text(g,'м',left-22,top-18,'#b8cfe9',11,'right');
 line(g,left-14,top,left-14,base,'#c5d5ed77');
 const floor=g.createLinearGradient(0,ground,0,h);
 floor.addColorStop(0,'#42608477');floor.addColorStop(1,'#0c182e55');
 g.fillStyle=floor;g.fillRect(0,ground,w,h-ground);
 line(g,0,ground,w,ground,'#badfff99',1.5);
 const showPreview=s.t===0;
 if(s.trace){
  for(const [i,b] of balls.entries()){
   const col=colors[i];g.beginPath();
   for(const sample of s.history){
    const v=sample.balls[i];g.lineTo(X(v.x,i),Y(Math.min(v.d,p.height)))
   }
   g.lineWidth=2;g.strokeStyle=col;g.stroke();
   if(showPreview){
    const start=initial(p,i),stop=remaining(start,p,i);
    g.beginPath();
    for(let j=0;j<=40;j++){
     const v=flight(start,j*stop/40,coefficients(p,i));g.lineTo(X(v.x,i),Y(v.d));
    }
    g.setLineDash([4,6]);g.lineWidth=1.6;g.strokeStyle=col+'aa';g.stroke();g.setLineDash([]);
   }
   let last=-1;
   for(const sample of s.history)if(sample.t-last>=.19){
    const v=sample.balls[i];if(v.landed===null)circle(g,X(v.x,i),Y(Math.min(v.d,p.height)),2.6,col);
    last=sample.t;
   }
  }
 }
 const yOf=b=>b.landed===null?Y(b.d):base;
 if(Math.abs(yOf(balls[0])-yOf(balls[1]))<.01)
  line(g,left,yOf(balls[0]),X(balls[1].x,1),yOf(balls[0]),'#ffffff80',1,[4,5]);
 balls.forEach((b,i)=>{
  const x=X(b.x,i),y=yOf(b),col=colors[i];
  shadow(g,x,ground,r*2.7,col);
  if(p.bullet){
   g.save();g.translate(x,y);g.rotate(i?Math.atan2(b.vy,b.vx):Math.PI/2);
   g.fillStyle=col;g.beginPath();g.moveTo(-r,-r*.45);g.quadraticCurveTo(r,-r*.53,r,0);g.quadraticCurveTo(r,r*.53,-r,r*.45);g.fill();line(g,-r*.65,-r*.38,-r*.65,r*.38,'#654830',2);g.restore()
  }else ball(g,x,y,r,0,i,true);
  text(g,i?'Б':'А',x,y-r-7,col,13);
  if(s.force&&b.landed===null){
   const f=Math.min(60,base-y+r-2);
   if(f>8)arrow(g,x,y,0,f,'#ffc272','mg');
   const {k,g:gravity}=coefficients(p,i);
   if(k&&Math.hypot(b.vx,b.vy)>.1){
    const scale=Math.min(55*k/gravity,(b.vx>0?x-20:w-20-x)/(Math.abs(b.vx)||1),(b.vy>0?y-54:base-y)/(Math.abs(b.vy)||1));
    arrow(g,x,y,-b.vx*scale,-b.vy*scale,sky,'Fс')
   }
  }
 });
 for(let mark=0;mark<=4;mark++){
  const m=minX+mark*maxX/4,x=X(m,1);
  line(g,x,ground,x,ground+5,'#c6def188');
  text(g,+m.toFixed(1)+(mark===4?' м':''),x,ground+16,'#c5d5ed',10)
 }
 const dx=balls[1].x;
 text(g,'Б по горизонтали  ·  '+fmt(dx)+' м',w*.5,h-8,sky,12);
 if(showPreview&&p.bullet)arrow(g,X(0,1)+r+3,top,Math.min(95,w*.22),0,sky,'300 м/с');
}
export function fallGraph(c,s){
 const [g,w,h]=fit(c);if(!w)return;
 const height=Math.max(s.history.at(-1).height,...s.history.map(r=>r.height-Math.min(0,r.balls[1].d)));
 const end=Math.max(2,Math.ceil(s.t*2)/2),X=t=>36+(w-52)*t/end,Y=y=>h-22-y*(h-35)/height;
 for(const v of [0,height/2,height]){
  line(g,36,Y(v),w-14,Y(v),'#35445e');
  text(g,String(+v.toFixed(1)).replace('.',','),29,Y(v)+4,'#c9daf1',11,'right')
 }
 for(let j=0;j<=4;j++)text(g,fmt(end*j/4),X(end*j/4),h-4,'#bdcde8',11);
 for(let i=0;i<2;i++){
  g.beginPath();let last=0;
  for(const r of s.history){
   const b=r.balls[i];last=Y(b.landed!==null?0:r.height-b.d);
   g.lineTo(X(b.landed??r.t),last);
  }
  g.lineTo(X(s.t),last);g.strokeStyle=colors[i];g.setLineDash(i?[6,5]:[]);g.lineWidth=i?2:3;g.stroke();g.setLineDash([]);
  circle(g,X(s.t),last,3,colors[i])
 }
}
