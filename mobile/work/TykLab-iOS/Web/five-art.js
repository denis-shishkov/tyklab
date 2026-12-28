import {models,rod,clamp} from './five-model.js'
export const fmt=(n,d=1)=>Number(n.toFixed(d)).toString().replace('.',',').replace('-','−')
const {abs,min,max,sqrt,cos,sin,PI}=Math
const n=(count,f)=>Array.from({length:count},(_,i)=>f(i)).join('')
const C='#66e6ee',O='#ffc46d',W='#edf8ff',M='#aec6df',R='#ff8c76',V='#b8a4ff'
const path=(d,c,w=2,fill='none',other='')=>`<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${other}/>`
const text=(x,y,t,c=W,size=14,anchor='middle')=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="700" fill="${c}" text-anchor="${anchor}">${t}</text>`
const dot=(x,y,r,c,extra='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${extra}/>`
const box=(x,y,w,h,r,c,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${extra}/>`
const group=(x,y,s,extras='')=>`<g transform="translate(${x} ${y})" ${extras}>${s}</g>`
const grad=(id,colors,vert=0)=>`<linearGradient id="${id}" x2="${vert?0:1}" y2="${vert?1:0}">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
const defs=grad('steel',['#6e889f','#d8eaf5','#839bb4','#324e6d'],1)+grad('blue',['#143e61','#327ea1','#0d4169'],1)+
 grad('pane',['#447fa466','#c9fcff33','#31658722','#c9fcff55'])+grad('cube',['#e8ffff','#86e4fc','#388acc'],1)+
 grad('orange',['#ffd889','#f88656','#842b2e'],1)+grad('iris',['#7df6e8','#277c98','#254269'],1)+
 '<radialGradient id="shine"><stop stop-color="#ffdf81" stop-opacity=".85"/><stop offset="1" stop-color="#ffad38" stop-opacity="0"/></radialGradient>'
const etched=(x,y,w,h)=>box(x,y,w,h,10,'#091625a8','stroke="#34516a"')
const heatColor=temp=>`hsl(${clamp(195-180*(temp-20)/45,12,195)} 80% 64%)`
const labgrid=n(18,i=>path('M'+(i*25)+' 0v276','#a5d5ff0a',1))+n(12,i=>path('M0 '+i*25+'h420','#a5d5ff0a',1))
function cube(x,y,size,angle){
 return group(x,y,`<g transform="rotate(${angle}) scale(${size/40})">`+box(-19,-19,38,38,7,'url(#cube)','stroke="#c5feff" stroke-width="1.4"')+
 path('M-16 -11L-8 -16H11L-6 -9L-13 8Z','none',0,'#ffffff90')+path('M-13 13H7L14 0L13 13Z','none',0,'#268ace75')+dot(5,-5,2,'#efffff')+dot(0,0,1.3,'white')+'</g>')
}
function meltArt(s,a){
 const {water,temp,melt:f,start,end}=a
 const level=207-87*f,sz=39*Math.cbrt(1-f),base=level+min(207-level,sz*1.35)
 const Y=t=>132-t*3.35,X=t=>222+176*t/430
 const top=Y(temp)
 const chart=etched(176,42,237,196)+text(191,65,'Температура, °C',M,13,'start')+
 [10,0,-10].map(v=>path(`M222 ${Y(v)}H398`,'#354f68',1)+text(215,Y(v)+4,fmt(v),M,12,'end')).join('')+
 path('M222 82V178H399','#698199',1)+path(`M${X(start)} 132H${X(end)}`,'#63523a',9)+
 path(`M222 ${Y(-10)}L${X(start)} 132H${X(end)}L${X(43000/s.p)} ${Y(7500/420)}`,'#617c93',2,'none','stroke-dasharray="4 4"')+
 path(`M222 ${Y(-10)}L${X(min(s.t,start))} ${Y(min(0,temp))}L${X(min(s.t,end))} ${Y(min(0,temp))}L${X(s.t)} ${top}`,C,3)+
 path(`M${X(s.t)} ${top}V178`,O,1,'none','stroke-dasharray="3 4"')+dot(X(s.t),top,5,O,'stroke="#fff" stroke-width="2"')+
 text(222,194,'0',M,12)+text(X(end),194,fmt(end,0),M,12)+text(290,219,fmt(s.t,0)+' с',O,16)+text(399,219,'430 с',M,12,'end')
 const probe=box(143,43,13,157,6,'#23384a','stroke="#b8d7e9" stroke-width="2"')+dot(149.5,194,8,R)+
 box(146,132-temp*3,7,63+temp*3,3,R)+n(8,i=>path(`M158 ${72+15*i}h${i%2?4:8}`,M,1.3))
 const zoom=etched(176,42,237,196)+text(295,65,'Частицы · схема',M,14)+n(48,i=>{
  const solid=i>=Math.round(f*48),x=204+i%8*26,y=84+Math.floor(i/8)*21
  return dot(x+(solid?1:7)*sin(i*35+s.t*.7),y+(solid?1:7)*cos(i*121+s.t*.4),6,solid?'#c9f8ff':'#55c9ff')
 })+text(295,222,'Лёд '+fmt(100-water,0)+' г   ·   Вода '+fmt(water,0)+' г',W,13)
 return text(14,25,'100 г',M,15,'start')+text(148,25,fmt(temp)+' °C',C,18)+text(399,25,f===0?'Лёд':f===1?'Вода':'Идёт плавление',O,15,'end')+
 box(14,65,112,144,14,'url(#pane)')+
 (f?box(15,level,110,208-level,5,'url(#blue)'):'')+
 (sz>0?n(6,i=>cube(32+i%3*37,base-sz*(.53+Math.floor(i/3)*.95),sz,[8,-7,4,-12,6,9][i])):'')+
 (f?box(15,level,110,208-level,5,'#2094df55')+path(`M16 ${level}q24 -4 55 0t54 0`,'#73f2ff',2.4):'')+
 path('M9 61L14 71V197Q14 210 27 210H114Q127 210 127 197V63M12 63H129','#b9efff',2.2)+path('M21 76V192','#ffffff60',3)+
 n(5,i=>path(`M114 ${111+i*18}h11`,W,1.1))+box(9,220,123,24,7,'url(#steel)')+box(18,225,65,13,4,'#0e2032')+
 text(50,236,fmt(s.p,0)+' Вт',O,12)+dot(115,232,5,s.t*s.p>=43000?M:R)+path('M20 216H120',R,5)+probe+
 (s.zoom?zoom:chart)
}
function heatArt(s,h){
 const {t,side,ink}=s
 let rods=box(14,42,48,66,8,'url(#orange)')+text(38,81,'80°','#481c19',15)
 for(const [i,title,diff,temp] of [[0,'Медь',.00011,h.copper],[1,'Стекло',.00000055,h.glass]]){
  const y=45+i*40
  rods+=box(60,y,244,18,4,'url(#steel)')+n(60,j=>box(61+j*4,y+2,4.4,12,0,heatColor(rod(t,j/59,diff))))+
    path(`M62 ${y+4}h237`,'#ffffff77',1.5)+text(71,y-5,title,W,13,'start')+dot(303,y+9,6,W)+path(`M310 ${y+9}h11`,M,2)+text(326,y+14,fmt(temp)+' °C',heatColor(temp),16,'start')
 }
 
 const shade=v=>'rgb('+[25+4.4*(v-20),84+.55*(v-20),139-1.6*(v-20)].map(Math.round).join(',')+')'
 const colors=[shade(h.up),shade(h.avg),shade(h.down)]
 const arrow=(x,y,j)=>path(`M${x-5} ${y-j*4}l5 ${j*6} 5 ${-j*6}`,j>0?C:O,2)
 const flow='M63 226C26 219 29 166 62 165H183C219 165 217 226 184 226Z'
 const traced=side? n(13,i=>dot(60+i*10+sin(i+5*t)*2,166+min(t*.07,35)*sin(i*5)**2,3,'#ecbcff')):
 n(22,i=>{let a=2*PI*i/22+t*.045;return dot(124+78*cos(a),196+28*sin(a),3,i<10?'#9ae5ff':'#f3acff')})
 return rods+text(402,25,'Стержни · 10 см',M,13,'end')+
 path('M14 121H406','#31506a',1)+grad('pool',colors,1)+box(20,151,210,90,10,'url(#pool)')+
 path('M20 140V231Q20 242 31 242H219Q230 242 230 231V140M21 151H229','#b7edff',2)+
 (side||!t?'':path(flow,'#dcfaff88',2,'none','stroke-dasharray="6 5"')+arrow(40,196,-1)+arrow(209,196,1))+
 (ink?(!t?n(12,i=>dot(48+3*i,162+sin(i)*4,3,V)):traced):'')+
 box(20,side?139:244,95,8,4,'url(#orange)')+text(225,141,'60 Вт',O,13,'end')+text(279,158,'Сверху',M,13,'start')+text(279,180,fmt(h.up)+' °C',W,19,'start')+
 text(279,214,'Снизу',M,13,'start')+text(279,236,fmt(h.down)+' °C',W,19,'start')+
 [170,226].map(y=>dot(225,y,4,O)+path(`M230 ${y}H264`,O,1.5)).join('')
}
function wire(d,i,t){
 const length=32
 return path(d,'#41637c',5)+(!i?'':path(d,C,2)+path(d,W,4,'none',`stroke-dasharray="1 ${length-1}" class="fCharge" style="--period:${length/(90*i)}s"`))
}
function source(x,y,u){
 return group(x,y,path('M-6 -19V19',O,4)+path('M6 -11V11',W,5)+text(-18,-10,'+',O)+text(16,-11,'−',W)+text(30,-9,fmt(u)+' В',W,13,'start'))
}
function meter(x,y,key,label,col){
 return group(x,y,box(-35,-29,70,58,8,'url(#steel)')+box(-32,-26,64,52,6,'#162a3d')+
  text(0,-6,key,col,17)+box(-28,0,56,20,3,'#050f1b')+text(0,15,label,col,15)+dot(-30,0,3,key==='V'?C:R)+dot(30,0,3,key==='V'?R:C))
}
function ohmArt(s,a,clock){
 const X=u=>275+u*10,Y=i=>203-i*70
 const values=s.points.concat([[a.v,a.i]])
 let graph=etched(239,11,174,238)+text(251,34,'I, А',C,14,'start')+text(402,238,'U, В',O,13,'end')
 for(const v of [0,.5,1,1.5,2])graph+=path(`M275 ${Y(v)}H395`,'#29425a',1)+text(267,Y(v)+4,fmt(v),M,12,'end')
 for(const u of [0,3,6,9,12])graph+=path(`M${X(u)} 63V203`,'#29425a',1)+text(X(u),219,u,M,12)
 graph+=path('M275 52V203H400',M,1.5)+path(`M275 203L395 ${Y(12/s.r)}`,C,2.4)+
 values.map(([v,i],j)=>dot(X(v),Y(i),j===values.length-1?6:4,j===values.length-1?O:V,'stroke="#15293d" stroke-width="1.4"')).join('')
 return graph+wire('M113 232H26V41H90M150 41H213V183H154M85 183H60V204H184V232H125',a.i,clock)+
 
 path('M60 183V119H180V183',O,2)+dot(60,183,5,O)+dot(180,183,5,O)+
 box(85,170,69,26,4,'#c7aa82','stroke="#ffe3a2" stroke-width="2"')+text(120,189,s.mystery?'? Ом':fmt(s.r)+' Ом','#382716',15)+
 meter(120,41,'A',fmt(a.i,3),C)+meter(120,119,'V',fmt(a.v),O)+source(119,232,s.u)+
 
 '<g data-action="switch" style="cursor:pointer">'+box(2,70,53,70,6,'transparent')+
 path('M26 87V123','#102138',8)+path(s.on?'M26 123V87':'M26 123L9 88',O,4)+dot(26,87,5,W)+dot(26,123,5,W)+'</g>'
}
function bulb(x,y,power,removed){
 const gl=sqrt(power/12)
 const shell=box(-12,10,24,16,3,'url(#steel)')+n(3,i=>path(`M-12 ${13+i*5}h24`,'#42556b',1.8))+
 path('M-10 10Q-11 5 -17 -2A21 21 0 1 1 17 -2Q11 5 10 10Z',power?'#ffde84':'#9ebedc',2,power?'#ffcc6d55':'#709cb030')+
 path('M-6 10V-9M6 10V-9','#b4c7cc',2)+path('M-9 -26Q-16 -23 -16 -15','#fff9',3)+
 path('M-7 -9l2 -6 3 6 3 -6 3 6 3 -6',power?'#fff5b4':'#99b3ce',2.4)
 return group(x,y,box(-20,25,40,9,4,'url(#steel)')+dot(0,29,4,'#071626')+
  (power?dot(0,-12,35+32*gl,'url(#shine)',`opacity="${.24+.76*gl}"`):'')+
  (removed?'<g transform="translate(-8 -22) rotate(-23)" opacity=".6">'+shell+'</g>':shell)+
  (removed?path('M-6 14l12 -12m-12 0l12 12',R,2.8):''))
}
function lampArt(s,a,clock){
 const {a:i,b:j,s:k}=a
 return [false,true].map((parallel,index)=>{
  const w=parallel?
    wire('M95 211H20V157',i+j,clock)+wire('M20 157V113H49M71 113V144H183',i,clock)+
    wire('M20 157H113V113H129M151 113H183V144',j,clock)+
    wire('M183 144V211H106',i+j,clock)+dot(20,157,4,W)+dot(183,144,4,W)+
    path('M107 144Q113 133 119 144','#0c192c',7)+path('M107 144Q113 133 119 144',i?C:'#41637c',2):
    wire('M95 211H20V113H49M71 113H129M151 113H184V211H106',k,clock)
  return group(4+index*208,0,etched(0,6,204,248)+text(102,29,parallel?'Параллельно':'По цепочке',W,15)+w+
   source(101,211,s.u)+text(102,175,fmt(parallel?i+j:k,2)+' А',C,14)+[60,140].map((x,m)=>{
    const p=parallel?(m?a.pb:a.pa):a.ps
    return `<g data-action="lamp${m}" style="cursor:pointer">`+box(x-37,33,74,111,8,'transparent')+
      bulb(x,84,p,s.off&(1<<m))+text(x,131,fmt(p,2)+' Вт',p?O:M,13)+'</g>'
   }).join(''))
 }).join('')
}
function eyeArt(s,a){
 const {glasses:g,focus:f,near}=s
 // Transverse dimensions are magnified. Image distance is measured from the combined lens.
 const plane=310,lens=157,z=lens+a.plane*7.65,width=12+f*2.7
 const retina=path('M281 65Q339 132 281 199','#ff8a75',6)
 const rays=[-1,0,1].map(m=>{
  const h=m*42,first=132+h*(1-(near-g)*.022),py=132+h
  return path(`M6 ${first-m*near*5}L113 ${first}L157 ${py}L${plane} ${132+h*(1-153/(z-lens))}`,O,1.9)+
   (z>plane?path(`M310 ${132+h*(1-153/(z-lens))}L${z} 132`,O,1.5,'none','stroke-dasharray="3 4"'):'')
 }).join('')
 const spread=abs(a.delta)*1.8
 const glass=g<0?'M104 68Q118 132 104 196H122Q108 132 122 68Z':'M113 68Q87 132 113 196Q139 132 113 68Z'
 return text(14,24,'Очки',M,14,'start')+text(162,24,'Хрусталик',C,14)+text(310,24,'Сетчатка',R,14)+
 path('M40 31L105 61M162 32V65M310 32L292 70',M,1.1)+
 path('M141 75C180 7 314 39 314 132S180 257 141 189Q100 132 141 75Z','#81b6d2',6,'#173555')+
 path('M140 75Q112 132 140 189','#beeaff',4)+retina+
 path('M140 75V88M140 189V176','#4adecb',8)+
 path(`M157 75Q${157-width*1.6} 132 157 189Q${157+width*1.6} 132 157 75Z`,C,2,'url(#iris)')+
 (g?path(glass,C,2,'#83ecff55'):path('M113 68V196','#71b9c9',1,'none','stroke-dasharray="4 4"'))+
 rays+dot(z,132,5,a.delta===0?C:O,'stroke="#fff" stroke-width="1.6"')+
 path(`M${z} 140V166`,O,1.3)+text(z-7,181,'Фокус',O,13,'end')+
 box(16,212,388,41,9,'#061421')+text(29,237,'Видно',M,14,'start')+
 `<filter id="blur"><feGaussianBlur stdDeviation="${min(4,spread*.54)}"/></filter><g filter="url(#blur)">`+
 text(246,239,'Ш   К   О   Л   А',W,23)+'</g>'+text(376,103,'Пятно',M,13)+dot(376,132,20,'#06203a','stroke="#58778e"')+dot(376,132,1.8+min(16,a.blur*18),O)+text(376,170,fmt(a.blur,2)+' мм',M,12)
}
export function art(id,s,clock=0,prefix='v'){
 const result=({a10:mixingArt,a12:boilingArt,a24:chargeArt,a28:coilArt,a35:compassArt,a11:meltArt,a8:heatArt,a29:ohmArt,a30:lampArt,b51:eyeArt})[id](s,models[id](s),clock)
 return ('<defs>'+defs+'</defs>'+labgrid+result).replace(/(id="|url\(#)([a-z]+)/g,(_,p,x)=>p+prefix+x)
}

// Шкалы в координатах SVG. Уровень воды пропорционален массе в пределах каждой мензурки.
const line=(x,y,u,v,c,w=2,props='')=>path('M'+x+' '+y+'L'+u+' '+v,c,w,'none',props)
function arrow(x,y,u,v,c,w=3,tip=7){
 if(Math.hypot(u-x,v-y)<1)return ''
 const r=Math.atan2(v-y,u-x)
 const a=u-tip*cos(r),b=v-tip*sin(r)
 return line(x,y,a,b,c,w)+path('M'+u+' '+v+'L'+(a-tip*.55*sin(r))+' '+(b+tip*.55*cos(r))+'L'+(a+tip*.55*sin(r))+' '+(b-tip*.55*cos(r))+'Z',c,1,c)
}
function beaker(x,bottom,w,h,amount,c){
 const d=h*amount
 return group(x,bottom,
  box(0,-h,w,h,9,'url(#pane)','stroke="#98d7fa" stroke-width="1.5"')+
  (amount?box(3,-d,w-6,d-3,5,c,'opacity=".55"')+line(4,-d,w-4,-d,c,3):'')+
  n(9,i=>line(2,-h*(i+1)/10,i%2?10:17,-h*(i+1)/10,'#def4ff',1.4))+
  line(w-9,-h+6,w-9,-13,'#fff5',3)+line(-3,-h,w+3,-h,W,2))
}
function mixingArt(s,a){
 const x=t=>42+(t-20)*5.6,mid=x(a.temp),color='hsl('+(196-(a.temp-20)*3)+' 88% 67%)'
 return text(64,22,'До · 20 °C',C,16)+text(356,22,'До · 80 °C',R,16)+
 beaker(26,139,76,105,s.cold/300,C)+beaker(318,139,76,105,s.hot/300,R)+
 text(64,161,s.cold+' г',C,16)+text(356,161,s.hot+' г',R,16)+
 arrow(111,88,146,101,C)+arrow(309,88,274,101,R)+
 beaker(153,139,114,105,s.mixed?a.total/600:0,color)+
 text(210,22,s.mixed?'Итог · '+fmt(a.temp)+' °C':'Смесь',s.mixed?color:M,16)+
 text(210,161,s.mixed?a.total+' г':'до 600 г',W,15)+
 (s.mixed?'':text(210,100,'?',M,32))+
 etched(10,174,400,82)+line(42,219,378,219,'#8daacd',2)+
 n(13,i=>line(42+28*i,219,42+28*i,219+(i%2?4:9),W,1.3)+(i%2?'':text(42+28*i,246,20+5*i+'°',M,14)))+
 (s.mixed?arrow(42,210,mid,210,C)+arrow(378,210,mid,210,R)+line(mid,186,mid,224,W)+
 text((42+mid)/2,199,'+'+fmt(a.temp-20)+'°',C,13)+text((378+mid)/2,199,'−'+fmt(80-a.temp)+'°',R,13):
 text(210,201,'Где встретятся температуры?',M,15))
}
function boilingArt(s,a){
 const x=t=>215+1.15*t,y=v=>197-(v-50)*2.65
 const active=s.t>=a.start,fill=76+a.vapor*.97
 return text(87,23,fmt(a.pressure,2)+' кПа',C,18)+
 n(5,i=>arrow(29+i*29,35,29+i*29,39+a.pressure*.25,M,2,5))+
 beaker(17,186,144,116,(186-fill)/116,'#48b4fa')+
 (active?n(16,i=>{
   const f=(i*.373+(s.t-a.start)*.08)%1
   return dot(35+(i*37)%109+4*sin(8*f),178-(170-fill)*f,2+4*f,'#d9faff26','stroke="#cfefff" stroke-width="1.4"')
 }):'')+
 box(13,190,152,26,8,'url(#steel)')+box(21,190,136,7,3,s.t?'url(#orange)':M)+text(88,211,'200 Вт','#12283e',13)+
 text(88,243,active?'Кипит':'Нагрев',active?O:M,17)+
 etched(179,6,238,248)+text(196,29,'°C',M,14)+text(301,29,'Температура воды',W,15)+
 n(6,i=>line(215,y(50+10*i),399,y(50+10*i),'#304860',1)+text(208,y(50+10*i)+4,50+10*i,M,12,'end'))+
 n(5,i=>text(x(40*i),216,40*i,M,12))+
 line(215,45,215,197,M,1)+line(215,197,399,197,M,1)+text(306,240,'Время, с',M)+
 line(x(a.start),y(a.limit),x(a.start),197,O,1.5,'stroke-dasharray="4 4"')+
 path('M215 197L'+x(a.start)+' '+y(a.limit)+'H399','#91bfd5',2,'none','stroke-dasharray="4 5"')+
 line(215,197,x(min(s.t,a.start)),y(a.temp),C,4)+
 (active?line(x(a.start),y(a.limit),x(s.t),y(a.limit),O,4):'')+
 dot(x(s.t),y(a.temp),6,W,'stroke="#1d759e" stroke-width="2"')+
 text(390,y(a.limit)-10,a.limit+' °C',O,15,'end')
}
const chargeValue=q=>(q>0?'+':'')+fmt(q)
function chargeArt(s,a){
 const centers=[73,210,347],last=s.history.at(-1),start=s.trial?4:8
 let flow=''
 if(last&&s.picked==null){
  const {x,y,i,j}=last,from=x<y?i:j,to=from===i?j:i
  if(x!==y)flow=arrow(centers[from],46,centers[to],46,C,3)+
   text((centers[i]+centers[j])/2,34,'электроны',C,14)
  else flow=text(210,36,'Заряды уже равны',C,15)
 }
 return '<defs><radialGradient id="ball" cx=".35" cy=".2" r=".8"><stop stop-color="#f8fcff"/><stop offset=".45" stop-color="#93b3cc"/><stop offset="1" stop-color="#2a415e"/></radialGradient></defs>'+
 flow+n(3,i=>{
  const q=s.charges[i],color=q===0?M:q>0?O:C
  return group(centers[i],106,box(-7,37,14,30,3,'url(#pane)','stroke="#8aa7bb"')+box(-39,63,78,8,4,'url(#steel)')+
   (s.picked===i?dot(0,0,51,'none','stroke="'+V+'" stroke-width="4"'):'')+dot(0,0,45,'url(#ball)','stroke="'+color+'" stroke-width="2"')+
   n(Math.ceil(abs(q)),j=>{
    const f=j*2*PI/Math.ceil(abs(q))-PI/2
    return dot(34*cos(f),34*sin(f),8,'#14283e')+text(34*cos(f),34*sin(f)+5,q>0?'+':'−',color,15)
   })+text(0,7,'АБВ'[i],'#10243c',23)+text(0,94,chargeValue(q)+' нКл',color,18)+(s.history.length<3?dot(0,0,52,'transparent','data-action="ball'+i+'" style="cursor:pointer"'):''))
 })+(s.picked!=null?text(210,35,'Теперь выбери второй шар',V,16):last?'':text(210,35,'Коснись двух шаров по очереди',M,16))+
 etched(16,212,388,42)+text(210,239,'Сумма до и после     '+chargeValue(start)+'  →  '+chargeValue(a.total)+' нКл',V,16)
}

function coilArt(s,a){
 const x=60+30*s.pos,dx=s.right?360:60,inv=v=>s.right?420-v:v
 const bulb=inv(194),gauge=inv(300),glow=Math.sqrt(a.watts/9)
 const wire=d=>path(d,'#5181a0',6)+path(d,C,2,'none','class="fCharge" stroke-dasharray="7 9" style="--period:'+fmt(.45/a.i,3).replace(',','.')+'s"')
 return text(210,20,'Ползунок · '+fmt(s.pos)+' м от левого края',W,15)+
 box(53,38,314,9,4,'url(#steel)')+box(59,76,302,49,10,'url(#steel)')+
 n(20,i=>{
  const on=s.right?i>=2*s.pos:i<2*s.pos
  return path('M'+(61+15*i)+' 123q-5 -24 0 -45q6 -7 11 0q5 22 -1 45','#21374d',7)+
   path('M'+(61+15*i)+' 123q-5 -24 0 -45q6 -7 11 0q5 22 -1 45',on?O:'#637a91',4)
 })+
 n(2,i=>dot(60+300*i,125,8,s.right===i?O:M,'stroke="#21374b" stroke-width="2"'))+
 wire('M'+inv(85)+' 207H'+dx+'V128')+
 wire('M'+x+' 78V42H'+inv(397)+'V207H'+inv(102))+
 box(x-17,30,34,26,6,'url(#orange)','stroke="#ffe3bd" stroke-width="1.5"')+
 path('M'+(x-10)+' 58h20l-10 21Z',O,1,O)+n(3,i=>line(x-6+i*6,37,x-6+i*6,49,'#713c22'))+
 text(210,151,'В цепи '+fmt(a.length)+' м из 10 м',O,16)+
 line(inv(85),187,inv(85),227,O,4)+line(inv(102),196,inv(102),218,W,5)+
 text(inv(72),183,'+',O,16)+text(inv(113),188,'−',W,16)+text(inv(92),248,'6 В',W,15)+
 dot(bulb,207,54,'url(#shine)','opacity="'+glow+'"')+
 dot(bulb,207,24,'#1c2a38','stroke="#ffdd91" stroke-width="2"')+
 dot(bulb,207,21,O,'opacity="'+glow+'"')+
 path('M'+(bulb-14)+' 193l28 28m0 -28l-28 28',W,3)+text(bulb,249,'4 Ом',W,14)+
 box(gauge-43,180,86,54,10,'#072027','stroke="#588ba0" stroke-width="2"')+
 text(gauge,213,a.i.toFixed(2).replace('.',',')+' А',C,19)+
 box(36,26,348,110,5,'transparent','data-coil="1" style="cursor:ew-resize"')
}
function compassArt(s,a){
 const end=313+2*a.east,dir=s.current===0?'Ключ разомкнут':s.current>0?'Ток к северу':'Ток к югу'
 const wire=line(110,9,110,245,'#152237',10)+line(110,9,110,245,'#d5925c',6)+
  (s.current?arrow(110,s.current>0?60:194,110,s.current>0?15:238,O,4,12):'')
 const dial=dot(110,127,99,'url(#steel)')+dot(110,127,94,'#0c2035')+
  n(36,i=>'<g transform="translate(110 127) rotate('+i*10+')">'+line(0,-90,0,i%9?-84:-77,i%9?M:W,2)+'</g>')+
  text(127,60,'С',W,17)+text(128,205,'Ю',W,16)+text(34,132,'З',W,16)+text(186,132,'В',W,16)
 const needle='<g transform="translate(110 127) rotate('+a.angle+')">'+
  path('M0 -63L12 0H-12Z','#ffd0c4',1,'#ff6756')+path('M0 63L12 0H-12Z',W,1,'#90ccff')+
  dot(0,0,7,'url(#steel)','stroke="#15293d" stroke-width="2"')+'</g>'
 return (s.below?wire:'')+dial+needle+(!s.below?'<g opacity=".63">'+wire+'</g>':'')+
  text(110,255,s.below?'Провод под компасом':'Провод над компасом',M,14)+
  etched(217,10,199,237)+text(316,35,dir,O,16)+text(316,58,'Вид сверху',M,13)+
  line(223,111,406,111,'#436282',1,'stroke-dasharray="4 5"')+
  arrow(313,151,313,111,C,4)+arrow(313,111,end,111,O,4)+
  (a.east?arrow(313,151,end,111,W,3):'')+dot(313,151,4,W)+
  text(313,94,'Север',C,14)+text(316,177,'Земля · 20 мкТл',C,14)+
  text(316,200,'Ток · '+fmt(abs(a.east))+' мкТл',O,14)+text(316,226,'Сумма · '+fmt(a.total)+' мкТл',W,15)
}
