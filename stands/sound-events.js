import {amplitude,melt} from './tour-model.js';

// One tracker per accepted gesture. Use the actual, clamped model values
// (normalised to the control range) so an immovable object stays quiet.
export function trackDrag(detent,x,y=0){
 return (nextX,nextY=0)=>{
  const dx=nextX-x,dy=nextY-y;
  if(Math.hypot(dx,dy)<.012)return;
  x=nextX;y=nextY;
  detent(Math.abs(dx)>=Math.abs(dy)?x:y)
 }
}

// Keep just the physical variables needed for edge detection: simulation objects mutate in place.
export function readSound(id,s){
 const p=s.p||{},n=s.n;
 const q={key:id+':'+(n||p.mode||s.mode||''),t:s.t||0,run:!!s.playing,rate:s.rate||1};
 const speed=v=>Math.min(1,Math.abs(v)/4);
 if(id==='volume'){
  q.key+=':'+s.index;
  if(s.index===0)q.bobs=[s.x];
  if(s.index===1){q.roll=speed(Math.max(Math.abs(s.v),Math.abs(s.z)));q.hit=s.hit!==null;q.energy=p.u*Math.sqrt(p.m);q.elastic=p.e*2}
  if(s.index===3){q.spring=s.v;q.weight=p.m;q.pitch=Math.min(2,Math.sqrt(p.k/p.m)/10)}
  if(s.index===4)q.roll=speed(s.v)
 }else if(id==='tour'){
  switch(n){
   case 8:q.slide=speed(s.v);q.surface=p.floor;break;
   case 9:q.roll=speed(Math.max(s.v,s.w));break;
   case 11:q.weight=p.load;break;
   case 15:q.bobs=[s.ang];q.sand=p.belt+1;break;
   case 16:q.bobs=[s.ang,s.ang2];q.link=p.link;break;
   case 19:q.air=s.fall.p.density;q.hits=s.fall.bodies.slice(0,2).map(b=>b.landed);break;
   case 24:q.hit=s.after;q.elastic=p.elastic;q.energy=p.speed*Math.sqrt(p.mass);q.roll=speed(Math.max(Math.abs(s.v1),s.v2));break;
   case 39:q.socket=p.sockets;q.switch=p.power;q.probe=p.probe;break;
   case 40:q.socket=p.bulb;q.switch=p.parallel;break;
   case 57:q.switch=p.red+2*p.green+4*p.blue;break;
   case 80:q.orbit=s.finished;break;
   case 89:q.wet=s.y>=0;q.hull=p.shape;q.load=p.cargo;q.flood=p.shape&&p.cargo>=8;break;
   case 93:q.pressure=p.squeeze;q.depth=Math.round(s.y*9);break;
   case 101:q.pulse=s.arc>=6;q.fixed=p.fixed;break;
   case 103:q.tone=p.freq;q.level=amplitude(p)/2;break;
   case 115:q.ice=melt(s).left>0;q.heat=p.watts/1000;break
  }
 }else if(id==='pendulum')q.bobs=s.m.map(m=>m.at(s.t).angle);
 else if(id==='newton'){q.roll=speed(Math.max(...s.carts.map(c=>Math.abs(c.v))));q.kick=p.mode==='interaction'}
 else if(id==='hooke'){q.spring=s.v;q.weight=p.load;q.pitch=Math.min(2,Math.sqrt(p.stiffness/Math.max(.1,p.load))/10)}
 else if(id==='free-fall'){q.hits=s.balls.map(b=>b.landed);q.air=p.air?100:0;q.balls=true}
 else if(id==='feather'){q.hits=s.bodies.slice(0,2).map(b=>b.landed);q.air=p.density}
 else if(id==='optics'){q.glass=s.scene.items.length;q.laser=s.scene.color}
 else if(id==='imaging'){q.switch=p.lamp;q.glass=[p.prisms,p.first,p.second,p.objective,p.ocular,p.flip,p.porro,p.video].join('/');q.trace=s.flight||0}
 return q
}
const crossed=(a,b)=>a<0&&b>=0||a>0&&b<=0;
export function soundEvents(prev,q){
 const events=[];
 if(!prev||prev.key!==q.key||q.t<prev.t)return events;
 const add=(name,gain=1,speed=1,pan=0)=>events.push({name,gain,speed,pan});
 const change=k=>q[k]!==prev[k];
 const moving=q.t>prev.t;
 if(q.bobs&&moving)q.bobs.forEach((v,i)=>{
  if(crossed(prev.bobs[i],v)&&Math.abs(v-prev.bobs[i])>.00003)add('tick',.43,i?1.32:1,q.bobs.length>1?(i?.44:-.44):0)
 });
 if(q.spring!=null&&moving&&crossed(prev.spring,q.spring)&&Math.abs(prev.spring-q.spring)>.001)add('spring',Math.min(.6,.12+Math.abs(prev.spring-q.spring)*3),q.pitch);
 if(change('weight'))add('spring',.7,q.pitch||1.25-q.weight*.09);
 if(change('link')||change('socket')||change('glass')||change('hull'))add('fit',.7);
 if(change('switch')||change('laser'))add('switch',.68);
 if(change('probe')&&q.switch)add('probe',.48);
 if(q.trace&&change('trace'))add('scan',.65);
 if(q.hit&&!prev.hit)add('impact',Math.min(1.25,.48+q.energy*.13),.65+q.elastic*.25);
 if(!prev.slide&&q.slide)add('breakaway',.8);
 if(q.kick&&!prev.t&&moving)add('impact',.77,.72);
 if(q.hits){
  if(q.air&&moving)q.hits.forEach((v,i)=>{
   if(v!=null&&prev.hits[i]==null)add(!q.balls&&i?'rustle':'impact',Math.sqrt(q.air/100)*.73,i?1.21:.85,i?.4:-.4)
  });
  if(change('air')&&!q.balls)add('pump',.55,q.air>prev.air?1.45:.86)
 }
 if(!prev.wet&&q.wet||q.flood&&!prev.flood)add('splash',.78,q.flood?.82:1.04);
 if(change('load')&&q.hull)add('fit',.55,1.2);
 if(change('depth'))add('bubble',.46,1.2-q.depth*.1);
 if(q.pressure&&change('pressure')&&Math.sign(q.pressure-125)!==Math.sign(prev.pressure-125))add('bubble',.62,1.35);
 if(q.pulse&&!prev.pulse)add('pluck',.75,q.fixed?.7:1.34,.5);
 if(prev.ice&&!q.ice)add('drip',.75);
 // These short cues denote the simulated sensor, not sound travelling through space.
 if(q.orbit&&!prev.orbit)add('probe',.55,.7);
 if(q.run&&!prev.run&&q.t===0){
  if(q.pulse!=null)add('pluck',.75,1,-.5);
  if(q.orbit!=null)add('scan',.5)
 }
 return events
}
