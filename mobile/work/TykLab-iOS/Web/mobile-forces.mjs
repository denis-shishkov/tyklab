// Apply the mobile changes to the imported snapshot in memory. Refuse stale substitutions.
import {readFileSync} from 'node:fs'
import {basename} from 'node:path'
export const signedPhysics={name:'signed-physics',setup(b){
 b.onLoad({filter:/[\\/]Museum[\\/]stands[\\/](force(-model|-view|-agent)?|tour(-view|-model|-progress)?|notebook)\.js$/},args=>({
  contents:adapt(basename(args.path),readFileSync(args.path,'utf8')),loader:'js'
 }))
}}
export function adapt(name,src){
 src=src.replaceAll('\r\n','\n')
 const edit=(a,b)=>{if(!src.includes(a))throw Error(name+' needs review at '+a);src=src.replace(a,()=>b)}
 const between=(a,b,value)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<=i)throw Error(name+' needs review at '+a);src=src.slice(0,i)+value+src.slice(j)}
 if(name==='force-model.js'||name==='tour-model.js')src="import {resistance,slide} from '../../signed.js';\n"+src
 if(name==='force-view.js'||name==='tour-view.js')src="import {sketch} from '../../fan-sketch.js';\n"+src
 if(name==='force-model.js'){
  edit('Object.assign(s,{t:0,x:0','Object.assign(s,{fanPhase:0,t:0,x:0')
  edit('dt=Math.min(10-s.t,dt);','dt=Math.min(10-s.t,dt);if(!pair)s.fanPhase+=dt*Math.sign(p.thrust)*Math.sqrt(Math.abs(p.thrust));')
  edit('thrust:[0,12]','thrust:[-12,12]')
  edit('initial:[0,6]','initial:[-6,6]')
  between(' const a=(p.thrust-p.drag)','\n}'," return Math.max(4,Math.ceil(Math.abs(p.initial)*10+Math.max(0,Math.abs(p.thrust)-p.drag)*50/m))")
  edit('carts[i].v>0?p.drag:Math.min(p.drag,thrust)','resistance(carts[i].v,thrust,p.drag)')
  between('  const duration=!pair','\n });',[
   '  if(!pair)return slide(c,dt,p.thrust,i?p.massB:p.mass,p.drag);',
   '  c.x+=c.v*active+a*active**2/2;c.v+=a*active;c.x+=c.v*(dt-active)'
  ].join('\n'))
  edit(' const prev=s.p;', " if((patch.mode||s.p.mode)==='interaction'&&patch.thrust<0)patch.thrust=Math.abs(patch.thrust);\n const prev=s.p;")
 }
 if(name==='force.js'){
  edit("pair?'Сила толчка':'Тяга'","pair?'Сила толчка':'Тяга · вправо (+)'")
  edit("const k=input.dataset.field;input.value=p[k];","const k=input.dataset.field;if(k==='thrust'&&p.mode==='interaction')input.min=0;input.value=p[k];")
  edit("button('coast','Убрать тягу')","button('coast','Убрать тягу')+button('brake','Против хода')")
  edit("else if(k==='coast')","else if(k==='brake')changeForce(s,{thrust:-Math.sign(s.carts[0].v||p.thrust||1)*Math.max(2,Math.abs(p.thrust),p.drag+1)});\n  else if(k==='coast')")
  edit("fmt(a.thrust)+' − '+fmt(a.drag)","fmt(a.thrust)+(a.drag<0?' + ':' − ')+fmt(Math.abs(a.drag))")
  edit("На старте трение покоя не превышает тягу. При движении тормозящая сила постоянна. Масштаб дорожки меняется, смотри на деления.","Трение покоя уравновешивает тягу до заданного предела. При скольжении трение направлено против скорости. Шкала показывает координату в метрах.")
  edit("Убери тягу во время движения и проследи за наклоном графика скорости.","Сдвинь тягу в минус на ходу. Тележка замедлится, а при достаточной тяге поедет влево.")
  edit('Проверь это с трением и без него.','Проверь это с трением и без него. Минус у тяги означает силу влево.')

 }
 if(name==='force-agent.js'){
  edit('тяга 0–12 Н','тяга от −12 до 12 Н, в режиме пары сил задаётся модуль')
  edit("force=t.match(/(\\d","force=t.replace(/−|минус\\s*/g,'-').match(/(-?\\d")
  edit('if(force)op.thrust=+force[1];',"if(force)op.thrust=+force[1];else if(/тормоз|против хода/.test(t)&&p.mode!=='interaction')op.thrust=-Math.sign(s.carts[0].v||1)*Math.max(p.drag+1,2);")
 }
 if(name==='force-view.js'){
  edit('  if(F){','  if(!pair)sketch(g,x,y-54,F,s.fanPhase,col);\n  if(F){')
  edit('arrow(x,y-48,u,y-48,col);','arrow(pair?x:x+10*d,y-48,pair?u:u+9*d,y-48,col);')
  edit('(x+u)/2,y-63,col,12','pair?(x+u)/2:x+d*36,y-63,col,12')
  edit("Math.max(peak,s.trackRange/(s.p.mode==='interaction'?9:5))","Math.max(peak,2)")
  edit("const pair=s.p.mode==='interaction';\n const zero", "const pair=s.p.mode==='interaction'||s.p.thrust<0||s.samples.some(r=>r[1]<0||two&&r[2]<0);\n const zero")
  between(' const range=s.trackRange',' const steps=',[
   " const reach=Math.max(...s.carts.slice(0,two?2:1).map(c=>Math.abs(c.x)));",
   " const range=pair?s.trackRange:Math.max(s.trackRange,Math.ceil(reach)),scale=(pair?Math.max(28,(w-150)/2):W/2)/range;",
   " const section=i=>pair?Math.max(0,Math.ceil(Math.abs(s.carts[i].x)/range-1e-8)-1):0;",
   " const at=i=>w/2+(pair?(i?34:-34):0)+(s.carts[i].x-(i?1:-1)*range*section(i))*scale;\\n"
  ].join('\n').replace('\\n','\n'))
  edit('for(let k=0;k*spacing<=range+.0001;k++)','for(let k=-Math.floor(range/spacing);k*spacing<=range+.0001;k++)')
  edit('const x=edge+k*spacing*scale','const x=w/2+k*spacing*scale')
  edit("text(fmt(Math.abs(F))+' Н'", "text(fmt(F)+' Н'")
  edit('const u=x-14-size*f.drag/16;', 'const u=x-Math.sign(f.drag)*36-size*f.drag/16;')
  edit("arrow(x,y-48,u,y-48,red);text(fmt(f.drag)+' Н',(u+x)/2,y-63,red,12)","arrow(x,y-7,u,y-7,red);text(fmt(-f.drag)+' Н',x-Math.sign(f.drag)*48,y-23,red,10)")

  edit('!two&&c.v>0','!two&&c.v!==0')
  edit('x+Math.min(edge-8,20+6*c.v)','x+Math.sign(c.v)*Math.min(edge-8,20+6*Math.abs(c.v))')
 }
 if(name==='tour.js'){
  edit('Math.abs(s.ang2)>.12&&prev*s.w<0','s.t>=s.captureFrom&&Math.abs(s.ang2)>.00001&&prev*s.w<0')
  edit('s.freeze=!s.freeze;',[
   's.freeze=!s.freeze;',
   '  if(s.n===16&&s.freeze){',
   '   const a=9.81,b=a/s.p.length,k=[0,1,2.4][s.p.link];',
   '   const mid=(a+b)/2+k,r=Math.hypot((a-b)/2,k);',
   '   const hi=Math.sqrt(mid+r),lo=Math.sqrt(mid-r);',
   '   s.captureFrom=Math.PI/(hi-lo)-Math.PI/(hi+lo);',
   '  }'
  ].join('\n'))
  edit("if(s.n===16&&!s.p.link){", "if(s.n===16&&!Math.abs(s.angle??.3)){s.note='Сначала отклони груз А.';return}if(s.n===16&&!s.p.link){")
  src="import {panels,extras,result} from '../../tour-upgrades.js';\nimport {forces as frictionInfo,impact as cartImpact} from './tour-model.js';\n"+src
  edit("if(op==='clear'){s.records=[];s.traces=[]}","if(op==='clear'){s.records=[];s.traces=[];s.baseline=null}\n extras(s,op,{restart,start,change,keep,step,create,forces:frictionInfo,cartImpact});")
  edit("  '<p id=\"tg-drag\">","  panels(s.n,button)+'<p id=\"tg-drag\">")
  edit("function syncLive(s){","function syncLive(s){\n result(s,$('tourResult'),frictionInfo);")
  edit("const field={57:","const field={8:'pull',57:")
  edit("else if(s.n===57)change","else if(s.n===8){change(s,'pull',Math.sign(x-190)*Math.max(0,(Math.abs(x-190)-36)/5));if(!s.playing)start(s)}\n  else if(s.n===57)change")
  edit("if(!s.view3&&![15,16", "if(s.n===8&&(x>387||y>172))return;\n  if(!s.view3&&![8,15,16")
  edit("s.view3||hint[s.n]?'none'", "s.view3||s.n===8||hint[s.n]?'none'")
  edit("if(q===demo){","if(/нул|контроль/.test(l)&&s.n===11)return {text:'Сначала выбери 0 г, затем подвесь 200 г. Ожидай 4 см. Сравни с отметкой на шкале.',action};\n if(q===demo){")
 }
 if(name==='tour-progress.js'){
  edit('mark(t>2.6,p.belt)','mark(!!s.steps[[2,4,8][p.belt]],p.belt)')
  edit('Дождись полного периода и смени скорость ленты.', 'Дождись двух гребней и смени скорость ленты.')
  edit("s.v>0,'moving'","Math.abs(s.v)>0,'moving'")
  edit("&&s.v>0&&forces","&&Math.abs(s.v)>0&&forces")
 }
 if(name==='tour-model.js'){
  edit('displaced:Math.min(mass,volume)','displaced:mass<=volume?mass:mass/7.8')
  edit('const {mass,volume,floats}=water(p)','const {mass,volume,floats,displaced}=water(p)')
  edit('clamp(s.y/d,0,1)*.1;','clamp(s.y/d,0,1)*displaced;')
  edit('После заливания вода заполнит лодку.', 'При полном затоплении объём равен массе стали, делённой на 7,8 кг/л.')

  edit('if(n===16||n===15)s.ang=s.angle??.3;',[
   'if(n===16||n===15)s.ang=s.angle??.3;',
   'if(n===15){s.steps??={};s.crests=s.ang>0?[{t:0,x:0,a:s.ang}]:[]}',
   'if(n===16)s.cut=null;',
   'if(n===19)s.gaps??={};'
  ].join('\n'))
  edit('s.p[k]=v;',[
   's.p[k]=v;',
   'if(s.n===15){if(k==="length")s.steps={};s.crests=!s.t&&s.ang>0?[{t:0,x:0,a:s.ang}]:[]}',
   'if(s.n===16&&k==="length")s.cut=null;'
  ].join('\n'))
  edit('const L=n===15?', 'const velocity=s.v,L=n===15?')
  edit('if(n===15)s.arc+=[2,4,8][p.belt]*h;',[
   'if(n===15){',
   ' const speed=[2,4,8][p.belt];s.arc+=speed*h;',
   ' if(velocity>0&&s.v<=0){',
   '  const dt=h*(-s.v)/(velocity-s.v),crest={t:s.t-dt,x:s.arc-speed*dt,a:s.ang},last=s.crests.at(-1);',
   '  if(last)s.steps[speed]={t:crest.t-last.t,d:crest.x-last.x};',
   '  s.crests=[...s.crests.slice(-1),crest]',
   ' }',
   '}'
  ].join('\n'))
  edit('if(v===s.p[k])return;', 'if(s.n===8)s.ramp=false;if(v===s.p[k])return;')

  edit('peak:0,fall:', 'peak:0,ramp:false,fall:')
  edit('case 8:{\n    const {a,friction}',[
   'case 8:{',
   '    if(s.ramp){',
   '     const {limit,kinetic}=forces(s),t=s.t;',
   '     p.pull=t<2?limit*t/2:t<2.5?limit+4*(t-2):t<3.5?kinetic+(limit+2-kinetic)*(3.5-t):kinetic;',
   '     if(t>=2)s.peak=limit;',
   '     if(t>=5){s.ramp=false;finish(s)}',
   '    }',
   '    const {a,friction}'
  ].join('\n'))

  edit('t:0,playing:false,finished:false,logged:false','fanPhase:0,t:0,playing:false,finished:false,logged:false')
  edit('case 9:\n    s.x+=','case 9:\n    s.fanPhase+=h*Math.sign(p.force)*Math.sqrt(Math.abs(p.force));\n    s.x+=')
  edit("range('Тяга',0,24","range('Тяга · вправо (+)',-24,24")
  edit("range('Тяга Б',1,12","range('Тяга Б · вправо (+)',-12,12")
  edit('s.v>0||s.p.pull>limit?kinetic:s.p.pull','resistance(s.v,s.p.pull,limit,kinetic)')
  between('    const {a,friction}=forces(s);','    break', '    const {limit,kinetic,friction}=forces(s);\\n    s.peak=Math.max(s.peak,Math.abs(friction));slide(s,h,p.pull,4,limit,kinetic);\\n'.replaceAll('\\n','\n'))
  edit('sample(s,s.t,p.pull,forces(s).friction','sample(s,s.t,p.pull,-forces(s).friction')
  edit("'Трение · '+f(friction)","'Трение · '+f(-friction)")
  edit("F − Fтр) / m = ('+f(p.pull)+' − '+f(friction)","F + Fтр) / m = ('+f(p.pull)+(friction<0?' + ':' − ')+f(Math.abs(friction))")
 }
 if(name==='tour-view.js'){
  edit("  text(total?'Контур замкнут':'Разрыв цепи',360,338,total?mint:dim,20)",[
   "  const report=n===39&&Object.keys(s.probes).length===3?'I₁ = I₂ = I₃ · на каждой лампе '+fmt(p.volts/2)+' В':n===40&&par?'I = '+fmt(ia)+' + '+fmt(ib)+' = '+fmt(total)+' А':total?'Контур замкнут':'Разрыв цепи';",
   "  text(report,360,338,total?mint:dim,20)"
  ].join('\n'))
  edit('arrow(156,247,62,247,mint);',[
   'for(const c of s.crests){const x=656-(s.arc-c.x)*23;if(x>=47){line(x,281,x,353,mint,1,[3,4]);dot(x,319-c.a*75,6,mint)}}',
   '   arrow(156,247,62,247,mint);'
  ].join('\n'))
  edit("x=129+Math.min(79,s.x*12)", "x=190")
  edit("arrow(x,120,x+p.pull*7,120,gold);",[
   "const side=Math.sign(p.pull)||1,handle=x+side*(36+5*Math.abs(p.pull));",
   "  line(x,148,x,120,dim,3);coil(x,120,handle,120,7);dot(handle,120,12,gold);dot(handle,120,6,ink);"
  ].join('\n'))
  edit("Тяга и трение · Н / с","Силы, Н · время, с")
  edit("const max=Math.max(9,s.x,s.y)+1;", "const max=Math.max(9,s.x,Math.abs(s.y))+1;")
  edit("  for(let j=1;j<=(second?2:1);j++){",[
   "  if(n===9&&s.baseline){const pts=s.baseline.points.map(([t,v])=>[left+t*dx,bottom-(v+maxY)*dy]);path(pts,mint,8)}",
   "  for(let j=1;j<=(second?2:1);j++){"
  ].join('\n'))
  edit("text('А — сплошная    Б ╌ пунктир'", "text(s.baseline?'А — сплошная    Б ╌ пунктир    Б₁ — зелёная':'А — сплошная    Б ╌ пунктир'")

  edit("cart(x,y,col,fmt(j?s.y:s.x,1)+' м')","cart(x,y,col,fmt(j?s.y:s.x,1)+' м');sketch(g,x,y-50,j?p.force:3,j?s.fanPhase:s.t*Math.sqrt(3),col)")
  edit('const left=x+44,bottom=y+H-28,dx=(W-66)/maxX,dy=(H-68)/maxY;', 'const signed=n===8||n===9,left=x+44,bottom=y+H-28,dx=(W-66)/maxX,dy=(H-68)/maxY/(signed?2:1);')
  edit('bottom-dy*maxY*i/2,x+W-18,bottom-dy*maxY*i/2,rail,1);text(fmt(maxY*i/2,1),left-6,bottom-dy*maxY*i/2','bottom-dy*maxY*i/(signed?1:2),x+W-18,bottom-dy*maxY*i/(signed?1:2),signed&&i===1?dim:rail,1);text(fmt(maxY*(signed?i-1:i/2),1),left-6,bottom-dy*maxY*i/(signed?1:2)')
  edit('bottom-a[j]*dy','bottom-(a[j]+(signed?maxY:0))*dy')

  edit('friction*7','friction*5')
  edit("fmt(friction)+' Н'","fmt(-friction)+' Н'")
  edit("s.v>0?'Скользит'","s.v?'Скользит'")

  edit('x=77+(j?s.y:s.x)*275/max','x=210+(j?s.y:s.x)*134/max')
  edit('Math.max(4,Math.ceil(s.w))','Math.max(4,Math.ceil(Math.abs(s.w)),...s.path.map(a=>Math.ceil(Math.abs(a[2]))),...(s.baseline?.points||[]).map(a=>Math.ceil(Math.abs(a[1]))))')
 }
 if(name==='notebook.js'){
  edit("import {worlds}", "import {forces as cartForces} from './force-model.js';\\nimport {worlds}".replace('\\n','\n'))
  edit("F=p.thrust??p.pull??p.force,drag=s.n===8?friction(s).friction:p.drag||0;", "cf=s.carts?cartForces(s,0):null,F=cf?.thrust??p.thrust??p.pull??p.force,drag=cf?.drag??(s.n===8?friction(s).friction:0);")
  edit("Равнодействующая вдоль движения','Н','F Fт Fтр −',{Fт:N(F),Fтр:N(drag)","Равнодействующая по оси x','Н','F Fт Fтр +',{Fт:N(F),Fтр:N(-drag)")
  edit("kinetic(M,s.carts?.[0].v??s.v)","kinetic(M,s.n===9?s.w:s.carts?.[0].v??s.v)")
 }
 return src
}
