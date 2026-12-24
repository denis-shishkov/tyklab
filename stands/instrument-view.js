import {clamp,fmt,projection,scope} from './image-model.js';
const warm='#ff9566',cool='#63dbff',mint='#72f8b8',gold='#ffd07e';
export const trackable=p=>projection(p)||scope(p)||p.mode==='camera';
function pulse(g,points,t,color,dot){
 if(t<0||t>=1)return;
 const i=Math.floor(t*(points.length-1)),u=t*(points.length-1)-i;
 const [x,y]=points[i],[X,Y]=points[i+1];
 g.save();g.shadowBlur=14;g.shadowColor=color;
 dot(g,x+(X-x)*u,y+(Y-y)*u,4,'#fff');g.restore()
}
export function drawInstrument({g,p,w,h,y,m,small,handles,progress},tools){
 const {line,lens,dot,ray,label,guide,arrow}=tools;
 const sz=small?10:12;
 if(scope(p)){
  const micro=p.mode==='microscope',xo=w*(micro?.24:.155);
  const sx=(w*.85-xo)/Math.max(p.length,m.v+1,10);
  const xi=xo+m.v*sx,xe=xo+p.length*sx,src=.082*w;
  const radius=h*.19*(micro?1:p.aperture/4);
  const H=h*.089,spot=y+H;
  label(g,'Объектив',xo,16,cool,sz);
  if(micro){
   arrow(g,src,y,y-H/p.micro,warm,3);label(g,'Препарат',src,h-14,warm,sz)
  }
  g.save();g.beginPath();g.rect(0,29,w,h-58);g.clip();
  if(p.rays)for(const i of [-1,0,1]){
   const height=radius*i,Y=y-height,angle=(spot-Y)/(xi-xo);
   const v=Y+angle*(xe-xo),slope=angle-(v-y)/(m.fe*sx);
   const path=[[micro?src:0,micro?y-H/p.micro:Y-H*xo/(xi-xo)],[xo,Y],[xe,v],[w,v+slope*(w-xe)]];
   const color=i===0?warm:cool;
   for(let j=0;j<3;j++)ray(g,...path[j],...path[j+1],color);
   pulse(g,path,progress,color,dot)
  }
  g.restore();
  lens(g,xo,y,radius+8,true);lens(g,xe,y,.235*h,true);
  if(xi<xe){arrow(g,xi,y,spot,mint,2);dot(g,xi,spot,4,mint)}
  if(p.scale){
   dot(g,xi,y,3.8,gold);
   if(xe>m.fe*sx)dot(g,xe-m.fe*sx,y,3,mint);
   if(Math.abs(xi-xo)>70)label(g,xi<xe?'Образ':'Фокус объектива',Math.min(w-72,xi),16,mint,sz)
  }
  guide(g,xe,h,cool);handles.push({key:'length',x:xe,step:1/sx});
  label(g,'Окуляр',xe,h-14,cool,sz);
  if(!micro||xe-src>150)label(g,fmt(p.length,2)+' см',(xo+xe)/2,h-14,gold,sz);
  return
 }
 const camera=p.mode==='camera',u=camera?p.distance:p.u,v=camera?p.sensor:p.screen;
 const focus=m.v,F=camera?p.focal:p.f,D=camera?m.diameter:p.diameter;
 const src=w*(camera?.115:.225),end=w*.892;
 // The camera is drawn with an expanded sensor side, and the slide is
 // shown large enough to touch. Rays are computed in physical coordinates.
 const x=src+(end-src)*clamp(u/(u+v),.24,.64),sx=(end-x)/v;
 const H=camera?10:2.35,mag=v/u;
 const sy=(y-37)/Math.max(H*1.14,H*mag*1.13,D*.65,Math.min(18,m.blur+H*mag));
 const flip=!camera&&p.flip?-1:1,top=y-sy*H,bottom=y+sy*H;
 const lit=camera||p.lamp;
 const lamp=w*.076;
 if(!camera){
  const r=Math.min(w*.039,h*.089);
  if(lit){
   const halo=g.createRadialGradient(lamp,y,0,lamp,y,4*r);
   halo.addColorStop(0,'#ffec9abd');halo.addColorStop(1,'#ffb34700');dot(g,lamp,y,4*r,halo);
   g.beginPath();g.moveTo(lamp,y-r);g.lineTo(src,top-5);g.lineTo(src,bottom+5);g.lineTo(lamp,y+r);g.fillStyle='#ffcb643b';g.fill()
  }
  line(g,lamp-r*.65,y+1.25*r,lamp+r*.65,y+1.25*r,'#8e9bb5',5);
  dot(g,lamp,y,r,lit?'#fff5b4':'#687894');
  label(g,'Лампа',lamp,h-15,gold,sz)
 }
 line(g,src,top-5,src,bottom+5,'#daeaf8',6);
 guide(g,end,h,m.sharp?mint:cool);
 line(g,end,33,end,h-35,m.sharp?mint:cool,4);
 const peak=x+sx*focus;
 if(p.scale){
  for(const [fx,txt] of [[x-(x-src)*F/u,'F'],[x+sx*F,'F']]){
   if(fx>6&&fx<w-6){dot(g,fx,y,3,gold);label(g,txt,fx,y+16,gold,sz)}
  }
  if(!camera&&x-src>56)label(g,fmt(u)+' см',(src+x)/2,h-15,'#bfd5e6',sz);
  if(end-x>98)label(g,fmt(v,2)+' см',(x+end)/2,h-15,'#bfd5e6',sz)
 }
 for(const i of [1,-1]){
  const color=i>0?warm:cool,S=H*flip*i,Y=y-sy*S,img=y+sy*S*mag;
  const on=lit&&p.rays&&(camera||!p.point||p.point===(i>0?1:2));
  g.save();g.beginPath();g.rect(0,27,w,h-55);g.clip();
  if(on){
   if(!camera)ray(g,lamp,y,src,Y,gold);
   for(const j of [-1,0,1]){
    const a=j*D/2,exit=(a-S)/u-a/F;
    const path=[[src,Y],[x,y-sy*a],[end,y-sy*(a+v*exit)]];
    for(let n=0;n<2;n++)ray(g,...path[n],...path[n+1],color);
    if(!camera)path.unshift([lamp,y]);
    pulse(g,path,progress,color,dot)
   }
   if(focus>0&&peak<end-6)dot(g,peak,y+sy*S*focus/u,4,color)
  }
  dot(g,src,Y,5,color);
  if(lit){
   const spread=Math.max(2,m.blur*sy);
   line(g,end,img-spread,end,img+spread,color,7);dot(g,end,img,4.5,color)
  }
  g.restore()
 }
 lens(g,x,y,Math.min(y-32,Math.max(26,D*sy/2+9)),true);
 label(g,camera?'Сцена':'Слайд',src,15,gold,sz);
 label(g,camera?'Объектив':'Линза',x,h-14,cool,sz);
 label(g,camera?'Матрица':'Экран',end,h-14,mint,sz);
 if(!camera){
  handles.push({key:'u',x:src,step:-u/(x-src)},{key:'lens',x,step:1/sx})
 }
 handles.push({key:camera?'sensor':'screen',x:end,step:1/sx})
}
