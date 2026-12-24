// Optical bench in cm. Angles increase clockwise in screen coordinates.
export const W=100,H=64,rad=Math.PI/180,limit=10;
export const wavelengths={red:650,orange:600,yellow:575,green:535,cyan:490,blue:460,violet:420};
export const palette={red:'#ff3946',orange:'#ff8629',yellow:'#ffda31',green:'#56ff85',cyan:'#29e8ff',blue:'#4483ff',violet:'#a064ff',white:'#f2faff'};
export const kindNames={laser:'Источник',mirror:'Зеркало',lens:'Линза',prism:'Призма'};
export const colors={white:'Белый',red:'Красный',orange:'Оранжевый',yellow:'Жёлтый',green:'Зелёный',cyan:'Голубой',blue:'Синий',violet:'Фиолетовый'};
export const presets={spectrum:'Спектр',mirrors:'Отражение',focus:'Фокус',diverge:'Рассеяние',empty:'Чистый стол'};
export const angle=a=>((a+180)%360+360)%360-180;
const item=(id,type,x,y,a=0,more={})=>({id,type,x,y,angle:a,...more});
export function preset(key){
 const source=item(0,'laser',10,32);
 const scene={source,items:[],color:'cyan',count:1,selected:1,normals:false,grid:true};
 if(key==='spectrum'){
  Object.assign(source,{x:10,y:35,angle:-21});
  scene.color='white';scene.items=[item(1,'prism',40,26,0,{n:1.6})];
 }else if(key==='mirrors'){
  source.y=46;scene.color='red';
  scene.items=[item(1,'mirror',41,46,45),item(2,'mirror',41,16,45)];
  scene.normals=true;
 }else if(key==='focus'||key==='diverge'){
  scene.count=5;scene.items=[item(1,'lens',43,32,0,{f:key==='focus'?24:-24})];
 }else if(key==='empty')scene.selected=0;
 else throw Error('preset');
 return scene;
}
const add=(a,b,k=1)=>({x:a.x+k*b.x,y:a.y+k*b.y});
const dot=(a,b)=>a.x*b.x+a.y*b.y;
const cross=(a,b)=>a.x*b.y-a.y*b.x;
const unit=v=>{const len=Math.hypot(v.x,v.y);return {x:v.x/len,y:v.y/len}};
export const dir=a=>({x:Math.cos(a*rad),y:Math.sin(a*rad)});
export function pos(p,x,y){
 const u=dir(p.angle),v=dir(p.angle+90);
 return add(add(p,u,x),v,y)
}
export function localPoint(p,q){
 const d=add(q,p,-1);
 return {x:dot(d,dir(p.angle)),y:dot(d,dir(p.angle+90))}
}
export function shape(p){
 if(p.type==='prism')return [[0,-14],[7*Math.sqrt(3),7],[-7*Math.sqrt(3),7]].map(([x,y])=>pos(p,x,y));
 const [w,h]=p.type==='laser'?[5.8,6]:p.type==='mirror'?[1.35,11]:[2.7,11];
 return [[-w,-h],[w,-h],[w,h],[-w,h]].map(([x,y])=>pos(p,x,y))
}
function overlap(a,b){
 for(const poly of [a,b])for(let i=0;i<poly.length;i++){
  const axis=unit(add(poly[i],poly[(i+1)%poly.length],-1));
  const A=a.map(q=>cross(q,axis)),B=b.map(q=>cross(q,axis));
  if(Math.max(...A)+.35<Math.min(...B)||Math.max(...B)+.35<Math.min(...A))return false;
 }
 return true
}
export function fits(scene,p){
 const polygon=shape(p);
 return polygon.every(q=>q.x>=.3&&q.x<W-.3&&q.y>=.3&&q.y<H-.3)&&
  ![scene.source,...scene.items].some(o=>o.id!==p.id&&overlap(polygon,shape(o)))
}
export const objectAt=(scene,id)=>id===0?scene.source:scene.items.find(o=>o.id===id);

// Cauchy-type dispersion, with the index specified at 550 nm.
export const indexAt=(p,nm)=>p.n+.023*((1000/nm)**2-(1000/550)**2);
function edges(p){
 if(p.type==='prism'){
  const points=shape(p);
  return points.map((a,i)=>({a,b:points[(i+1)%3],p}))
 }
 return [{a:pos(p,0,-11),b:pos(p,0,11),p}]
}
const corners=[{x:0,y:0},{x:W,y:0},{x:W,y:H},{x:0,y:H}];
const walls=corners.map((a,i)=>({a,b:corners[(i+1)%4]}));
function nearest(segments,start,d){
 let best,dist=Infinity;
 for(const {a,b,p} of segments){
  const edge=add(b,a,-1),det=cross(d,edge);
  if(Math.abs(det)<1e-10)continue;
  const r=add(a,start,-1),t=cross(r,edge)/det,u=cross(r,d)/det;
  if(t<1e-6||t>=dist||u< -1e-9||u>1+1e-9)continue;
  const n=unit({x:-edge.y,y:edge.x});
  dist=t;best={end:add(start,d,t),p,normal:dot(n,d)>0?{x:-n.x,y:-n.y}:n};
 }
 return best
}
export function refract(d,n,n1,n2){
 const cos=Math.min(1,-dot(d,n)),ratio=n1/n2;
 const disc=1-ratio*ratio*(1-cos*cos);
 if(disc<0)return null;
 return unit(add({x:d.x*ratio,y:d.y*ratio},n,ratio*cos-Math.sqrt(disc)))
}
function path(scene,segments,start,d,color){
 const nm=wavelengths[color],legs=[];
 let inside=null,split=false;
 for(let j=0;j<36;j++){
  const hit=nearest(segments,start,d);
  if(!hit)break;
  const {end,p,normal:n}=hit;
  const leg={start,end,color:scene.color==='white'&&!split?'white':color};
  legs.push(leg);
  if(!p)break;
  const cos=Math.min(1,-dot(d,n));
  const data=leg.event={id:p.id,kind:p.type,normal:n,incidence:Math.acos(cos)/rad};
  let out;
  if(p.type==='prism'){
   const glass=indexAt(p,nm);
   data.n1=inside?glass:1;data.n2=inside?1:glass;
   out=refract(d,n,data.n1,data.n2);
   if(out){inside=inside?null:p;split=true}
   else data.kind='tir';
  }else if(p.type==='lens'){
   // Ideal thin lens in slope coordinates, also valid for reverse traversal.
   const transverse=dir(p.angle+90),height=dot(add(end,p,-1),transverse);
   const slope=dot(d,transverse)/Math.max(cos,1e-10);
   data.h=height;data.slope=slope;data.exitSlope=slope-height/p.f;
   out=unit(add({x:-n.x,y:-n.y},transverse,data.exitSlope))
  }
  if(!out)out=add(d,n,2*cos);
  data.exit=Math.acos(Math.min(1,Math.abs(dot(out,n))))/rad;
  d=out;start=end;
 }
 return {color,nm,legs}
}
export function trace(scene){
 const segments=[...walls,...scene.items.flatMap(edges)],paths=[];
 for(let i=0;i<scene.count;i++){
  const y=scene.count===1?0:(i/(scene.count-1)-.5)*12;
  const start=pos(scene.source,5.6,y);
  const spectrum=scene.color==='white'?Object.keys(wavelengths):[scene.color];
  for(const color of spectrum)paths.push(path(scene,segments,start,dir(scene.source.angle),color))
 }
 return paths;
}

