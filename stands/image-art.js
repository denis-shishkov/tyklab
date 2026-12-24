// Original high-contrast subjects. Render once, then image the entire object
// through the same linear system that draws the ray diagram.
import {camera,vision,binocular,clamp,calculate,scope,projection} from './image-model.js';
const art=new Map();
const TAU=Math.PI*2;
function point(g,x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
function polygon(g,c,...points){
 g.fillStyle=c;g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.closePath();g.fill()
}
function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function linear(g,y,h,colors){
 const grad=g.createLinearGradient(0,y,0,y+h);
 colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));return grad
}
function text(g,t,x,y,size,color,weight=700){
 g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.font=weight+' '+size+'px Arial, sans-serif';g.fillText(t,x,y)
}
function coast(g){
 rect(g,0,0,600,400,linear(g,0,260,['#215597','#77cbe3','#ffdcb2','#ff946e']));
 point(g,433,133,44,'#fff2bb');
 for(let i=0;i<18;i++)rect(g,i*71%560,41+i*47%160,25+(i*37)%86,1+i%3,'#fff6d681');
 for(let j=0;j<3;j++){
  g.beginPath();g.moveTo(0,290);
  for(let i=0;i<=600;i+=3){
   const h=184+26*j-28*Math.sin(.024*i+2*j)-13*Math.sin(.053*i+j)-3*Math.cos(.17*i+5*j);
   g.lineTo(i,h)
  }
  g.lineTo(600,288);g.closePath();g.fillStyle=['#7b739b','#555984','#294775'][j];g.fill();
 }
 rect(g,0,254,600,146,linear(g,254,146,['#55b6cf','#186f9e','#103059']));
 for(let i=0;i<130;i++){
  const y=257+i*13%141,x=i*47%580;
  rect(g,x,y,4+i*23%42,i%2+1,Math.abs(x-428)<(y-240)*.55?'#ffde91':'#acf1f978')
 }
 polygon(g,'#112841',[0,277],[100,247],[179,241],[241,213],[319,215],[359,268],[424,290],[469,330],[0,347]);
 polygon(g,'#257270',[0,262],[179,222],[257,203],[321,214],[371,267],[288,237],[148,271]);
 for(let i=0;i<12;i++){
  const x=34+i*13,y=269-i*2.7;
  polygon(g,'#163850',[x-9,y],[x,y-35-(i%3)*13],[x+9,y])
 }
 polygon(g,'#ffeece',[240,247],[258,85],[295,85],[315,247]);
 polygon(g,'#de554d',[254,120],[299,120],[303,150],[250,150]);
 polygon(g,'#de554d',[247,177],[306,177],[310,207],[244,207]);
 polygon(g,'#081e4850',[284,85],[295,85],[315,247],[285,247]);
 rect(g,269,213,14,34,'#163754');rect(g,271,156,10,14,'#183858');
 rect(g,249,80,54,10,'#203653');rect(g,257,49,38,31,'#1c3550');
 rect(g,261,53,30,23,'#ffe792');rect(g,274,53,4,23,'#9f7041');
 polygon(g,'#b52e41',[248,49],[276,30],[305,49]);
 rect(g,275,14,3,18,'#24334d');polygon(g,'#ff553a',[278,14],[307,20],[278,25]);
 for(let x=243;x<=309;x+=11)rect(g,x,67,2,14,'#132b41');
 rect(g,242,67,68,2,'#192d47');rect(g,242,80,68,3,'#192d47');
 for(const [x,y,k] of [[115,93,1],[147,78,.75],[379,62,.7],[404,49,.46]]){
  g.save();g.translate(x,y);g.scale(k,k);g.beginPath();g.moveTo(-14,-4);g.quadraticCurveTo(-5,-6,0,2);g.quadraticCurveTo(6,-6,14,-4);g.strokeStyle='#203356';g.lineWidth=3;g.stroke();g.restore()
 }
 rect(g,505,235,3,65,'#143653');
 polygon(g,'#fff2ca',[501,243],[468,296],[501,296]);polygon(g,'#ff835f',[511,251],[511,296],[541,296]);
 polygon(g,'#39243b',[459,300],[550,300],[536,311],[478,311]);
 for(let i=0;i<7;i++)rect(g,468+i*5,317+i*6,60-i*7,2,'#fff1c78c')
}
function subject(name){
 if(art.has(name))return art.get(name);
 const c=document.createElement('canvas');c.width=1200;c.height=800;
 const g=c.getContext('2d');g.scale(2,2);
 if(name==='coast')coast(g);
 if(name==='chart'){
  rect(g,0,0,600,400,'#fff9e8');
  const rows=['Ш  Б','М Н К','Ы М Б Ш','Б К Ы М Н','И Н Ш М К Ы','Н Ш Ы И К Б М','Ш И Н Б К Ы М И','К Н Ш М И Б Ы Н К'];
  let y=14;
  rows.forEach((r,i)=>{
   const size=[92,68,54,43,33,26,19,14][i];
   text(g,r,300,y+size*.54,size,'#0e2032',800);y+=size+5
  });
  rect(g,34,297,54,4,'#31a683');rect(g,512,297,54,4,'#31a683');
  rect(g,34,350,54,4,'#ef6956');rect(g,512,350,54,4,'#ef6956')
 }
 if(name==='saturn'){
  rect(g,0,0,600,400,linear(g,0,400,['#080921','#1e1947','#080b20']));
  for(let i=1;i<=580;i++)point(g,(i*731.3)%600,(i*i*127.39)%400,i%37?.6:1.55,i%4?'#b8defc':'#ffc899');
  g.save();g.translate(300,200);g.rotate(-.27);
  const rings=front=>{
   for(let i=33;i<54;i+=.8){
    if(i>44&&i<46)continue;
    g.beginPath();g.ellipse(0,0,i,i*.26,0,front?0:Math.PI,front?Math.PI:TAU);
    g.strokeStyle=i>46?'#e7d0ac90':i<38?'#aab5c886':'#fff0c8cc';g.lineWidth=.8;g.stroke()
   }
  };
  rings(false);g.save();point(g,0,0,27,'#edc48a');g.clip();
  for(let i=0;i<18;i++)rect(g,-30,i*3-27,60,2,['#93644748','#ffdea0aa','#9a737361','#ffefc591'][i%4]);
  const shade=g.createRadialGradient(-12,-10,5,0,0,28);shade.addColorStop(0,'#ffecb850');shade.addColorStop(.7,'#421e3f33');shade.addColorStop(1,'#291531d0');rect(g,-30,-30,60,60,shade);
  g.restore();rings(true);point(g,75,-14,3,'#efe5c3');point(g,-104,9,2,'#acb8d7');g.restore()
 }
 if(name==='cells'){
  rect(g,0,0,600,400,'#082c44');
  for(let i=-1;i<11;i++)for(let j=-1;j<10;j++){
   const x=i*62+(j%2?31:0),y=45*j+20;
   const gel=g.createRadialGradient(x+8,y,1,x,y,32);gel.addColorStop(0,'#244d75');gel.addColorStop(.8,'#168f91');gel.addColorStop(1,'#8edba6');
   g.beginPath();for(let n=0;n<6;n++){const a=(n+.5)*Math.PI/3;g.lineTo(x+34*Math.cos(a),y+28*Math.sin(a))}
   g.closePath();g.fillStyle=gel;g.fill();g.strokeStyle='#7becbb';g.lineWidth=1.6;g.stroke();
   const u=x+8*Math.sin(i+3*j),v=y+6*Math.cos(2*i+j);
   point(g,u,v,8,'#a6efec');point(g,u,v,7,'#203c79');point(g,u-2,v+2,3,'#d796e0');
   for(let n=0;n<13;n++){const a=n*2.4+i*j;point(g,x+21*Math.cos(a),y+16*Math.sin(a),1.2+(n%3)/3,'#b9ec75')}
  }
 }
 if(name==='rocket'){
  rect(g,0,0,600,400,linear(g,0,400,['#142459','#345ba0','#e196ae']));
  for(let i=0;i<84;i++)point(g,i*79%595,i*i*37%397,i%3+1,'#eee8ffd0');
  point(g,432,124,62,'#ffc075');point(g,413,97,14,'#eaa46d');point(g,448,148,19,'#eea364');
  g.translate(275,192);g.rotate(.39);
  polygon(g,'#ffc155',[-25,98],[0,203],[25,98]);polygon(g,'#fff5b4',[-17,98],[0,170],[16,98]);
  polygon(g,'#f64e52',[-84,136],[-70,41],[0,-20],[70,41],[84,136],[0,73]);
  g.beginPath();g.moveTo(-33,100);g.quadraticCurveTo(-75,-65,0,-160);g.quadraticCurveTo(75,-65,33,100);g.closePath();g.fillStyle='#fffbdd';g.fill();
  polygon(g,'#ff684f',[-34,-92],[0,-160],[34,-92]);
  point(g,0,-30,33,'#285c98');point(g,0,-30,24,'#45c8ec');point(g,-8,-38,8,'white');text(g,'07',0,48,30,'#134073')
 }
 if(name==='arrow'){
  rect(g,0,0,600,400,'#122743');
  for(let x=0;x<600;x+=25)rect(g,x,0,1,400,'#38557d');
  for(let y=0;y<400;y+=25)rect(g,0,y,600,1,'#38557d');
  polygon(g,'#ffc05c',[256,357],[256,156],[175,156],[300,32],[425,156],[344,156],[344,357]);
  text(g,'F',301,250,86,'#442e29',900);point(g,407,310,24,'#63dcff')
 }
 art.set(name,c);return c
}
// A disk of rays through a circular aperture, sampled with equal weights.
// Every point of the source contributes the same defocus disk (paraxial model).
const reducedSources=new WeakMap();
function prefilter(img,width,r){
 if(r<3||!width)return img;
 // Downsample sub-pixel detail before summing displaced samples, to avoid
 // aliasing on small letters and fine lines when the aperture is large.
 const target=clamp(2**Math.ceil(Math.log2(6*width/r)),16,img.width);
 if(target>=img.width)return img;
 if(!reducedSources.has(img))reducedSources.set(img,new Map());
 const levels=reducedSources.get(img);
 if(!levels.has(target)){
  const c=document.createElement('canvas');c.width=target;c.height=Math.round(target*2/3);
  const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(img,0,0,c.width,c.height);
  levels.set(target,c)
 }
 return levels.get(target)
}
function expose(g,img,w,h,width,angle,radius,mirror=false,ax=.5,ay=.5){
 const r=Math.min(Math.max(w,h)*2,radius),n=r<.4?1:r<3?13:r<15?41:89;
 img=prefilter(img,width,r);
 const signX=mirror?-angle:angle;
 g.save();g.translate(w/2,h/2);g.scale(signX,angle);
 g.globalCompositeOperation='lighter';g.globalAlpha=1/n;
 for(let i=0;i<n;i++){
  const d=n===1?0:r*Math.sqrt((i+.5)/n),a=i*2.39996323;
  g.drawImage(img,-width*ax+d*Math.cos(a),-width*2/3*ay+d*Math.sin(a),width,width*2/3);
 }
 g.restore()
}
// Show the orientation of the same field in fixed axes. These are not screens inside the tube.
export function orientation(canvas,p,custom,step){
 const img=custom||subject(p.object);
 canvas.width=180;canvas.height=120;
 const g=canvas.getContext('2d');
 g.translate(90,60);g.scale(step<3?-1:1,step===1?-1:1);
 g.drawImage(img,-90,-60,180,120);
 // Asymmetric fiducial stays legible even with a symmetric subject.
 polygon(g,'#ffb644',[-83,-53],[-46,-53],[-83,-16])
}
export function display(canvas,p,right,custom,time=0){
 const img=custom||subject(p.object),ratio=Math.min(devicePixelRatio,2);
 const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
 if(!w||!h)return;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const g=canvas.getContext('2d');g.clearRect(0,0,w,h);
 const size=Math.min(w,1.5*h);
 if(scope(p)){
  const m=calculate(p),x=p.aimX/100,y=p.aimY/100;
  const zoom=Math.abs(m.mag)/(p.mode==='microscope'?5:1);
  if(!right){
   expose(g,img,w,h,size,1,0);
   g.strokeStyle='#ffd485';g.lineWidth=2*ratio;
   g.beginPath();g.arc(w/2+size*(x-.5),h/2+size*2/3*(y-.5),Math.max(7*ratio,h*.45/zoom),0,TAU);g.stroke()
  }else{
   g.save();g.beginPath();g.arc(w/2,h/2,.485*Math.min(w,h),0,TAU);g.clip();
   expose(g,img,w,h,size*zoom,-1,Math.min(w*.14,m.blur*w/.26),false,x,y);g.restore()
  }
  return
 }
 if(p.mode==='camera'){
  const m=calculate(p),dx=p.video?.15*Math.sin(2.6*(right?Math.floor(time*p.fps)/p.fps:time)):0;
  g.save();g.beginPath();g.rect((w-size)/2,(h-size*2/3)/2,size,size*2/3);g.clip();
  expose(g,img,w,h,right?size*10*Math.abs(m.mag):size,right&&p.raw?-1:1,right?m.blur*size/3.6:0,false,.5+dx);
  if(right){g.fillStyle=m.light<1?'rgba(0,0,0,'+(1-Math.sqrt(m.light))+')':'rgba(255,255,255,'+Math.min(.5,(m.light-1)*.14)+')';g.fillRect(0,0,w,h)}
  g.restore();return
 }
 if(p.mode==='projector'&&right&&!p.lamp)return;
 if(p.mode==='eye'){
  const r=vision(p,right&&p.glasses);
  const width=(p.object==='chart'?size*.92:Math.max(w,h*1.5))*r.scale;
  expose(g,img,w,h,width,1,r.angularBlur*w/.115);return
 }
 if(p.mode==='binoculars'){
  const b=binocular(p);
  if(!right){
   expose(g,img,w,h,size,1,0);
   const cx=w/2+size*(p.aimX/100-.5),cy=h/2+size*2/3*(p.aimY/100-.5);
   const radius=clamp(Math.min(w*.306,h*.47)/Math.max(Math.abs(b.mag),1),9*ratio,h*.43);
   for(const [color,lineWidth] of [['#09152bcc',3],['#ffe9ac',1.5]]){
    g.strokeStyle=color;g.lineWidth=lineWidth*ratio;g.beginPath();g.arc(cx,cy,radius,0,TAU);g.stroke();
    g.beginPath();g.moveTo(cx-6*ratio,cy);g.lineTo(cx+6*ratio,cy);g.moveTo(cx,cy-6*ratio);g.lineTo(cx,cy+6*ratio);g.stroke()
   }
   return
  }
  g.save();
  const r=Math.min(w*.306,h*.47);
  g.beginPath();
  for(const x of [w/2-r*.59,w/2+r*.59]){g.moveTo(x+r,h/2);g.arc(x,h/2,r,0,TAU)}
  g.clip();
  expose(g,img,w,h,size*Math.max(.2,Math.abs(b.mag)),b.mag<0?-1:1,b.blur*w/.25,false,p.aimX/100,p.aimY/100);
  g.restore();return
 }
 const m=camera(p);
 const field=p.virtual&&m.mag!==null?Math.max(18,9*Math.abs(m.mag)):18;
 function marks(factor){
  if(!projection(p)||!p.rays||right&&!m.sharp)return;
  for(const i of [1,-1]){
   if(p.point&&p.point!==(i>0?1:2))continue;
   const y=h/2-i*(p.flip?-1:1)*2.35*size/field*factor;
   point(g,w/2,y,4.5*ratio,'#182439');point(g,w/2,y,3.2*ratio,i>0?'#ff9566':'#63dbff')
  }
 }
 if(!right){expose(g,img,w,h,size*8/field,p.flip?-1:1,0);marks(1);return}
 if(p.virtual&&m.type==='infinity')return;
 const mag=p.virtual?m.mag:m.screenMag;
 // Object is 8 cm wide, same scale on the left and right. Crop outside the frame.
 const width=size*8/field*Math.abs(mag),radius=p.virtual?0:m.blur*size/field;
 expose(g,img,w,h,Math.min(width,100*size),(mag<0?-1:1)*(p.flip?-1:1),radius,m.mirror);marks(mag)
}
