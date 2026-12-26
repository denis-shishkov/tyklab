import {create,duration,seek,measure,update,equation,read,fmt,clamp} from './exhibit.js'
import {paintSchool} from './school-art.js'
const btn=(k,v)=>'<button data-school="'+k+'">'+v+'</button>'
export function makeStand(d){
 const {id,n,name,desc,page,inputs}=d
 const controls=Object.entries(inputs),actions=Object.entries(d.buttons||{})
 const status=s=>s.note||d.status?.(s,read(d,s))||(d.end?'Время · '+fmt(s.t)+' с':d.tip)
 const guide=s=>d.tip+' '+d.answer+' '+d.labels.slice(0,2).map((l,i)=>l+' ≈ '+fmt(read(d,s).out[i])).join(' · ')
 function bind(s,{$,refresh}){
  const host=$('labStage'),dock=$('editorDock')
  $('settingsTitle').textContent=d.settings||'Настройки опыта'
  $('editorHead').innerHTML='<h2>'+desc+'</h2><p>'+page.text+'</p>'
  dock.innerHTML='<div class="scRow">'+(d.end?btn('play','Пуск')+btn('rewind','К началу')+btn('pace','1×'):'')+actions.map(([title],i)=>btn(i,title)).join('')+btn('math','Расчёт')+btn('pin','Сравнить')+'</div><div class="scFoot"><span id="scCheck" role="status"></span>'+btn('take','＋ Замер')+'</div><div id="expPin"></div>'
  $('controls').innerHTML=controls.map(([k,a])=>a.names?'<div class="expChoices"><b>'+a.title+'</b><div class="scRow">'+a.names.map((l,i)=>btn(k+':'+i,l)).join('')+'</div></div>':'<label><span>'+a.title+' <output id="mo-'+k+'"></output></span><input id="sc-'+k+'" aria-label="'+a.title+'" type="range" min="'+a.min+'" max="'+a.max+'" step="'+a.step+'"></label>').join('')+'<p>'+d.tip+'</p><p>'+(d.note||'')+'</p>'
  function set(obj){if(obj)update(d,s,obj)}
  function go(t){s.playing=false;seek(d,s,t)}
  dock.onclick=$('controls').onclick=e=>{
   const k=e.target.closest('button')?.dataset.school
   if(!k)return
   if(k==='pace'){s.labSpeed=({1:.5,0.5:.25,0.25:2,2:1})[s.labSpeed||1];refresh();return}
   if(k==='math'){const inst=host.closest('.instrument');if(inst?.classList.contains('full'))inst.querySelector('#expand')?.click();$('theory').open=true;$('theory').scrollIntoView({block:'start'});return}
   if(k==='take'){document.querySelector('#labBook:not([hidden]) [data-lab=take]')?.click();$('scCheck').textContent=$('labFlash').textContent;return}
   s.note=''
   if(k==='play'){
    if(s.finished)seek(d,s,0)
    s.playing=!s.playing
   }else if(k==='rewind'){go(0);d.rewind?.(s)}
   else if(k==='pin')s.ref=s.ref?null:read(d,s).out.slice()
   else if(k.includes(':')){const [key,index]=k.split(':');set({[key]:+index})}
   else{
    const action=actions[+k][1]
    if(typeof action==='function')action(s,set,go)
    else set(action)
   }
   refresh()
  }
  $('controls').oninput=e=>{
   const k=e.target.id.slice(3)
   if(k in inputs){s.note='';set({[k]:+e.target.value});refresh()}
  }
  if(!d.touch&&!d.space&&!d.end)return
  let finger=null
  function move(e){
   if(finger?.id!==e.pointerId)return
   const r=host.getBoundingClientRect(),x=(e.clientX-r.left)*640/r.width,y=(e.clientY-r.top)*420/r.height
   s.note=''
   if(finger.time)go(duration(d,s)*(x-19)/602)
   else if(!d.touch||d.touch(s,x,y,set,go,finger)===false){
    if(d.space){s.az=finger.az+(x-finger.x)*.009;s.tilt=clamp(finger.tilt+(y-finger.y)*.009,-1.23,1.35)}
   }
   refresh()
  }
  host.style.touchAction=d.touch||d.space?'none':'pan-y'
  host.onpointerdown=e=>{
   if(finger)return
   const r=host.getBoundingClientRect(),x=(e.clientX-r.left)*640/r.width,y=(e.clientY-r.top)*420/r.height
   const time=!!d.end&&y>335
   if(!time&&(!d.space&&!d.touch||y>335))return
   finger={id:e.pointerId,x,y,time,az:s.az,tilt:s.tilt};host.setPointerCapture(e.pointerId);move(e)
  }
  host.onpointermove=move
  host.onpointerup=host.onlostpointercapture=host.onpointercancel=e=>{if(finger?.id===e.pointerId)finger=null}
 }
 function math(s,$){
  $('equations').innerHTML='<p>'+d.answer+'</p>'+equation(d,measure(d,s).values)
 }
 function compare(s,$){
  const el=$('expPin')
  if(!el)return
  const out=read(d,s).out
  const html=s.ref?'<table><thead><tr><th>Величина</th><th>Было</th><th>Сейчас</th><th>Δ</th></tr></thead><tbody>'+s.ref.slice(0,4).map((x,i)=>'<tr><td>'+d.labels[i]+'</td><td>'+fmt(x)+'</td><td>'+fmt(out[i])+'</td><td>'+fmt(out[i]-x)+'</td></tr>').join('')+'</tbody></table>':''
  if(el.dataset.html!==html){el.innerHTML=html;el.dataset.html=html}
 }
 function sync(s,$){
  const btn=k=>$('lab').querySelector('[data-school="'+k+'"]')
  if(d.end){btn('pace').textContent=fmt(s.labSpeed||1)+'×';btn('pace').setAttribute('aria-label','Скорость показа '+fmt(s.labSpeed||1)+'×')}
  if(d.end)btn('play').textContent=s.playing?'Пауза':s.finished?'Снова':'Пуск'
  btn('pin').textContent=s.ref?'Снять сравнение':'Сравнить'
  btn('pin').setAttribute('aria-pressed',!!s.ref)
  for(const [k,a] of controls){
   if(a.names)a.names.forEach((v,i)=>btn(k+':'+i).setAttribute('aria-pressed',s.p[k]===i))
   else{
    const el=$('sc-'+k);el.value=s.p[k]
    $('mo-'+k).textContent=fmt(s.p[k])+' '+a.unit
    el.parentElement.style.display=d.hide?.(k,s)?'none':''
   }
  }
  $('scCheck').textContent=status(s);math(s,$);compare(s,$)
 }
 return {id,name,timeUnit:d.timeUnit,tagline:desc,icon:'chart-spline',editor:true,halls:[page.hall],school:true,
  create:()=>create(d),bind,sync,tick:(s,dt)=>seek(d,s,s.t+dt),measure:s=>measure(d,s),interval:s=>duration(d,s)/9,restart:s=>Object.assign(s,create(d)),
  paint(s,c,$){paintSchool(id,s,c);if(s.playing){$('scCheck').textContent=status(s);if($('theory').open)math(s,$);compare(s,$)}},
  hello:page.text,prompt:'Как проверить результат?',quick:Array(2).fill(['Дай подсказку','Покажи расчёт','Запиши замер']),
  local:(q,s)=>{
   const actual=read(d,s).out
   if(/подсказ|что делать|с чего/i.test(q))return {text:d.tip+' '+(s.ref?'Сравни колонки «Было» и «Сейчас».':'Нажми «Сравнить» перед изменением одного условия.'),action:{}}
   if(s.ref&&/сравн|разниц|изменил/i.test(q))return {text:actual.slice(0,3).map((x,i)=>d.labels[i]+' · '+fmt(s.ref[i])+' → '+fmt(x)+' (Δ '+fmt(x-s.ref[i])+')').join('\n')+'\n'+d.answer,action:{}}
   return {text:guide(s),action:/расч|формул/.test(q)?{theory:true}:{}}
  },apply(){},snapshot(){return {}}}
}