function reject(){throw Error('invalid optics action')}
const num=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
const oneOf=(dict,key)=>typeof key==='string'&&Object.hasOwn(dict,key);
export function validateOptics(op){
 if(!op||typeof op!=='object'||Array.isArray(op))reject();
 const out={};
 for(const [k,v] of Object.entries(op)){
  if((k==='preset'&&oneOf(presets,v))||(k==='color'&&oneOf(colors,v))||
     (k==='count'&&[1,3,5,7].includes(v))||(['grid','normals','undo'].includes(k)&&typeof v==='boolean')||
     (k==='select'&&Number.isInteger(v)&&num(v,0,limit)))out[k]=v;
  else if(k==='edits'&&Array.isArray(v)&&v.length<=16){
   out.edits=v.map(edit=>{
    if(!edit||typeof edit!=='object'||Array.isArray(edit))reject();
    if(edit.add!==undefined?!['mirror','lens','prism'].includes(edit.add):!Number.isInteger(edit.id)||!num(edit.id,0,limit))reject();
    for(const [key,n] of Object.entries(edit)){
     if(key==='id'&&edit.add===undefined||key==='add'&&edit.id===undefined)continue;
     if(key==='remove'&&n===true&&edit.id>0&&Object.keys(edit).length===2)continue;
     if(key==='x'&&num(n,0,W)||key==='y'&&num(n,0,H)||key==='angle'&&num(n,-360,360)||
        key==='rotate'&&num(n,-720,720)||key==='f'&&num(Math.abs(n),8,60)&&typeof n==='number'||
        key==='n'&&num(n,1.3,1.8))continue;
     reject()
    }
    return {...edit}
   })
  }else reject()
 }
 if(out.undo&&Object.keys(out).length>1)reject();
 return out;
}
export function place(scene,p){
 // First try to put a new element directly on the longest outgoing ray.
 const paths=trace(scene),main=paths[Math.floor(paths.length/2)];
 for(const leg of main.legs.slice().reverse()){
  for(const t of [.5,.65,.35,.8,.2]){
   const q={...p,x:Math.round(leg.start.x+(leg.end.x-leg.start.x)*t),y:Math.round(leg.start.y+(leg.end.y-leg.start.y)*t)};
   if(fits(scene,q))return q;
  }
 }
 for(const y of [32,16,48,22,40,12,52])for(let x=14;x<=92;x+=4){
  const q={...p,x,y};if(fits(scene,q))return q;
 }
 throw Error('space')
}
// Apply the whole batch to a copy. Invalid edits never leave a half-built experiment.
export function editScene(original,action){
 const op=validateOptics(action);
 const scene=op.preset?preset(op.preset):JSON.parse(JSON.stringify(original));
 for(const k of ['color','count','grid','normals'])if(k in op)scene[k]=op[k];
 for(const edit of op.edits||[]){
  const {add:kind,id,rotate,remove,...change}=edit;
  let p;
  if(kind){
   const free=Array.from({length:limit},(_,i)=>i+1).find(n=>!objectAt(scene,n));
   if(!free)throw Error('space');
   p=item(free,kind,50,32,kind==='mirror'?30:0,kind==='lens'?{f:22}:kind==='prism'?{n:1.55}:{});
  }else p=objectAt(scene,id);
  if(!p)throw Error('missing');
  if(remove){scene.items=scene.items.filter(q=>q.id!==id);scene.selected=0;continue}
  if('n' in change&&p.type!=='prism'||'f' in change&&p.type!=='lens')reject();
  Object.assign(p,change);p.angle=angle(p.angle+(rotate||0));
  if(kind){
   if(change.x===undefined&&change.y===undefined)p=place(scene,p);
   scene.items.push(p)
  }
  scene.selected=p.id;
 }
 if(op.select!==undefined)scene.selected=op.select;
 if(!objectAt(scene,scene.selected))throw Error('missing');
 for(const p of [scene.source,...scene.items])if(!fits(scene,p))throw Error('space');
 return scene
}
