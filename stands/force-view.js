import {forces,equilibrium,gravity,impulseTime} from './force-model.js';
import {fmt} from './image-model.js';
const gold='#ffcd80',amber='#ffb456',blue='#6dd8ff',green='#62edb9',white='#eff6ff',muted='#a3bdd8',red='#ff8198';
function pen(g){
 function line(x,y,u,v,col,w=1,dash=[]){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=col;g.lineWidth=w;g.setLineDash(dash);g.stroke();g.setLineDash([])
 }
 function text(t,x,y,col=white,size=12,align='center'){
  g.font='700 '+size+(/\d/.test(t)?'px monospace':'px Manrope,sans-serif');g.textAlign=align;g.textBaseline='middle';g.fillStyle=col;g.fillText(t,x,y)
 }
 function box(x,y,w,h,r,col){g.fillStyle=col;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 function dot(x,y,r,col){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=col;g.fill()}
 function arrow(x,y,u,v,col){
  if(Math.hypot(u-x,v-y)<1)return;
  const a=Math.atan2(v-y,u-x);
  line(x,y,u,v,col,3);for(const d of [-.54,.54])line(u,v,u-8*Math.cos(a+d),v-8*Math.sin(a+d),col,3)
 }
 return {line,text,box,dot,arrow}
}
function cart(g,x,y,wheel,m,col,name){
 const {line,text,box,dot}=pen(g);
 const W=60;
 g.save();g.shadowBlur=14;g.shadowColor=col+'50';
 box(x-W/2,y-39,W,30,7,col);g.restore();
 box(x-W/2,y-39,W,5,3,'#ffffff70');
 for(let i=0;i<Math.round(2*m);i++)box(x-24+4*i,y-20,2.4,2.4,1,'#0c21399c');
 box(x-33,y-16,66,8,4,'#40516d');
 text(name+' '+fmt(m)+' кг',x,y-26,'#09162d',11);
 for(const d of [-17,17]){
  dot(x+d,y-8,9,'#061125');dot(x+d,y-8,6,'#879db5');dot(x+d,y-8,3,'#223456');
  line(x+d,y-8,x+d+6*Math.cos(wheel),y-8+6*Math.sin(wheel),white,1.8)
 }
}
function graph(g,s,w,h,two){
 const {line,text,dot}=pen(g),base=h-24,top=h*.7,L=39,R=w-19;
 const peak=Math.max(1,...s.samples.flatMap(a=>two?[Math.abs(a[1]),Math.abs(a[2])]:[Math.abs(a[1])]));
 const range=2**Math.ceil(Math.log2(Math.max(peak,s.trackRange/(s.p.mode==='interaction'?9:5))));
 const pair=s.p.mode==='interaction';
 const zero=pair?(top+base)/2:base;
 const X=t=>L+(R-L)*t/10,Y=v=>zero-(zero-top)*v/range;
 text('v, м/с',L,top-15,muted,11);text('t, с',R,base+13,muted,11);
 for(let i=0;i<10;i+=2){line(X(i),top,X(i),base,'#90abcd36');text(i,X(i),base+12,muted,10)}
 text(fmt(range,1),L-5,top,muted,10,'right');
 if(pair)text('−'+fmt(range,1),L-5,base,muted,10,'right');
 line(L,top,L,base,muted);line(L,zero,R,zero,muted);
 for(let i=0;i<(two?2:1);i++){
  let a=s.samples[0];
  const col=i?blue:amber;
  for(const b of s.samples){line(X(a[0]),Y(a[i+1]),X(b[0]),Y(b[i+1]),col,2.4);a=b}
  dot(X(s.t),Y(s.carts[i].v),4,col)
 }
}
function newton(g,s,w,h){
 const {line,text,box,arrow}=pen(g),p=s.p,pair=p.mode==='interaction',two=pair||p.compare;
 const a=s.carts[0],b=s.carts[1],edge=Math.min(105,w*.247),W=w-edge*2;
 const range=s.trackRange,scale=pair?Math.max(28,(w-150)/2)/range:W/range;
 // A live increase of thrust can exceed the planned track. Continue on
 // numbered sections of the same size, with a separate ruler per lane.
 const section=i=>Math.max(0,Math.ceil(Math.abs(s.carts[i].x)/range)-1);
 const at=i=>(pair?w/2+(i?34:-34):edge)+(s.carts[i].x-(i||!pair?1:-1)*range*section(i))*scale;
 const steps=[.5,1,2,5,10,20,50,100,200,500];
 const step=steps.find(n=>n*scale>=30)||500;
 const spacing=step*Math.max(1,Math.ceil(24/(step*scale)));
 const count=two&&!pair?2:1;
 if(pair)text(s.t<impulseTime?'Взаимодействие · 0,6 с':'Контакт окончен · по инерции',w/2,36,green,w<450?11:14);
 for(let i=0;i<count;i++){
  const y=h*(count===2?(i?.52:.25):.4);
  box(12,y,w-24,7,3,'#374f6f');line(14,y,w-14,y,'#8ca7c5',2);
  if(!pair)for(let k=0;k*spacing<=range+.0001;k++){
   const x=edge+k*spacing*scale;
   line(x,y+3,x,y+11,muted);text(fmt(section(i)*range+k*spacing,1),x,y+20,muted,10)
  }
  if(!pair)text('м',w-23,y+18,muted,11)
 }
 for(let i=0;i<(two?2:1);i++){
  const c=s.carts[i],x=at(i),y=h*(count===2?(i?.52:.25):.4),col=i?blue:amber;
  const f=forces(s,i),name=i?'Б':'А';
  cart(g,x,y,c.x*scale/8,f.m,col,name);
  const F=f.thrust,d=Math.sign(F),size=Math.min(86,edge-12);
  if(F){
   const u=x+d*(14+size*Math.abs(F)/16);
   arrow(x,y-48,u,y-48,col);
   text(fmt(Math.abs(F))+' Н',(x+u)/2,y-63,col,12)
  }
  if(f.drag){
   const u=x-14-size*f.drag/16;
   arrow(x,y-48,u,y-48,red);text(fmt(f.drag)+' Н',(u+x)/2,y-63,red,12)
  }
  if(!two&&c.v>0){
   const u=x+Math.min(edge-8,20+6*c.v);
   arrow(x,y-92,u,y-92,green);text('v = '+fmt(c.v,1)+' м/с',(u+x)/2,y-108,green,12)
  }
  if(pair){
   text(name+'   '+c.x.toFixed(2).replace('.',',')+' м',x,y+22,col,11);
   const from=w/2+(i?34:-34);line(from,y+4,from,y+12,muted)
  }
 }
 if(pair){
  const u=w/2-33,v=w/2+33;
  line(u,h*.4+40,v,h*.4+40,muted,1,[3,4]);text(section(0)||section(1)?'Участок '+range+' м':'Старт',w/2,h*.4+45,muted,10)
 }
 graph(g,s,w,h,two)
}
function spring(g,s,w,h){
 const {line,text,dot,box,arrow}=pen(g),p=s.p,x=w*.19;
 const home=h*.325,span=h*.43,eq=equilibrium(p);
 const range=Math.max(.35,eq*1.55,Math.abs(s.x)*(s.x<0?4:1.55));
 const scale=span/range,y=home+s.x*scale,stop=home+eq*scale;
 box(x-42,30,84,10,4,'#8fa6c3');
 for(let i=0;i<7;i++)line(x-40+i*12,30,x-32+i*12,20,'#5d7797',2);
 line(x,39,x,49,muted,3);
 const turns=12;
 for(let i=0;i<turns*2;i++){
  const y1=49+i*(y-59)/(turns*2),y2=49+(i+1)*(y-59)/(turns*2);
  line(x+(i?i%2?14:-14:0),y1,x+(i===turns*2-1?0:i%2?-14:14),y2,i%2?'#6c9bc9':'#bde9ff',3)
 }
 line(x,y-10,x,y,white,2);
 line(12,home,w*.44,home,muted,1,[3,4]);text('0',w*.43,home-10,muted,11);
 line(12,stop,w*.44,stop,green,1.5,[4,3]);
 box(x-28,y,56,36,7,amber);text(fmt(p.load)+' кг',x,y+18,'#11213b',12);
 const len=Math.min(64,h*.15)/Math.max(5,p.load*gravity[p.world],Math.abs(p.stiffness*s.x));
 arrow(x-17,y+18,x-17,y+18-s.x*p.stiffness*len,blue);
 arrow(x+17,y+18,x+17,y+18+p.load*gravity[p.world]*len,red);
 const ruler=w*.36;
 line(ruler,home,ruler,y,gold,2);line(ruler-5,y,ruler+5,y,gold,2);
 text(fmt(s.x*100,1)+' см',ruler,Math.max(home,y)+16,gold,w<510?10:12);
 text('Равновесие',w*.25,h-15,green,11);
 s.springHit={home,scale,x,y};
 const L=.56*w,R=w-21,B=h*.795,T=h*.23;
 const max=.4*2**Math.ceil(Math.log2(Math.max(.4,...s.points.map(a=>a[0]),Math.abs(s.x),eq)/.4));
 const maxForce=20*Math.max(1,Math.ceil(p.stiffness*max/20));
 const X=a=>L+a/max*(R-L),Y=f=>B-(B-T)*f/maxForce;
 text('|Fупр|, Н',L,T-28,blue,12);text('|x|, см',R,B+32,muted,11,'right');
 for(let i=0;i<=4;i++){
  const a=max*i/4,f=maxForce*i/4;
  line(L,Y(f),R,Y(f),'#729ac144');line(X(a),T,X(a),B,'#729ac144');
  if(i%2===0){text(fmt(a*100,1),X(a),B+13,muted,10);text(fmt(f,1),L-6,Y(f),muted,10,'right')}
 }
 line(L,T,L,B,muted);line(L,B,R,B,muted);
 line(L,B,R,Y(p.stiffness*max),blue,2);
 for(const [a,f] of s.points)dot(X(a),Y(f),5,green);
 dot(X(Math.abs(s.x)),Y(p.stiffness*Math.abs(s.x)),6,amber)
}

export function drawForce(s,c){
 const w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio,2);
 if(!w||!h)return;
 if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);g.lineCap='round';
 if(s.p.mode==='spring')spring(g,s,w,h);else newton(g,s,w,h)
}
