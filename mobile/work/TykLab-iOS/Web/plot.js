import {rad,bobEnergy} from './physics.js'
// Keep ten seconds of data per experiment, independently of display refresh rate.
// Velocity changes are stored at the event time so their jumps stay vertical.
export function record(s,car,t=s.t,p){
 const samples=s.samples??(s.samples=[])
 const last=samples[samples.length-1]
 const a=car===2?s.x:car===3?s.x*100:car?s.v:s.x/rad,b=car===2?s.y:car===1?s.z:0
 if(last&&t-last[0]<1/40&&!s.done&&(car!==1||last[1]===s.v&&last[2]===s.z))return
 if(last&&last[0]===t&&last[1]===a&&last[2]===b)return
 if(!car&&p){
  const {v,ke,pe}=bobEnergy(s,p)
  samples.push([t,a,b,Math.abs(v),ke,pe,ke+pe])
 }else samples.push([t,a,b])
 while(samples.length>2&&samples[1][0]<s.t-10)samples.shift()
}
export function drawChart(canvas,s,car){
 const W=canvas.clientWidth,H=canvas.clientHeight
 if(!W||!H||!s.samples)return
 const dpr=Math.min(window.devicePixelRatio||1,2)
 if(canvas.width!==W*dpr||canvas.height!==H*dpr){canvas.width=W*dpr;canvas.height=H*dpr}
 const measure=car?0:document.getElementById('measure').selectedIndex
 const c=canvas.getContext('2d'), data=measure?s.samples.map(r=>[r[0],r[measure+2]??0,0]):s.samples
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H)
 const orange='#ffb659',blue='#7cdcff',neutral='#b3c5df'
 const span=car?8:6,start=Math.max(0,Math.ceil(s.t)-span)
 const limit=car||measure?Math.max(2,Math.ceil(Math.max(...data.map(row=>Math.max(Math.abs(row[1]),Math.abs(row[2]))))-1e-8)):Math.max(10,Math.ceil(Math.max(...data.map(row=>Math.abs(row[1])))/10)*10)
 const x=t=>32+(W-45)*(t-start)/span,y=v=>20+(H-40)*(1-v/limit)/2
 const label=(t,a,b,color,align='left')=>{c.textAlign=align;c.fillStyle=color;c.fillText(t,a,b)}
 c.textBaseline='middle';c.font='700 12px "Manrope Variable", sans-serif'
 if(car===1||car===2){
   label('A',1,7,orange);label('B',23,7,blue);label(car===2?'Высота, м':'Скорость, м/с',48,7,neutral)
 }else label(car===3?'Удлинение, см':car===4?'Скорость, м/с':document.getElementById('measure').value,0,7,orange)
 label('Время, с',W-2,7,neutral,'right')
 c.font='600 11px "Manrope Variable", sans-serif'
 for(const v of [-limit,0,limit]){
   label(String(v),24,y(v),neutral,'right')
   c.fillStyle=v?'#293954':'#526782';c.fillRect(32,y(v),W-45,1)
 }
 for(let k=0;k<=span;k+=2){
   const t=start+k
   label(String(t),x(t),H-6,neutral,'center')
   c.fillStyle='#334866';c.fillRect(x(t),20,1,H-40)
 }
 c.save();c.beginPath();c.rect(29,14,W-34,H-27);c.clip()
 for(let n=1;n<=(car===1||car===2?2:1);n++){
   c.beginPath()
   c.lineWidth=2.3;c.strokeStyle=c.fillStyle=n===1?orange:blue
   c.setLineDash(n===2?[5,3]:[])
   let prev=data[0][n]
   for(const row of data){
     if(car===1)c.lineTo(x(row[0]),y(prev))
     c.lineTo(x(row[0]),y(row[n]))
     prev=row[n]
   }
   c.lineTo(x(s.t),y(prev));c.stroke()
   c.beginPath();c.arc(x(s.t),y(prev),3,0,Math.PI*2);c.fill()
 }
 c.restore()
}
