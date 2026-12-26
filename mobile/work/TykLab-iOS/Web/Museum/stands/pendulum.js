import {motion,retune,record,example,worlds,clamp,rad} from '../physics.js';
import {drawLab,plot} from '../renderer.js';
import {local,fmt,describe} from '../assistant.js';

const charts={angles:'Угол, °',velocity:'Скорость, м/с',kinetic:'Кинетическая, Дж',potential:'Потенциальная, Дж',total:'Полная, Дж'};
export const pendulum={
 id:'pendulum',name:'Маятник',grades:[9,11],halls:[0,5],icon:'orbit',
 tagline:'Что задаёт ритм качелей?',tags:'период частота колебания силы длина масса нить угол луна энергия',
 prompt:'Спроси про маятник…',hello:'Почему одни качели медленнее других? Потяни шар и отпусти. Я могу добавить второй маятник, изменить длину нити или показать силы.',
 quick:[['Что будет на Луне?','Влияет ли масса груза?','Сравни два угла','Замедли время'],['Почему так?','Покажи силы','Сравни две длины','Покажи формулу']],
 label:'Угол отклонения, °',extra:['pair','columns-2','Сравнить'],local,
 create(reduced){
  const s={p:[],m:[],history:[],active:0,playing:!reduced,rate:1,t:0,graph:false,force:false};
  retune(s,[example()]);return s
 },
 tick(s,dt){s.t+=dt;record(s)},
 restart(s){s.t=0;s.m=s.p.map(p=>motion(p));s.history=[];record(s)},
 bind(s,{$,refresh,feedback}){
  $('controls').innerHTML=`<div class="params">
<label>Длина нити <output id="outL"></output><input type="range" min="0.25" max="2.5" step="0.05" id="L"></label>
<label>Масса груза <output id="outM"></output><input type="range" min="0.1" max="10" step=".1" id="M"></label>
<label>Угол отклонения <output id="outA"></output><input type="range" id="A" min="-65" max="65" step="1"></label>
</div>`;
  $('graphTypes').innerHTML=Object.entries(charts).map(([k,v])=>'<button data-curve="'+k+'">'+v.split(',')[0]+'</button>').join('');
  $('graphTypes').onclick=e=>{if(e.target.dataset.curve){s.curve=e.target.dataset.curve;refresh()}};
  $('choose').innerHTML='<button id="selA">А</button><button id="selB">Б</button>';
  $('hint').innerHTML='<i data-lucide="hand"></i> Потяни шар и отпусти';
  const update=(patch,held=-1)=>{
   const list=s.p.slice();list[s.active]={...list[s.active],...patch};
   retune(s,list,held);s.changed=true;refresh()
  };
  for(const key of ['L','M','A'])$(key).oninput=()=>update({[key]:Number($(key).value)});
  for(const world in worlds)$(world).onclick=()=>update({world});
  $('selA').onclick=()=>{s.active=0;refresh()};$('selB').onclick=()=>{s.active=1;refresh()};
  $('extra').onclick=()=>{
   const p=s.p[0],two=s.p.length>1;
   retune(s,two?[p]:[p,{...p,L:p.L>1.5?.75:2}]);s.active=two?0:1;refresh()
  };
  const host=$('labStage');host.style.touchAction='none';
  function point(e){const r=host.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
  function pick(x,y){return s.hits?.find(h=>Math.hypot(x-h.X,y-h.Y)<Math.max(h.size+17,34))}
  let drag;
  host.onpointerdown=e=>{
   const hit=pick(...point(e));if(!hit||drag||e.button!==0)return;
   e.preventDefault();host.setPointerCapture(e.pointerId);s.active=hit.i;s.playing=false;
   update({A:Math.round(s.m[hit.i].at(s.t).angle/rad)},hit.i);
   drag={...hit,id:e.pointerId,cue:feedback.range(s.p[hit.i].A,-65,65)}
  };
  host.onpointermove=e=>{
   const [x,y]=point(e);host.style.cursor=drag?'grabbing':pick(x,y)?'grab':'default';if(drag?.id!==e.pointerId)return;
   update({A:clamp(Math.round(Math.atan2(x-drag.x,Math.max(1,y-drag.y))/rad),-65,65)},drag.i);
   drag.cue(s.p[drag.i].A)
  };
  host.onpointerup=host.onpointercancel=host.onlostpointercapture=e=>{if(drag?.id===e.pointerId){drag=null;s.playing=true;refresh()}};
 },
 sync(s,$){
  $('graphLabel').textContent=charts[s.curve||'angles'];
  for(const b of $('graphTypes').children)b.setAttribute('aria-pressed',b.dataset.curve===(s.curve||'angles'));
  const P=s.p[s.active],two=s.p.length>1;
  for(const k of ['L','M','A']){
   $(k).value=P[k];$('out'+k).textContent=k==='L'?fmt(P.L)+' м':k==='M'?fmt(P.M,1)+' кг':P.A+'°'
  }
  $('choose').hidden=!two;$('selA').setAttribute('aria-pressed',!s.active);$('selB').setAttribute('aria-pressed',!!s.active);
  $('extra').setAttribute('aria-pressed',two);$('hint').hidden=two||s.changed||s.force;
  $('periodTitle').textContent=two?'Периоды А / Б':'Период';
  $('period').innerHTML=s.m.map((m,i)=>'<span class="'+(i?'pb':'pa')+'">'+(s.p[i].A?fmt(m.T)+' с':'Покой')+'</span>').join(' / ');
  $('equations').innerHTML='<p>Период T — время одного полного колебания. Для малых углов достаточно знать длину нити L и ускорение свободного падения g.</p>'+
   s.p.map((p,i)=>{
    const m=s.m[i];
    return `<div class="calc ${i?'blue':''}"><strong>${two?(i?'Б':'А')+' · ':''}${worlds[p.world][0]} · ${p.A}°</strong>
    <div class="formula">T₀ = 2π√(L / g) = 2π√(${fmt(p.L)} / ${fmt(m.g)}) ≈ <b>${fmt(m.small,3)} с</b></div>
    ${p.A?'С поправкой на размах в '+Math.abs(p.A)+'°':'Шар в покое. T₀ относится к малым колебаниям.'}
    ${p.A?`<div class="formula">T = T₀ · K ≈ ${fmt(m.small,4)} × ${fmt(m.T/m.small,5)} ≈ <b>${fmt(m.T,3)} с</b></div>
    <div class="formula">ν = 1 / T ≈ 1 / ${fmt(m.T,4)} ≈ <b>${fmt(1/m.T,3)} Гц</b></div>`:''}
    <div class="formula">F<sub>тяж</sub> = mg = ${fmt(p.M,1)} × ${fmt(m.g)} ≈ <b>${fmt(p.M*m.g,3)} Н</b></div><div class="formula" id="speed${i}"></div></div>`
   }).join('')+'<p>v — скорость груза в этот момент, ω — угловая скорость в рад/с. K учитывает амплитуду. При малых углах он близок к единице. Масса меняет силу тяжести, но сокращается в уравнении движения. Потерь энергии в модели нет.</p><p>Ползунок угла задаёт крайнее положение. Знак определяет сторону старта. При изменении условий сохраняется доля пройденного цикла. Чтобы задать новое положение прямо сейчас, перетащи груз.</p>'
  return P.world
 },
 paint(s,c,$){s.hits=drawLab(c,s);if(s.graph)plot($('chart'),s);
  if($('theory').open)s.m.forEach((m,i)=>{
   const v=Math.abs(m.at(s.t).speed),r=s.history.at(-1);
   $('speed'+i).textContent='v = L · |ω| ≈ '+fmt(s.p[i].L)+' × '+fmt(v,3)+' ≈ '+fmt(s.p[i].L*v,2)+' м/с · Eₖ = mv²/2 = '+fmt(r.kinetic[i])+' Дж · Eₚ = mgL(1 − cos θ) = '+fmt(r.potential[i])+' Дж · E = '+fmt(r.total[i])+' Дж'
  })},
 snapshot(s){return {pendulums:s.p,selected:s.active,values:s.m.map((m,i)=>({period:s.p[i].A?m.T:null,...m.at(s.t)}))}},
 apply(s,a){
  if(Object.hasOwn(charts,a.curve))s.curve=a.curve;
  if(!a.pendulums?.length)return '';
  retune(s,a.pendulums);s.active=s.p.length-1;s.changed=true;
  return describe(s.p)
 }
};
