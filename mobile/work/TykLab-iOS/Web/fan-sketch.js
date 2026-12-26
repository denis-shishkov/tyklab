// Side view for the two small museum tracks. No motor in impulse-only mode.
export function sketch(g,x,y,F,phase,col){
 const d=Math.sign(F),angle=phase*4.3
 g.save();g.translate(x,y)
 g.lineCap='round'
 function line(x,y,u,v,c,w){g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
 line(0,0,0,15,'#96acbf',4)
 if(d){
  const u=(phase*d%1+1)%1
  for(let i=0;i<3;i++){
   const h=i*7-7,t=(u+i/3)%1,r=9+t*16
   g.globalAlpha=.92-.52*t
   line(-d*r,h,-d*(r+6+Math.sqrt(Math.abs(F))*2),h,'#70edff',2)
  }
  g.globalAlpha=1
 }
 g.beginPath();g.ellipse(0,0,7,13,0,0,Math.PI*2);g.fillStyle='#102039';g.fill();g.strokeStyle='#c1e3ff';g.lineWidth=1.6;g.stroke()
 for(let j=0;j<4;j++){
  const a=angle+j*Math.PI/2
  line(0,0,4*Math.cos(a),10*Math.sin(a),col,3.8)
 }
 line(-2,0,2,0,'#fff7dd',4)
 g.restore()
}
