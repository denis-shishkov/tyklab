// Coordinates are schematic. Each model returns artwork, two live readings and optionally a journal pair.
export const C='#70e2ff',G='#ffbf6b',P='#c9a6ff',R='#ff8991',V='#7df2bc',W='#eff8ff',B='#203f5d',D='#102039',M='#7393b1'
export const {abs,sqrt,sin,cos,PI,round,min,max,exp,log,asin,atan2,pow}=Math
export const rad=PI/180,clamp=(n,a=0,b=1)=>max(a,min(b,n))
export const fmt=(n,d=2)=>Number(n.toFixed(d)).toLocaleString('ru-RU',{maximumFractionDigits:d,useGrouping:false})
export const N=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
export const line=(x,y,u,v,c=C,w=2,dash='')=>'<path d="M'+x+' '+y+' L'+u+' '+v+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-dasharray="'+dash+'"/>'
export const box=(x,y,w,h,c=B,r=4)=>'<rect x="'+x+'" y="'+y+'" width="'+max(0,w)+'" height="'+max(0,h)+'" rx="'+r+'" fill="'+c+'"/>'
export const dot=(x,y,r=5,c=G,fill=c,w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+c+'" fill="'+fill+'" stroke-width="'+w+'"/>'
export const txt=(x,y,s,c=W,f=13)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+f+'" text-anchor="middle" font-weight="700">'+s+'</text>'
export const rot=(x,y,a,s)=>'<g transform="rotate('+a+' '+x+' '+y+')">'+s+'</g>'
export const poly=(s,c)=>'<polygon points="'+s+'" fill="'+c+'"/>'
export function arrow(x,y,u,v,c=G,w=3){
 const a=atan2(v-y,u-x),l=min(8,Math.hypot(u-x,v-y)*.5)
 return line(x,y,u,v,c,w)+line(u,v,u-l*cos(a-.52),v-l*sin(a-.52),c,w)+line(u,v,u-l*cos(a+.52),v-l*sin(a+.52),c,w)
}
export const axis=(x,y,w,n=10)=>line(x,y,x+w,y,M)+N(n+1,i=>line(x+i*w/n,y,x+i*w/n,y+(i%5?5:10),M,1.4))
export const grid=(x,y,w,h,n=5)=>N(n+1,i=>line(x+w*i/n,y,x+w*i/n,y+h,B,1)+line(x,y+h*i/n,x+w,y+h*i/n,B,1))
export function meter(x,y,w,value,c=C){
 return box(x,y,w,11,B,5)+box(x,y,w*clamp(value),11,c,5)
}
export const bars=(a,b,u,v,t=1)=>txt(150,31,a,C,14)+meter(21,41,258,u/t)+txt(150,90,b,G,14)+meter(21,100,258,v/t,G)
export const cart=(x,y,c=C)=>box(x-19,y-22,38,13,c)+N(2,i=>dot(x-11+22*i,y-6,5,W,D,2))
export const coil=(x,y,u,v,c=C)=>N(18,i=>{const p=j=>j===0||j===18?0:j%2?7:-7;return line(x+(u-x)*i/18+(v!==y?p(i):0),y+(v-y)*i/18+(u!==x?p(i):0),x+(u-x)*(i+1)/18+(v!==y?p(i+1):0),y+(v-y)*(i+1)/18+(u!==x?p(i+1):0),c)})
export const tank=(x,y,w,h,level=1)=>box(x,y,w,h,B)+box(x+3,y,w-6,h-3,D)+box(x+3,y+(h-3)*(1-level),w-6,(h-3)*level,'#126088')+line(x+4,y+(h-3)*(1-level),x+w-4,y+(h-3)*(1-level),C)
export const thermometer=(x,t,cap,c=G)=>box(x-7,16,14,100,B,7)+box(x-3,114-94*clamp(t/cap),6,94*clamp(t/cap),c,3)+dot(x,114,10,c)+N(6,i=>line(x+10,20+i*18,x+16,20+i*18,M))
export const sun=(x,y,r=12,c=G)=>dot(x,y,r,c)+N(12,i=>rot(x,y,30*i,line(x,y-r-4,x,y-r-8,c)))
export const plot=(fn,t=1,c=C,x=30,y=128,w=240,h=98)=>N(40,i=>line(x+w*t*i/40,y-h*fn(t*i/40),x+w*t*(i+1)/40,y-h*fn(t*(i+1)/40),c,2.4))
export const graph=(a,b)=>grid(30,30,240,98)+arrow(30,128,30,12,M,2)+arrow(30,128,284,128,M,2)+txt(66,16,a)+txt(240,147,b)
export const mark=(x,y,c=G)=>dot(30+240*x,128-98*y,5,c)
export const meterFace=(x,y,k,unit)=>dot(x,y,36,M,'#132943',2)+N(11,i=>rot(x,y,i*16-80,line(x,y-30,x,y-25,M,1.7)))+rot(x,y,-80+160*clamp(k),arrow(x,y,x,y-26,G,2))+dot(x,y,3)+txt(x,y+21,unit)
export const range=(name,unit,min,max,step,v)=>[name,unit,min,max,step,v]
export const pick=(name,labels,v=0)=>[name,'',0,labels.length-1,1,v,labels]
export const benches={}
export function add(ids,title,a,b,note,run){
 for(const id of ids.split(' ')){
  if(benches[id])throw Error('Повтор '+id)
  const [tag,unit,lo,hi,step,x]=a
  benches[id]={id,title,a,b,note,run,tag,unit,range:[lo,hi,step,x],draw:(u,v=b?.[5])=>run(u,v)[0]}
 }
}
