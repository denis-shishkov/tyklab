import {W,H,palette,rad,pos,dir,shape,trace,preset,objectAt} from './optics-model.js';
const tau=2*Math.PI;
function path(g,points,close=false){
 g.beginPath();for(const {x,y} of points)g.lineTo(x,y);if(close)g.closePath()
}
function stroke(g,color,w){
 g.strokeStyle=color;g.lineWidth=w;g.stroke()
}
function fill(g,color){g.fillStyle=color;g.fill()}
function line(g,a,b,color,w){path(g,[a,b]);stroke(g,color,w)}
function disc(g,p,r,c){g.beginPath();g.arc(p.x,p.y,r,0,tau);fill(g,c)}
function gradient(g,x,y,x1,y1,...colors){
 const grad=g.createLinearGradient(x,y,x1,y1);
 colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v));return grad
}
function glow(g,p,r,c){
 const grad=g.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
 grad.addColorStop(0,c+'cb');grad.addColorStop(.21,c+'65');grad.addColorStop(1,c+'00');disc(g,p,r,grad)
}
function rect(g,x,y,w,h,r,c){
 g.beginPath();
 if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);
 fill(g,c)
}
function label(g,str,x,y,s,c){
 g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.font='700 '+s+'px Manrope, sans-serif';g.fillText(str,x,y)
}
function glass(g,p){
 if(p.type==='prism'){
  const points=shape(p);
  g.save();path(g,points,true);g.clip();
  fill(g,gradient(g,p.x-10,p.y-7,p.x+10,p.y+9,'#94f4ff','#47baff47','#d6ffff77','#736fff4d','#a9fcff'));
  for(let i=0;i<3;i++){
   const a=points[i],b=points[(i+1)%3];
   path(g,[a,b,p],true);fill(g,['#68cbff42','#1a63f34c','#cacfff40'][i]);
   line(g,a,b,'#ddffffb0',1.55);
   line(g,a,p,'#e1ffff60',.2)
  }
  g.restore();path(g,points,true);stroke(g,'#d7faff',.28);
  for(const a of points)glow(g,a,1.9,'#affaff')
 }
}
function device(g,p,scene){
 if(p.type==='prism'){glass(g,p);return}
 g.save();g.translate(p.x,p.y);g.rotate(p.angle*rad);
 if(p.type==='laser'){
  const casing=gradient(g,0,-3.3,0,3.3,'#222c41','#8ea8ce','#253857','#344965','#111828','#4b5c78');
  const steel=gradient(g,0,-3,0,3,'#465774','#e1efff','#7891ac','#273955','#0e192c','#91adcf');
  rect(g,-5.7,-3.25,8.7,6.5,.9,casing);
  rect(g,2,-2.85,3.5,5.7,.45,steel);
  for(const x of [-4.6,-4,-3.4,1.7,3,4.6])rect(g,x,-2.94,.26,5.88,.12,'#0b172b');
  rect(g,-2.45,-1.23,3.45,2.4,.56,'#09162a');
  const col=palette[scene.color];rect(g,-2,-.63,2.5,1.25,.4,col);
  const height=scene.count>1?6.55:1.75;
  rect(g,4.85,-height,.83,height*2,.24,'#748aa5');rect(g,5.33,-height+.13,.29,height*2-.26,.1,col);
 }else if(p.type==='mirror'){
  rect(g,-1.12,-11,2.24,22,.55,gradient(g,-1,0,1,0,'#83ecff','#f4ffff','#7c9fbc','#132944','#bad4ef'));
  stroke(g,'#eaffff',.18);
  for(let y=-10.4;y<=10.5;y+=1.2)line(g,{x:.18,y:y+.42},{x:.87,y:y-.3},'#233c5d',.18);
  for(const y of [-11,10.15])rect(g,-1.37,y,2.74,.85,.25,'#88a4cb');
 }else{
  const a=p.f>0?.35:2.55,b=p.f>0?4.7:-1.35;
  g.beginPath();g.moveTo(-a,-11);g.quadraticCurveTo(-b,0,-a,11);g.lineTo(a,11);g.quadraticCurveTo(b,0,a,-11);g.closePath();
  fill(g,gradient(g,-2.6,-.5,2.6,0,'#aeffff','#4eaff57a','#0d94cc58','#59ecff84','#e4ffff'));
  stroke(g,'#c7ffff',.28);
  g.beginPath();g.moveTo(-a+.26,-10);g.quadraticCurveTo(-b+1,0,-a+.26,10);stroke(g,'#e5ffff96',.23);
  for(const y of [-10.8,10.8])disc(g,{x:0,y},.45,'#fff')
 }
 g.restore()
}
function light(g,paths,scale){
 const width=Math.max(.16,.97/scale);
 const lines=[],seen=new Set();
 for(const path of paths)for(const leg of path.legs){
  if(leg.color==='white'){
   const k=[leg.start.x,leg.start.y,leg.end.x,leg.end.y].join();
   if(seen.has(k))continue;seen.add(k)
  }
  lines.push(leg)
 }
 g.save();g.globalCompositeOperation='lighter';
 for(const [w,alpha] of [[3.1,'0a'],[1.6,'1a'],[.76,'38']]){
  for(const {start,end,color} of lines)line(g,start,end,palette[color]+alpha,w);
 }
 for(const {start,end,color} of lines){
  line(g,start,end,palette[color],width);
  if(color!=='white')line(g,start,end,'#ffffff50',width*.42);
 }
 g.globalAlpha=.55;
 for(const {start,end,color} of lines){
  glow(g,start,1.6,palette[color]);glow(g,end,1,palette[color])
 }
 g.restore()
}
function bench(g,grid){
 const bg=g.createRadialGradient(41,32,1,44,27,64);
 bg.addColorStop(0,'#142d4a');bg.addColorStop(.62,'#0b1930');bg.addColorStop(1,'#060c19');
 g.fillStyle=bg;g.fillRect(0,0,W,H);
 if(!grid)return;
 for(let i=0;i<=W;i+=2){
  const color=i%10?'#789bcc18':'#8cb9f633';
  line(g,{x:i,y:0},{x:i,y:H},color,.095);
  if(i<=H)line(g,{x:0,y:i},{x:W,y:i},color,.095);
 }
 for(let x=10;x<W;x+=10)for(let y=10;y<H;y+=10)disc(g,{x,y},.16,'#7898c787')
}
function normalMarks(g,paths,k){
 const path=paths[Math.floor(paths.length/2)];
 for(const {event:e,end} of path.legs){
  if(!e)continue;
  const n=e.normal;
  g.setLineDash([.85,.7]);
  line(g,{x:end.x-8*n.x,y:end.y-8*n.y},{x:end.x+8*n.x,y:end.y+8*n.y},'#ffdda1',.22);g.setLineDash([]);
  const r=Math.max(1.7,10/k);
  const x=Math.min(94,Math.max(6,end.x+9*n.x)),y=Math.min(60,Math.max(4,end.y+9*n.y));
  rect(g,x-1.6*r,y-r,3.2*r,2*r,.6,'#0a1427ec');
  label(g,Math.round(e.incidence)+'°',x,y,r*1.12,'#ffe1a0')
 }
}
export function grip(p,k){
 const r=(p.type==='prism'?14:p.type==='laser'?7:11)+Math.max(3,18/k);
 for(const a of [-90,90,0,180]){
  const v=dir(p.angle+a),x=p.x+r*v.x,y=p.y+r*v.y;
  if(x>12/k&&x<W-12/k&&y>12/k&&y<H-12/k)return {x,y,a,r}
 }
}
function selection(g,p,k){
 const pts=shape(p).map(q=>({x:p.x+(q.x-p.x)*1.13,y:p.y+(q.y-p.y)*1.13}));
 g.setLineDash([.9,.75]);path(g,pts,true);stroke(g,'#ffb964cc',1.3/k);g.setLineDash([]);
 const h=grip(p,k);
 if(h){
  const u=dir(p.angle+h.a);
  line(g,{x:h.x-u.x*3,y:h.y-u.y*3},h,'#ffb554',1.4/k);
  const r=11/k;
  disc(g,h,r,'#ffb156');stroke(g,'#492d12',1/k);
  g.beginPath();g.arc(h.x,h.y,.51*r,-1.28,3.95);stroke(g,'#392820',1.65/k);
  path(g,[{x:h.x-r*.56,y:h.y-r*.5},{x:h.x-r*.27,y:h.y-r*.45},{x:h.x-r*.3,y:h.y-r*.17}]);stroke(g,'#392820',1.6/k)
 }
 if(p.type==='lens'){
  for(const x of [p.f,-p.f]){
   const f=pos(p,x,0);
   if(f.x<0||f.x>W||f.y<0||f.y>H)continue;
   disc(g,f,.54,'#ffd189');label(g,'F',f.x,f.y-14/k,12/k,'#ffe0a6')
  }
 }
 return h
}
function context(c){
 const w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio,2.5);
 if(!w||!h)return;
 if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 const g=c.getContext('2d'),k=Math.min(w/W,h/H),x=(w-W*k)/2,y=(h-H*k)/2;
 g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);g.translate(x,y);g.scale(k,k);g.lineCap='round';g.lineJoin='round';
 return {g,k,x,y}
}
export function drawBench(c,s){
 const ctx=context(c);if(!ctx)return;
 const {g,k}=ctx,p=objectAt(s.scene,s.scene.selected);
 bench(g,s.scene.grid);
 for(const obj of [s.scene.source,...s.scene.items])device(g,obj,s.scene);
 light(g,s.paths,k);
 if(s.scene.normals)normalMarks(g,s.paths,k);
 ctx.handle=selection(g,p,k);
 s.view=ctx
}
export function drawSpectrum(c,t){
 const ctx=context(c);if(!ctx)return;
 const {g,k}=ctx;
 const scene=preset('spectrum'),prism=scene.items[0];
 prism.angle=2.2*Math.sin(t*.58);
 // Magnify the real bench and clip the source outside the cover.
 g.translate(-13,-3);g.scale(1.34,1.34);
 const pts=shape(prism);
 for(const a of pts)glow(g,a,10,'#4e8bd3');
 const rays=trace(scene);
 for(const ray of rays)ray.legs[0].start=pos(scene.source,-8,0);
 glass(g,prism);light(g,rays,k)
}
