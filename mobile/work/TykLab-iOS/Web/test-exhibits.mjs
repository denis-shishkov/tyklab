import assert from 'node:assert/strict'
import {forecast,forecasts} from './predict.js'
import {sequence} from './sequence.js'
import {labs} from './exhibits.js'
import {read,create,measure,update,seek,equation,duration} from './exhibit.js'
const lookup=new Map(labs.map(d=>[d.n,d]))
let tested=0
function ok(x,msg){assert(x,msg);tested++}
function near(x,y,error=1e-6){ok(Math.abs(x-y)<error,x+' expected '+y)}
function values(n,p={},t=0){
 const d=lookup.get(n),s=create(d)
 update(d,s,p);seek(d,s,t)
 return read(d,s).out
}
for(const d of labs){
 const s=create(d)
 const test=()=>{
  const r=measure(d,s),eq=equation(d,r.values)
  ok(r.values.every(Number.isFinite),d.n+' values '+JSON.stringify(s.p)+' '+r.values)
  ok(r.labels.length===r.values.length,d.n+' schema')
  ok(!/NaN|undefined|Infinity|@[a-zA-Z]|\[/.test(eq),d.n+' '+eq)
 }
 for(const v of ['min','max','value']){
  update(d,s,Object.fromEntries(Object.entries(d.inputs).map(([k,a])=>[k,a[v]])))
  const end=duration(d,s)
  for(const u of [0,.001,.1,.25,.5,.75,.99,1]){seek(d,s,u*end);test()}
 }
 for(const [k,a] of Object.entries(d.inputs)){
  for(const v of [a.min,a.max]){update(d,s,{[k]:v});test()}
  update(d,s,{[k]:a.value})
 }
}
near(values(27)[2],0)
for(const n of [0,1,2,3]){
 const [F,d,A,y]=values(28,{n},4)
 near(F*d,A);near(A,40*9.81*y)
}
near(values(29,{l:8})[1],values(29,{l:2})[1])
ok(values(29,{mu:.2,l:8})[2]<values(29,{mu:.2,l:2})[2])
for(const mu of [0,.03,.15])for(const w of [2,4,5])for(let t=0;t<6;t+=.1){
 const [y,v,Q,E]=values(30,{w,mu},t)
 near(50*9.81*y+25*v*v+Q,E,1e-5)
}
for(const k of [1.1,2.1,2.45,2.5,2.9]){
 const d=lookup.get(31),s=create(d);update(d,s,{k})
 const m=read(d,s);seek(d,s,k<2.5?m.split:m.peak)
 near(read(d,s).out[2],Math.max(0,9.81*(2*k-5)))
}
near(values(32,{r:.25})[3],values(32,{r:1})[3])
near(values(33,{},1)[1],0)
near(values(34,{n:8}).slice(0,3).reduce((a,b)=>a+b),0)
near(values(35,{d:1})[2],60)
near(values(36,{r:10})[0],4*values(36,{r:20})[0])
const gate=values(38,{q:0},99);near(gate[2],0)
near(values(41)[0],.2)
near(values(42,{l:20})[1],2*values(42,{l:10})[1])
near(values(42,{l:20,mode:1})[1]*2,values(42,{l:10,mode:1})[1])
near(values(43,{pair:1,x:0})[1],values(43,{pair:1,x:100})[1])
near(values(44)[2],432000)
near(values(45)[0],.5)
near(values(47,{y:0,right:1})[0],0)
near(values(48,{i:-2})[1],values(48,{i:2})[1])
near(values(49,{},1.5)[1],0)
near(values(49,{},.5)[1],-values(49,{},2.5)[1])
near(values(50,{f:2})[1],2*values(50,{f:1})[1])
near(values(51,{i:-2})[0],-values(51,{i:2})[0])
near(values(52,{b:2})[0]*2,values(52,{b:1})[0])
near(values(53)[0],6);near(values(53,{load:1})[0],4)
near(values(54,{},.0008854)[2],6*(1-Math.exp(-1)))
near(values(55)[0],1/2/Math.PI/Math.sqrt(100e-6*250e-12)/1e6)
ok(values(56,{c:100})[2]<values(56,{c:0})[2])
near(values(58)[0],1);near(values(59,{x:15})[1],0)
near(values(60,{l:-2,d:5,a:.2})[2],0)
near(values(61)[0],42.37,.1)
near(values(62)[1],10)
near(values(63,{l:20})[0],0)
ok(values(64,{l:15})[0]>12)
near(values(65)[0],0)
ok(values(66)[2]===1&&values(66,{n:1.49})[2]===0)
near(values(67,{n:1})[1],10)
near(values(68)[0],50)
near(values(69)[1],60)
ok(values(70)[2]<0&&values(70,{d:6})[2]>0)
near(values(71)[0],4)
for(const n of [72,73])near(values(n,{z:80})[0],values(n,{z:160})[0])
near(values(74)[1],-.2);near(values(75)[0],180)
near(values(76)[0],0);near(values(76)[3],0)

near(values(77,{a:90})[0],50);near(values(77,{a:180})[0],100)
near(values(78,{a:0})[0],0);ok(values(78,{a:0,r:406})[2]<0)
near(values(79,{i:0})[1],12);near(values(79,{lat:84})[0],24)
near(values(81,{r:2})[0],values(81)[0]/4)
near(values(82,{e:0})[1],values(82,{e:0})[2])
ok(values(82)[1]>values(82)[2]);near(values(83)[2],8)
near(values(84)[0],2*Math.PI*Math.sqrt(74000**3/37931200)/3600)
near(values(85)[0]*2,values(85)[1])
for(const a of [2,3,5,7,9]){
 const d=lookup.get(86),s=create(d)
 for(const delay of [0,2.4,8,15,20,values(86,{a,fuel:75})[4]]){
  update(d,s,{a,delay,fuel:75});seek(d,s,1000);const [h,u,z,v]=read(d,s).out
  near(h,0);near(u,v);ok(z>=0&&v>=0)
  if(delay===20)near(u,Math.sqrt(8**2+2*1.62*180))
  if(delay===values(86,{a,fuel:75})[4])ok(u<1.6)
 }
}
near(values(87,{lat:90},86164)[0],-360)
near(values(87,{lat:0},86164)[0],0)
near(values(88,{b:.6})[2],1.25)

near(values(90,{air:0,tick:1})[2],2.5)
near(values(91,{h:100})[0],.75*9.81)
near(values(92,{rho:1000})[0],88)
near(values(94,{air:1})[0]-values(94)[0],101.325)
near(values(95)[2],values(95)[5]);near(values(95)[3],values(95)[4])
near(values(96)[0],25.5)
near(values(97,{y:50})[2],2)
near(values(97,{y:20})[2],values(97,{y:80})[2])
near(values(98,{a:30})[2],0);near(values(98,{a:5,q:4})[1],8)
near(values(99,{d:3})[1],0)
near(values(100,{t:20})[0],-275)


near(values(102,{freq:6})[0]*2,values(102)[0])
near(values(104,{angle:0})[1],100)
near(values(105)[1],3)
for(const n of [0,1,2,3])near(values(106,{n,r:100})[1],0)
near(values(106,{n:1,r:0})[1],0)
ok(values(107,{freq:1,z:.1})[0]>values(107,{freq:1,z:.3})[0])
near(values(108,{p:0})[2],0)
near(values(109,{},.08)[2],60)
ok(values(110)[0]>440&&values(110)[1]<440)
near(values(111)[1],30);near(values(112)[0],3);near(values(113)[2],1320)
near(values(114)[0],390/299.792458)


near(values(116)[0],50);near(values(116,{a:2})[0],40)
near(values(116,{cap:200},5)[1],values(116,{cap:200},5)[2])
near(values(117,{},60)[1]-20,5*(values(117,{},60)[0]-20))
near(values(118,{},5)[0],150)
near(values(119,{r:100})[2],0);ok(values(119,{r:20})[1]<values(119)[1])
near(values(120,{},10)[0]+values(120,{},10)[1],100)
near(values(121,{t:600})[0],2*values(121)[0])
near(values(122,{kind:1})[0],300);ok(values(122)[0]>300)
for(const r of [.96,1.08,1.45,2])near(values(123,{r},3.12)[2],values(123,{r})[2],.0003)
near(values(124,{p:101.3})[0],100,.05)
ok(values(124,{p:70})[0]<values(124,{p:80})[0])
near(values(125,{gas:1})[0],100)
near(values(126,{rot:0,x:0,y:0},10)[2],30)
near(values(127)[0],50);near(values(127)[1],values(127)[3]-values(127)[2])


near(values(128,{e:5})[0],1);near(values(128,{n:7})[1],13)
near(values(129,{b:0})[0],180);near(values(129,{b:0,model:1})[0],0)
near(values(130,{gas:0,l:656})[2],656.28)
near(values(131,{n:3})[2],656.4,.1)
near(values(132)[0]*5800,2897772)
for(let i of [25,75,100])near(values(133,{l:700,i})[2],0)
near(values(134,{r:100},50)[2],0)
near(values(135,{i:3})[3],5730)
for(const d of [0,1]){const [z,a,k,b]=values(136,{d});near(z+k,d?6:92);near(a+b,d?14:238)}
near(values(137,{n:0},2)[1],5)
near(values(137,{n:1},2)[1],500)
near(Array.from({length:100},(_,j)=>values(137,{n:1,seed:j+1},2)[0]).reduce((a,b)=>a+b)/100,500,5)
near(values(138)[0],11460)


near(values(139,{count:3000},10)[0],3000)
near(values(139,{path:1},.5)[1],0)
near(values(140)[0]+values(140)[1],100)
ok(values(140,{w:.6})[0]<values(140,{w:.3})[0])
near(values(141,{w:1})[0]/4,values(141,{w:2})[0])
for(const n of [1,2,3,4]){
 const a=values(141,{w:1,n});ok(a[0]>a[1]&&a[1]<5)
}
const clock=values(142)[2]*1e-15
near(values(142,{mode:0})[0],values(142,{mode:0},clock/2)[0])
near(values(142,{mode:2})[0],(values(142)[0]+values(142,{},clock/2)[0])/2)
near(values(143)[0],values(143)[3]*2)
near(values(144,{a:0})[1],20);near(values(144,{a:180})[1],0)
near(values(144,{a:90})[0],50)

for(const n of [0,1,2,3]){
 const d=lookup.get(106),s=create(d)
 update(d,s,{n});d.buttons['В узел'](s,p=>update(d,s,p))
 near(read(d,s).out[1],0,1e-25)
}
near(values(123,{r:2**(1/6)},3)[1],0,1e-25)
near(values(144,{a:180})[0],0,1e-25)
near(forecasts.length,144)
near(new Set(sequence).size,144)
for(let i=1;i<=144;i++){
 const a=forecast(i)
 ok(a.question&&a.key&&a.why&&a.hint&&a.options.includes(a.key)&&new Set(a.options).size===3,i)
}
console.log('Exhibits verified',labs.length,tested)
