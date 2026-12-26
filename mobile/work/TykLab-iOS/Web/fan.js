import * as T from 'three'

// Visual speed is deliberately slowed down. The dynamics use the chosen net thrust.
export function makeFan(parent,{group,mesh,block,disc,ring,batch,iron,black,matte,silver,gold,ice,fire}){
 const frame=group(parent,0,1.74,0),rotor=group(frame)
 const hoop=(x,r,t,m)=>{ring(frame,x,0,0,r,t,m,'z').rotation.y=Math.PI/2}
 // Bracket and cylindrical safety cage. The axle stays parallel to the rail.
 for(const side of [-1,1]){
  const arm=block(frame,0,-.55,side*.286,.20,.43,.092,iron,.025)
  arm.rotation.x=-side*.47
  block(frame,0,-.73,side*.185,.43,.08,.19,black)
  hoop(side*.106,.579,.032,silver)
  hoop(side*.114,.537,.012,ice)
  disc(frame,side*.19,0,0,.129,.054,black,'x')
  disc(frame,side*.222,0,0,.086,.016,fire,'x')
 }
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,y=Math.cos(a),z=Math.sin(a)
  block(frame,0,y*.58,z*.58,.22,.043,.045,matte,.01).rotation.x=a
  if(i%2===0)block(frame,-.151,y*.34,z*.34,.032,.45,.028,iron,.009).rotation.x=a
 }
 disc(rotor,0,0,0,.126,.31,gold,'x')
 // A swept, twisted airfoil. Each span section has a convex cross-section.
 function blade(a,r0,r1,mat){
  const vertices=[],uv=[],indices=[],n=12,k=10
  for(let i=0;i<=n;i++){
   const r=r0+(r1-r0)*i/n,u=(r-.11)/.405,roll=.37-.22*u
   const chord=.078+.069*Math.sin(u*2.15),sweep=.085*u*u
   for(let j=0;j<=k;j++){
    const b=j*2*Math.PI/k,c=chord*Math.cos(b),h=.018*Math.sin(b)
    const z=sweep+c*Math.cos(roll)-h*Math.sin(roll)
    vertices.push(c*Math.sin(roll)+h*Math.cos(roll),r*Math.cos(a)-z*Math.sin(a),z*Math.cos(a)+r*Math.sin(a))
    uv.push(i/n,j/k)
    if(i<n&&j<k){const p=i*(k+1)+j,q=p+k+1;indices.push(p,p+1,q,p+1,q+1,q)}
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices);geo.computeVertexNormals();mesh(rotor,geo,mat)
 }
 for(let i=0;i<4;i++){const a=i*Math.PI/2+.24;blade(a,.11,.44,gold);blade(a,.44,.512,fire)}
 batch(rotor);batch(frame)
 // A single, depth-tested buffer holds the tapered traces in the moving air.
 const jets=10,verts=jets*6,geo=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(verts*3),3).setUsage(T.DynamicDrawUsage)
 const rgba=new T.BufferAttribute(new Float32Array(verts*4),4).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos);geo.setAttribute('color',rgba)
 const wake=mesh(frame,geo,new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,side:T.DoubleSide}))
 wake.frustumCulled=false
 return function show(active,F,phase){
  frame.visible=active
  if(!active)return
  rotor.rotation.x=phase*4.3
  wake.visible=!!F
  if(!F)return
  const side=-Math.sign(F),level=Math.sqrt(Math.abs(F)/4)
  for(let i=0;i<jets;i++){
   const u=(i*.618034+phase*Math.sign(F)*1.47)%1
   const t=u<0?u+1:u
   const angle=i*2.39996,r=(.17+.28*(i%4)/3)*(1+.21*t)
   const y=r*Math.cos(angle),z=r*Math.sin(angle)
   const length=.44+level*.42,x=.17+(.42+level*.66)*t
   const w=.023+.014*level,opacity=(1-t*t)*(.83+.17*level)
   const emit=(j,offset,dy,alpha)=>{
    const v=i*6+j
    pos.setXYZ(v,side*(x+length*offset),y+dy*w,z)
    rgba.setXYZW(v,.16,.82,1,opacity*alpha)
   }
   emit(0,0,0,.24);emit(1,.79,-1,.91);emit(2,.79,1,.91)
   emit(3,.72,-2,1);emit(4,.72,2,1);emit(5,1,0,1)
  }
  pos.needsUpdate=rgba.needsUpdate=true
 }
}
