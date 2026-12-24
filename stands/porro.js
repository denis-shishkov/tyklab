// Oblique view of one channel. X follows the tube. The two right-angle
// prisms reflect in XY, then XZ. The axial ray enters each face normally.
export function channel(w,h){
 const d=Math.min(w*.175,h*.27),a=.62*w,b=.304*w;
 const project=([x,y,z])=>[x+.64*z,h*.5-.91*d+y+.82*z];
 const path=[[0,0,0],[a,0,0],[a,d,0],[b,d,0],[b,d,d],[w-.64*d,d,d]];
 const prisms=[t=>[[a-d*.5,-d*.5,t],[a+d*.5,d*.5,t],[a-d*.5,1.5*d,t]],
  t=>[[b+d*.5,d+t,-d*.5],[b-d*.5,d+t,d*.5],[b+d*.5,d+t,1.5*d]]];
 return {path,d,project,prisms}
}
function polygon(g,pts,fill,stroke,width=1){
 g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);g.closePath();
 g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=width;g.stroke()
}
function prism(g,shape,d,project,tint){
 const front=shape(-.19*d).map(project),back=shape(.19*d).map(project);
 polygon(g,back,tint+'14',tint+'85');
 for(let i=0;i<3;i++){
  const j=(i+1)%3;
  polygon(g,[front[i],front[j],back[j],back[i]],tint+(i===0?'3d':'19'),tint+'91')
 }
 const grad=g.createLinearGradient(...front[0],...front[2]);
 grad.addColorStop(0,'#e1faff75');grad.addColorStop(.38,tint+'35');grad.addColorStop(1,tint+'05');
 polygon(g,front,grad,tint,1.6)
}
function chevron(g,x,y,theta,col){
 g.save();g.translate(x,y);g.rotate(theta);
 polygon(g,[[6,0],[-4,-4],[-2,0],[-4,4]],col,col);g.restore()
}
export function drawPorro({g,p,w,h,small,progress},{line,lens,dot,label}){
 const {path,d,project,prisms}=channel(w,h);
 const pts=path.map(project),Y=pts[0][1],Z=pts[5][1],xl=w*.114,xr=w*.857;
 const colors=['#ffc16b','#80e4ff','#69f0bf'],size=small?11:13;
 const selected=p.porro;
 // Tubes, objective and eyepiece.
 for(const [x,y,r] of [[xl,Y,d*.68],[xr,Z,d*.51]]){
  const k=Math.min(14,w*.027);
  for(const sign of [-1,1])line(g,x-k,y+sign*r,x+k,y+sign*r,'#5d7699',5);
  lens(g,x,y,r,true)
 }
 for(let i=0;i<2;i++)prism(g,prisms[i],d,project,colors[i+1]);
 label(g,'Объектив',xl,14,colors[0],size);
 label(g,'Призма 1',w*.61,14,colors[1],size);
 label(g,'Призма 2',w*.33,h-14,colors[2],size);
 label(g,'Окуляр',xr,h-14,'#e5f4ff',size);
 if(!p.rays)return;
 const length=pts.slice(1).map(([x,y],i)=>Math.hypot(x-pts[i][0],y-pts[i][1]));
 let cursor=progress*length.reduce((a,b)=>a+b,0);
 for(let i=0;i<5;i++){
  const [x,y]=pts[i],[u,v]=pts[i+1],step=i===0?1:i<3?2:3;
  const col=colors[step-1],on=!selected||selected===step;
  line(g,x,y,u,v,col+(on?'33':'10'),on?8:4);
  line(g,x,y,u,v,col+(on?'ff':'92'),on?2.7:1.6);
  if(length[i]>34)chevron(g,(x+u)/2,(y+v)/2,Math.atan2(v-y,u-x),col);
  if(cursor>=0&&cursor<=length[i]){
   const t=cursor/length[i],cx=x+(u-x)*t,cy=y+(v-y)*t;
   g.save();g.shadowBlur=14;g.shadowColor='white';dot(g,cx,cy,6,'#fff');g.restore()
  }
  cursor-=length[i]
 }
 for(let i=1;i<=4;i++){
  const [x,y]=pts[i],c=colors[i<=2?1:2];
  const r=small?9:10;
  dot(g,x,y,r+1,c);dot(g,x,y,r-1,'#0c1a32');
  g.textAlign='center';g.textBaseline='middle';g.font='800 '+(small?11:13)+'px Manrope,sans-serif';
  g.fillStyle='#fff';g.fillText(i,x,y+.5)
 }
}
