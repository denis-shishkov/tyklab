import {fit,line,circle,text} from '../renderer.js';
import {fmt} from '../assistant.js';
import {properties,g as gravity} from './feather-model.js';

const amber='#ffbc72',ice='#80e5ff',mint='#71edbd',dim='#adc6e3',violet='#ceb7ff';
function gradient(g,x,y,w,h,colors){
 const q=g.createLinearGradient(x,y,x+w,y+h);
 colors.forEach((v,i)=>q.addColorStop(i/(colors.length-1),v));return q
}
function panel(g,x,y,w,h,r,fill,border){
 g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();
 if(border){g.strokeStyle=border;g.lineWidth=1;g.stroke()}
}
function orb(g,x,y,r){
 const shade=g.createRadialGradient(x-.38*r,y-.5*r,.04*r,x,y,r);
 for(const [t,col] of [[0,'#fff6d8'],[.11,'#e2ccad'],[.34,'#a39182'],[.62,'#494457'],[.88,'#1b2133'],[1,'#e29350']])shade.addColorStop(t,col);
 circle(g,x,y,r,shade);
 g.beginPath();g.arc(x,y,r*.84,.26,1.56);g.lineWidth=1.6;g.strokeStyle='#ffae56af';g.stroke();
 circle(g,x-r*.41,y-r*.53,r*.094,'#fffde4')
}
function plume(g,x,y,r,tilt,area){
 // Anchor the quill at the same drop height as the bottom of the ball.
 g.save();g.translate(x+r*.71,y+r);g.rotate(-tilt);g.scale(r/20,r/20);
 const spine=t=>-8*Math.sin(t*2.85);
 for(const side of [-1,1]){
  const width=(side<0?10.5:12.5)*Math.sqrt(area/80);
  for(let n=0;n<100;n++){
   const t=n/100;
   const notch=(side<0?[24,54,76]:[15,41,67]).find(a=>n>=a&&n<=a+4);
   const length=width*Math.sin(Math.PI*t)**.86*(notch?(.28+(n-notch)*.14):1);
   const X=spine(t),Y=-10-47*t;
   g.beginPath();g.moveTo(X,Y);
   g.quadraticCurveTo(X+side*length*.82,Y-6*(1-t),X+side*length,Y-length*.94);
   g.strokeStyle=side<0?(n%6?'#5abada':'#96eaff'):(n%6?'#ccf6ff':'#8ccfe9');
   g.lineWidth=.85;g.stroke()
  }
 }
 g.beginPath();g.moveTo(0,0);
 for(let i=0;i<=100;i++)g.lineTo(spine(i/100),-10-47*i/100);
 g.strokeStyle='#ffffff';g.lineWidth=1.6;g.stroke();
 g.restore()
}
function vector(g,x,y,dy,color){
 if(Math.abs(dy)<4)return;
 line(g,x,y,x,y+dy,color,2.4);
 for(const sign of [-1,1])line(g,x,y+dy,x+sign*4,y+dy-Math.sign(dy)*6,color,2)
}
function column(g,s,j,x,w,h,small){
 const p=s.p,rho=j?0:p.density/100,c=rho?ice:violet;
 const r=Math.min(w*.108,h*.049,23),lid=41,ground=h-62,start=lid+15+2.7*r;
 const span=ground-start,Y=d=>start+Math.min(1,d/p.height)*span;
 const title=j?'Вакуум':rho?'Воздух · '+p.density+'%':'Вакуум · 0%';
 text(g,title,x+w/2,24,c,small?12:15);
 const shell=gradient(g,x,0,w,0,['#abcfee4d','#40668320','#12223d30','#577cad22','#78a9ee40']);
 panel(g,x,lid,w,ground-lid+7,15,j?'#191935':'#0a1e35',c+'70');
 panel(g,x,lid,w,ground-lid+7,15,shell);
 panel(g,x+5,lid+12,3,ground-lid-19,2,'#d7f0ff52');
 panel(g,x+w-9,lid+12,2,ground-lid-19,1,'#d7f0ff35');
 const metal=gradient(g,x,0,w,0,['#4a6790','#d3e2f5','#627ea7','#223455','#344e77','#c4dcf0','#445579']);
 for(const y of [lid-4,ground]){
  panel(g,x-2,y,w+4,10,5,metal);
  line(g,x+6,y+1,x+w-6,y+1,'#e1f4ff77')
 }
 line(g,x+9,ground,x+w-9,ground,c,2);
 for(let i=0;i<5;i++){
  const y=start+i*span/5;
  line(g,x+10,y,x+w-10,y,c+(i?'1c':'55'),1,[3,5]);
  for(const a of [-1,1]){
   const u=x+w/2+a*(w*.5-6);
   line(g,u,y,u-a*6,y,c+'99')
  }
 }
 if(rho){
  for(let i=1;i<=rho*w*(small?.29:.38);i++){
   const X=x+17+((i*71.397)%(w-34))+4*Math.sin(s.t*3+i);
   const y=lid+15+(i*i*73.681%(ground-lid-28))+5*Math.cos(i+s.t*2);
   circle(g,X,y,i%3?.95:1.55,i%3?'#8fe8ff58':'#c3f5ff8a')
  }
 }
 const pair=s.bodies.slice(2*j,2*j+2);
 if(Math.abs(pair[0].d-pair[1].d)<.00001||pair.every(b=>b.landed!==null)){
  const y=pair[0].landed===null?Y(pair[0].d):ground;
  line(g,x+w*.24,y,x+w*.76,y,mint,1.4,[4,4])
 }
 for(let i=0;i<2;i++){
  const id=2*j+i,b=pair[i],col=i?ice:amber,at=x+w*(i?.731:.269);
  const landed=b.landed!==null,y=landed?ground:Y(b.d),cy=y-r;
  const flutter=i&&rho&&!landed?rho*Math.min(1,b.v*.6):0;
  const dx=flutter*r*.38*Math.sin(5.5*s.t);
  if(s.trace){
   for(const a of s.samples){
    const d=p.height-a.heights[id];
    if(d>=0&&a.t<s.t-.09&&a.heights[id]>0&&a.t%0.16<.03)circle(g,at,Y(d)-r,2,col+'77')
   }
  }
  g.save();g.translate(at,ground-1);g.scale(1,.17);
  const shadow=g.createRadialGradient(0,0,0,0,0,r*1.65);
  shadow.addColorStop(0,landed?mint:'#000c');shadow.addColorStop(1,'#08132600');
  circle(g,0,0,r*1.65,shadow);g.restore();
  if(i)plume(g,at+dx,cy,r,.60+flutter*.27*Math.sin(s.t*6.4),p.area);
  else orb(g,at,cy,r);
  if(landed&&s.t-b.landed<.24){
   const f=(s.t-b.landed)/.24;
   g.save();g.globalAlpha=(1-f)*.8;
   line(g,at-r*(1+f),ground,at+r*(1+f),ground,mint,4);g.restore()
  }
  if(p.force&&!landed){
   const dx=i?-r*1.93:r*1.42;
   const a=properties(p,id).k*b.v*b.v/gravity;
   const scale=Math.min(36,Math.max(0,cy-lid-10),Math.max(0,ground-cy));
   vector(g,at+dx,cy,scale,amber);
   vector(g,at+dx,cy,-Math.min(scale*a,cy-lid-8),ice)
  }
  text(g,i?'Перо':'Ядро',at,ground+28,col,small?11:13);
  text(g,landed?fmt(b.landed,3)+' с':fmt(b.v,1)+' м/с',at,ground+48,landed?mint:'#e3efff',small?11:14)
 }
}
export function drawChambers(canvas,s){
 const [g,w,h]=fit(canvas);if(!w||!h)return;
 const small=w<530,gap=small?12:28,pad=small?10:24,span=(w-2*pad-gap)/2;
 column(g,s,0,pad,span,h,small);
 column(g,s,1,pad+span+gap,span,h,small)
}
export function plotChambers(canvas,s){
 const [g,w,h]=fit(canvas);if(!w||!h)return;
 const height=Math.max(s.p.height,...s.samples.flatMap(a=>a.heights));
 const end=Math.max(2,Math.ceil(s.t*2)/2);
 const X=t=>34+(w-52)*t/end,Y=y=>h-22-y*(h-35)/height;
 for(const v of [0,height/2,height]){
  line(g,34,Y(v),w-14,Y(v),'#35445e');
  text(g,fmt(v),29,Y(v)+4,dim,11,'right')
 }
 for(let j=0;j<=4;j++)text(g,fmt(end*j/4),X(end*j/4),h-4,dim,11);
 for(let i=0;i<3;i++){
  const color=[amber,ice,violet][i];
  g.beginPath();
  for(const a of s.samples)g.lineTo(X(a.t),Y(a.heights[i]));
  g.strokeStyle=color;g.lineWidth=i===2?2:3.5;g.setLineDash(i===2?[5,4]:[]);g.stroke();g.setLineDash([]);
  circle(g,X(s.t),Y(s.samples.at(-1).heights[i]),3.3,color)
 }
}
