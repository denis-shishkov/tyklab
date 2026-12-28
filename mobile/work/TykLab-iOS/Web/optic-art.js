import {fmt,signed,rad} from './optic-model.js'
const sun='#ffce70',ice='#69eff5',rose='#ff96b9',white='#dfedff',gray='#7f9abd'
const ln=(x,y,X,Y,c=gray,w=1.5,d='')=>`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${d||'none'}"/>`
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const box=(x,y,w,h,c,r=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const path=(d,c,w=1.6,fill='none')=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="${fill}" stroke-linejoin="round"/>`
const text=(x,y,t,c=white,n=15,a='middle')=>`<text x="${x}" y="${y}" text-anchor="${a}" fill="${c}" font-size="${n}" font-weight="750" stroke="#0a182e" paint-order="stroke" stroke-width="4">${t}</text>`
const glow=(x,y,c)=>dot(x,y,13,c+'20')+dot(x,y,8,c+'48')+dot(x,y,4.5,c)
const dash=(x,y,X,Y,c=gray)=>ln(x,y,X,Y,c,1.5,'5 5')
const arrow=(x,y,X,Y,c=sun,w=2)=>{
 const a=Math.atan2(Y-y,X-x)/rad
 return ln(x,y,X,Y,c,w)+`<path d="M-5 -4L5 0L-5 4Z" fill="${c}" transform="translate(${x*.46+X*.54} ${y*.46+Y*.54}) rotate(${a})"/>`
}
const eye=(x,y)=>path(`M${x-19} ${y}q19 -24 38 0q-19 24 -38 0`,white,2,'#a8e8fd')+dot(x,y,9,'#237fae')+dot(x,y,5,'#081331')+dot(x+3,y-3,2,white)
const target=(key,x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent" data-move="${key}"/>`
const lens=(x,y,h,r,minus=false)=>path(minus?
 `M${x-r} ${y-h}h${r*2}Q${x-r+6} ${y} ${x+r} ${y+h}h-${r*2}Q${x+r-6} ${y} ${x-r} ${y-h}Z`:
 `M${x} ${y-h}q${r*2} ${h} 0 ${2*h}q${-r*2} -${h} 0 -${2*h}Z`,ice,1.6,'#43cce646')
const axis=y=>dash(6,y,394,y)
function beam(s,p,lab){
 const y=114,x=200,k=3.45,X=x+p.F*k
 let z=axis(y)+lens(x,y,76,6+180/Math.abs(p.F),p.F<0)
 for(const h of [-52,-26,0,26,52]){
  z+=arrow(9,y+h,x,y+h,sun,1.7)
  const dx=Math.min(190,Math.abs(p.F)*k*(p.F<0 ? .58 : 1.75))
  z+=arrow(x,y+h,x+dx,y+h*(1-dx/(p.F*k)),ice,1.7)
  if(p.F<0)z+=dash(x,y+h,X,y,rose)
 }
 z+=glow(X,y,p.F<0?rose:ice)+text(200,24,p.F>0?'Собирающая линза':'Рассеивающая линза')
 for(let j=-50;j<=50;j+=5){
  const u=x+j*k
  z+=ln(u,203,u,203+(j%10?5:10))
  if(!(j%10))z+=text(u,231,fmt(j),gray,13)
 }
 z+=text(398,208,'см',white,13,'end')
 if(lab){
  const a=x+s.v*k
  z+=ln(a,46,a,210,sun,2.4)+box(a-12,185,24,17,sun,6)+text(a,44,'↔',sun,22)+target('v',a-23,24,46,203)
 }else z+=text(X,y-14,'F',white,17)+ln(X,190,x,190,white)+text((x+X)/2,184,signed(p.F)+' см')
 return z
}
function refract(s,p,inside){
 const y=118,A=s.a*rad,B=p.b*rad
 // The pencil stays fixed. The incidence point moves to keep the very same tip on the ray.
 const tipX=272,tipY=162,stickX=tipX+.46*(tipY-y)
 const x=inside?200:tipX-(tipY-y)*Math.tan(B)
 const dx=Math.sin(A)*98,dy=Math.cos(A)*98
 const a=inside?1:-1
 const medium=inside?['Стекло','Вода'][s.solid]:['Вода','Стекло','Воздух'][s.water]
 let z=box(0,y,400,130,medium==='Воздух'?'#152a4033':'#137ca644')+ln(0,y,400,y,ice)+dash(x,5,x,239)+text(12,25,'Воздух',white,15,'start')+text(12,233,medium,ice,15,'start')+text(390,25,'Нормаль ⋮',gray,13,'end')
 z+=dash(x,y,x+dx,y-a*dy)+arrow(x-dx,y+a*dy,x,y,sun,2.6)+glow(x-dx,y+a*dy,sun)
 if(p.b!==null)z+=arrow(x,y,inside?x+Math.sin(B)*112:tipX,inside?y-a*Math.cos(B)*112:tipY,ice,3)
 if(inside)z+=arrow(x,y,x+dx,y+a*dy,p.b===null?sun:rose,p.b===null?3:1.3)
 z+=text(inside?100:38,y+a*53,s.a+'°',sun,17)+text(inside?301:352,y-a*58,p.b===null?'Нет выхода':fmt(p.b,1)+'°',ice,17)
 if(!inside){
  // Reverse the viewing ray from the submerged pencil tip back towards the observer.
  z+=ln(stickX+31.28,50,stickX,y,'#ffb45c',7)+ln(stickX,y,tipX,tipY,s.water===2?'#ffb45c':'#b8845277',7)+dot(tipX,tipY,4,sun)
  if(s.water!==2){
   const apparent=y+(s.a?(tipX-x)/Math.tan(A):(tipY-y)/p.nt)
   z+=dash(x,y,tipX,apparent,white)+ln(stickX,y,tipX,apparent,rose,4)+dot(tipX,apparent,4,rose)
  }
 }
 return z+glow(x,y,white)
}
function imaging(s,p){
 const y=119,x=199,k=4.36,h=14,X=x-s.u*k,E=x+s.v*k
 let z=axis(y)+lens(x,y,82,12)+text(x,23,'F = 10 см',ice)
 for(const n of [-2,-1,1,2])z+=dot(x+10*k*n,y,3,ice)
 z+=ln(X,y,X,y-h,sun,4)+path(`M${X-6} ${y-h+7}l6 -9l6 9`,sun,3)
 for(const a of [0,h]){
  const slope=(h-a)/s.u+a/10
  z+=ln(X,y-h,x,y-a,sun,2)+ln(x,y-a,E,y-a+slope*s.v,ice,2)
  if(p.v>s.v&&p.v<=42)z+=dash(E,y-a+slope*s.v,x+p.v*k,y-a+slope*p.v,ice)
  if(p.v<0)z+=dash(x,y-a,Math.max(4,x+p.v*k),y-a+slope*Math.max(-195/k,p.v),rose)
 }
 if(Number.isFinite(p.v)&&Math.abs(p.v)<=42)z+=ln(x+p.v*k,y,x+p.v*k,y-h*p.m,p.v<0?rose:ice,3,p.v<0?'4 3':'')+glow(x+p.v*k,y-h*p.m,p.v<0?rose:ice)
 z+=ln(E,40,E,199,white,3)+ln(E,y-h+h*s.v/10,E,y+h*s.v/s.u,ice,7)
 for(const n of [-2,-1,1,2]){
  const Xf=x+10*k*n,dx=Math.abs(Xf-(n<0?X:E))<13?(n<0?-13:13):0
  z+=text(Xf+dx,y+37,Math.abs(n)===2?'2F':'F',gray,13)
 }
 if(p.sharp)z+=path(`M${E-6} ${y-h*p.m-7}l6 9l6 -9`,ice,3)
 for(const [key,u,c] of [['u',X,sun],['v',E,ice]])z+=box(u-17,204,34,17,c,7)+text(u,241,s[key]+'',c,15)+target(key,u-21,35,42,205)
 return z+text(9,24,'Предмет',sun,14,'start')+text(391,24,'Экран',white,14,'end')
}
export function draw(id,s,p){
 let z=''
 switch(id){
 case 'b45':{
  const c=117+(10-s.y)*7,l=s.on?sun:gray
  z=box(148,7,10,c-14,gray)+box(148,c+7,10,224-c,gray)+glow(44,117,l)+box(20,105,19,24,l)+text(13,164,'Лампа',l,15,'start')+eye(237,45)
  if(!s.wall)z+=box(309,93,9,95,p.seen?white:gray)
  if(s.on)z+=arrow(44,117,p.pass?310:148,117)
  if(p.seen)z+=glow(310,117,white)+arrow(310,117,237,45,ice)+ln(310,117,282,40,ice)+ln(310,117,218,180,ice)
  z+=text(153,c-12,'↕',ice,21)+text(312,213,'Карточка',white)+target('y',123,0,60,244)
  break
 }
 case 'b46':{
  const y=122,x=30,u=x+s.d*5.45,X=357,k=3.7
  z=box(X,5,22,234,'#ffecb6')
  for(let i=-118;i<=118;i++){
   const h=s.h*k/2,m=s.d/60
   const vis=h?1-Math.max(0,Math.min(h,(5*k-i*m)/(1-m))-Math.max(-h,(-5*k-i*m)/(1-m)))/(2*h):+(Math.abs(i*m)>5*k)
   z+=box(X,y+i,22,1.2,'rgba(8,19,43,'+(1-vis)+')',0)
  }
  for(const a of new Set([-1,1]))for(const b of [-1,1]){
   const h=a*s.h*k/2
   z+=ln(x,y+h,X,y+h+(b*5*k-h)*60/s.d,sun,1.3)
  }
  z+=ln(x,y-s.h*k/2,x,y+s.h*k/2,sun,7)+glow(x,y,sun)+dot(u,y,5*k,'#6384a5')+dot(u-3,y-4,5*k-5,'#355474')+text(12,26,'Лампа',sun,15,'start')+text(X-6,26,'Стена',white,15,'end')+text(u,168,'↔',ice,22)+target('d',u-24,62,48,114)
  break
 }
 case 'b41':{
  const x=42+311*(1-Math.abs(1-p.travel))
  z=dot(41,121,31,'#286aa8')+path('M19 101l17 -7 18 18 -15 5 -6 22 -12 -16Z','#75ddbd',1,'#42b898')+text(41,181,'Земля')+text(351,181,['Луна','Спутник','Солнце'][s.path])
  z+=s.path===1?box(316,113,74,16,'#6192bb')+box(343,100,20,42,white):dot(353,121,s.path?35:23,s.path?sun:'#b4bfce')+(s.path?'':dot(346,110,5,gray)+dot(361,128,8,gray))
  z+=arrow(42,112,353,112,sun)+(s.echo?arrow(353,133,42,133,ice):'')+glow(x,p.travel>1?133:112,white)+text(200,47,fmt(p.elapsed,3)+' с',ice,24)+text(200,222,p.dist.toLocaleString('ru-RU')+' км')
  break
 }
 case 'b47':{
  const a=s.a*rad,h=s.d*4,x=96,X=x+h*Math.tan(a),y=121
  z=box(8,y,384,6,'#79cfee')+box(8,y+6,384,106,'#21427066')+ln(x,y-h,x,y,sun)+dash(x,y,x,y+h,rose)+dot(x,y-h,5,sun)+dot(x,y+h,5,rose)
  for(const v of [X, x+(X-x)*.35+(!s.a?44:0)]){
   z+=arrow(x,y-h,v,y)+arrow(v,y,v+(v-x)*104/h,y-104,ice)+dash(v,y,x,y+h,rose)
  }
  if(s.a>1){
   const dx=Math.sin(a)*29,dy=Math.cos(a)*29
   z+=path(`M${X-dx} ${y-dy}A29 29 0 0 1 ${X} ${y-29}`,sun)+path(`M${X} ${y-29}A29 29 0 0 1 ${X+dx} ${y-dy}`,ice)
  }
  z+=dash(X,9,X,225)+text(8,21,'Точка',sun,14,'start')+text(8,228,'Образ',rose,14,'start')+text(387,149,'Зеркало',ice,14,'end')+text(388,26,s.a+'° = '+s.a+'°',white,15,'end')
  break
 }
 case 'b48':case 'z22':z=refract(s,p,id==='z22');break
 case 'b49':case 'l7':z=beam(s,p,id==='l7');break
 case 'b50':z=imaging(s,p);break
 case 'eye':{
  const x=103,X=334,y=120,v=p.v*11.55
  z=path('M103 60C179 -9 334 7 334 120S179 249 103 180Q59 120 103 60Z','#83a7bd',3,'#2c506945')+path('M304 51Q364 120 304 189',rose,5)+axis(y)+lens(x,y,60,10+s.acc*1.6)+text(12,25,'Глаз + очки',ice,14,'start')+text(388,26,'Сетчатка',rose,14,'end')
  for(const h of [-45,-22,22,45]){
   z+=arrow(5,y+h*(1-s.near*.034),x,y+h)+ln(x,y+h,X,y+h*(1-231/v),ice,2)
   if(v>231)z+=dash(X,y+h*(1-231/v),x+v,y,ice)
  }
  z+=glow(x+v,y,p.sharp?ice:sun)+text(200,231,p.sharp?'На сетчатке':v<231?'Перед сетчаткой':'За сетчаткой',white,16)
  break
 }
 case 'b55':{
  z=path('M16 12H209V132H385M16 106H91V231H385','#537490',5)+box(20,129,57,110,'#36516b')+eye(354,182)+arrow(15,56,150,56)
  const mirror=(y,a,key)=>{const dx=49*Math.cos(a*rad),dy=49*Math.sin(a*rad)
   return ln(150-dx,y-dy,150+dx,y+dy,white,5)+glow(150,y,ice)+text(226,y-13,a+'° ↔',ice,16)+target(key,100,y-46,104,96)}
  if(p.hit){
   const slope=Math.tan(p.out*rad)
   const endX=p.ey<132?Math.max(209,p.x+(132-p.y)/slope):p.ey>231?p.x+(231-p.y)/slope:354
   z+=arrow(150,56,p.x,p.y,ice)+arrow(p.x,p.y,endX,p.y+(endX-p.x)*slope,sun)
  }else{
   const dx=175/Math.tan(s.a*2*rad)
   const dy=Math.abs(dx)>59?175*59/Math.abs(dx):175
   z+=arrow(150,56,150+dy/Math.tan(s.a*2*rad),56+dy,ice)
  }
  z+=mirror(56,s.a,'a')+mirror(182,s.b,'b')+text(22,39,'Вход',sun,14,'start')
  break
 }
 case 'z23':{
  const x=105,y=122,X=x+s.v*2.35,v=p.v*2.35,h=s.ap?16:48
  z=box(101,39,259,167,'#213859')+axis(y)+lens(x,y,63,13)+box(99,39,12,83-h,gray)+box(99,y+h,12,83-h,gray)+text(101,25,'Объектив',ice)+text(389,25,'Матрица',white,14,'end')
  for(const j of [-1,-.5,.5,1]){
   z+=ln(6,y+j*h*(1-99/(2.35*p.u)),x,y+j*h,sun,s.ap?1:2.4)+ln(x,y+j*h,X,y+j*h*(1-s.v/p.v),ice,s.ap?1:2.4)
   if(s.v<p.v)z+=dash(X,y+j*h*(1-s.v/p.v),x+v,y)
  }
  z+=ln(X,52,X,196,white,4)+glow(x+v,y,sun)+text(X,226,'↔',ice,23)+target('v',X-22,39,44,201)
  break
 }
 }
 return z
}
export function svg(id,s,p){return '<svg class="opArt" viewBox="0 0 400 246" aria-hidden="true">'+draw(id,s,p)+'</svg>'}
