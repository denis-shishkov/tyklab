import {newton,hooke} from './stands/force.js';
import {imaging} from './stands/imaging.js';
import {optics} from './stands/optics.js';
import {feather} from './stands/feather.js';
import {fall} from './stands/fall.js';
import {pendulum} from './stands/pendulum.js';

import {tourStand} from './stands/tour.js';
export const stands=[tourStand,newton,hooke,imaging,optics,fall,feather,pendulum];
import {rooms,halls,experiments,illustration} from './stands/pages.js';
const entries=experiments.map(d=>{
 const stand=stands.find(item=>item.id===d.stand);
 return {...d,grades:d.grade?[d.grade]:stand.grades,icon:stand.icon,tagline:d.desc,halls:d.stand==='tour'?[d.hall]:stand.halls,tags:d.tags+' '+d.text+' '+(stand.editor?'':stand.tags)}
});
export function museum($,icons){
 function modal(html){
  $('content').innerHTML=html;icons();$('dialog').showModal();
  $('content').querySelectorAll('a').forEach(el=>el.onclick=()=>$('dialog').close())
 }
 const saved=new Set(entries.filter(s=>{try{return localStorage.getItem('saved:'+s.id)==='yes'||s.id==='projector'&&localStorage.getItem('saved:imaging')==='yes'||s.id===pendulum.id&&localStorage.getItem('tyklabStar')==='yes'}catch{return false}}).map(s=>s.id));
 function cards(items){
  return items.map(d=>`<article class="entry"><a href="${d.path}"><span class="badge"><i data-lucide="${d.icon}"></i></span><div><small>${d.grades.join(' и ')} ${d.grade?'класс':'классы'}</small><strong>${d.name}</strong><span>${d.tagline}</span></div></a><button class="save square" data-save="${d.id}"><i data-lucide="bookmark"></i></button></article>`).join('')
 }
 $('halls').innerHTML=rooms.map(({name,path},i)=>{
  const n=entries.filter(d=>d.halls.includes(i)).length;
  return `<a class="hall" href="${path}">${illustration(i)}<span class="number">0${i+1}</span><strong>${name} <i data-lucide="arrow-up-right"></i></strong><small>${n?'Опыты · '+n:'Вопрос зала'}</small></a>`
 }).join('');
 $('close').onclick=()=>$('dialog').close();
 $('dialog').onclick=e=>{if(e.target===$('dialog'))$('dialog').close()};
 function stars(){
  $('savedBody').className='standList';
  $('savedBody').innerHTML=cards(entries.filter(d=>saved.has(d.id)))||'<div class="empty"><p>Здесь появятся любимые опыты</p><a class="cta" href="/">В музей</a></div>';
  for(const el of document.querySelectorAll('.save')){
   const id=el.dataset.save,on=saved.has(id);
   el.classList.toggle('on',on);el.setAttribute('aria-label',el.title=on?'Убрать из избранного':'В избранное');
   el.onclick=()=>{
    if(on)saved.delete(id);else saved.add(id);
    try{localStorage.setItem('saved:'+id,on?'no':'yes');if(id==="projector")localStorage.removeItem("saved:imaging");if(id===pendulum.id)localStorage.removeItem('tyklabStar')}catch{}
    stars()
   }
  }
  icons()
 }
 function search(){
  const q=$('search').value.toLowerCase().replaceAll('ё','е').replace(/класс.*/,'').trim();
  const matches=entries.filter(d=>(q||!d.id.startsWith("laser-"))&&[d.name,d.tagline,d.tags,...d.halls.map(i=>halls[i][0]),...d.grades].join(' ').toLowerCase().replaceAll('ё','е').includes(q));
  $('standList').innerHTML=cards(matches)||'<p>Такого опыта пока нет. Попробуй «падение» или «маятник».</p>';stars()
 }
 $('search').oninput=search;search();
 return {stars,setHall(i){$('mechanics').textContent=halls[i][0];$('mechanics').href=rooms[i].path},guide(){
  modal('<section><div class="kicker">Вектор</div><h2>Какой опыт обсудим?</h2>'+entries.map(d=>`<a class="cta" href="${d.path}">${d.name}</a>`).join('')+'</section>')
 }}
}
