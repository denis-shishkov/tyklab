import {optics} from './stands/optics.js';
import {fall} from './stands/fall.js';
import {pendulum} from './stands/pendulum.js';

export const stands=[optics,fall,pendulum];
const halls=[
 ['Механика','Движение и силы','Как падают тела и почему раскачивается маятник? Выбери опыт и попробуй изменить одно условие.',''],
 ['Электричество','Куда девается ток?','Если поставить в цепь две лампочки последовательно, получит ли вторая меньше тока?','В установившемся режиме сила тока одинакова во всей последовательной цепи. В лампочках электрическая энергия переходит в свет и тепло. Сами заряды продолжают движение.'],
 ['Оптика','Откуда в призме радуга?','Белый луч входит в стекло, а с другой стороны появляется цветная полоса. Призма создаёт новые цвета?','Цвета уже есть в белом свете. Стекло преломляет их по-разному. В обычной стеклянной призме фиолетовый свет отклоняется сильнее красного.'],
 ['Космос','Что держит кольца Сатурна?','Почему кольца не оседают на планете, если Сатурн притягивает их?','Кольца состоят из огромного числа частиц, в основном льда. Частицы движутся вбок так быстро, что при падении огибают планету. Каждая летит по своей орбите.'],
 ['Жидкости и газы','Почему стальной корабль плавает?','Если бросить в воду стальную гайку, она утонет. Как огромный корабль держится на поверхности?','Полый корпус вытесняет много воды. Когда вес вытесненной воды равен весу корабля, тот плавает. Попробуй дома превратить шарик фольги в лодочку.'],
 ['Волны и звук','Услышишь ли ты хлопок на Луне?','Два космонавта стоят рядом на поверхности Луны. Один хлопает в ладоши. Что слышит второй без рации?','Звуку нужна среда. В почти пустом пространстве между скафандрами звуку не по чему идти. Радиоволны проходят и через вакуум.'],
 ['Тепло и вещество','Почему лёд не нагревается?','Подогреваем смесь льда и воды. Почему термометр какое-то время показывает 0 °C?','При нормальном давлении тепло идёт на плавление льда. Когда он весь растает, температура воды начнёт расти.'],
 ['Микромир','Почему неон светится?','Как газ в вывеске превращает электрическую энергию в красно-оранжевый свет?','При столкновениях с электронами атомы получают энергию. Возвращаясь к состояниям с меньшей энергией, они излучают свет с определёнными длинами волн.']
];
function illustration(i){
 if(i<4)return '<div class="art" style="--pos:'+i/3*100+'%"></div>';
 const [color,shape]=[
  ['#51daff',`<path d="M150 31 C146 64 101 89 101 127 A49 49 0 0 0 199 127 C199 89 154 64 150 31Z" fill="url(#glow4)" stroke-width="2"/><path d="M135 96 Q100 143 143 158" stroke="white" stroke-width="4"/>`+[1,2,3,4].map(n=>`<ellipse cx="150" cy="177" rx="${32*n}" ry="${7*n}" opacity="${1-n*.16}"/>`).join('')],
  ['#c494ff',Array.from({length:28},(_,j)=>`<path opacity="${.28+.7*j/28}" d="M-5 ${120+j} C90 ${-100+j*12} 210 ${305-j*12} 305 ${115+j}"/>`).join('')],
  ['#ff7848',Array.from({length:24},(_,j)=>`<circle cx="${150+Math.cos(j*2.4)*Math.sqrt(j)*23}" cy="${117+Math.sin(j*2.4)*Math.sqrt(j)*17}" r="${6+j%5*2}" fill="url(#glow6)"/>`).join('')],
  ['#81ffcc',[0,60,120].map(a=>`<g transform="rotate(${a} 150 120)"><ellipse cx="150" cy="120" rx="100" ry="36" stroke-width="2"/><circle cx="250" cy="120" r="7" fill="white"/></g>`).join('')+'<circle cx="150" cy="120" r="24" fill="url(#glow7)"/>']
 ][i-4];
 return `<div class="art science" style="--tone:${color}"><svg viewBox="0 0 300 260" aria-hidden="true"><defs><radialGradient id="glow${i}" cx=".35" cy=".2" r=".78"><stop stop-color="white"/><stop offset=".25" stop-color="${color}"/><stop offset=".84" stop-color="#131a32"/><stop offset="1" stop-color="${color}"/></radialGradient></defs><g stroke="${color}" fill="none">${shape}</g></svg></div>`
}
export function museum($,icons){
 function modal(html){
  $('content').innerHTML=html;icons();$('dialog').showModal();
  $('content').querySelectorAll('a').forEach(el=>el.onclick=()=>$('dialog').close())
 }
 const saved=new Set(stands.filter(s=>{try{return localStorage.getItem('saved:'+s.id)==='yes'||s===pendulum&&localStorage.getItem('tyklabStar')==='yes'}catch{return false}}).map(s=>s.id));
 function cards(items){
  return items.map(d=>`<article class="entry"><a href="#${d.id}"><span class="badge"><i data-lucide="${d.icon}"></i></span><div><small>${d.grades.join(' и ')} классы</small><strong>${d.name}</strong><span>${d.tagline}</span></div></a><button class="save square" data-save="${d.id}"><i data-lucide="bookmark"></i></button></article>`).join('')
 }
 const inHall=i=>stands.filter(d=>d.halls.includes(i));
 $('halls').innerHTML=halls.map(([name],i)=>`<button class="hall">${illustration(i)}<span class="number">0${i+1}</span><strong>${name} <i data-lucide="arrow-up-right"></i></strong><small>${inHall(i).length?inHall(i).length+' '+(inHall(i).length===1?'эксперимент':'эксперимента'):'Вопрос зала'}</small></button>`).join('');
 function hall(i){
  const [name,title,descr,explain]=halls[i];
  modal(illustration(i)+`<section><div class="kicker">${name}</div><h2>${title}</h2><p>${descr}</p>${explain?`<details><summary>Узнать ответ <i data-lucide="chevron-down"></i></summary><div class="explain">${explain}</div></details>`:''}${inHall(i).map(s=>`<a href="#${s.id}" class="cta">${s.name} <i data-lucide="arrow-right"></i></a>`).join('')}</section>`)
 }
 $('halls').querySelectorAll('button').forEach((el,i)=>el.onclick=()=>hall(i));

 $('close').onclick=()=>$('dialog').close();
 $('dialog').onclick=e=>{if(e.target===$('dialog'))$('dialog').close()};
 $('about').onclick=()=>modal('<div class="figure"></div><section><div class="kicker">Интерактивный музей физики</div><h2>ТыкЛаб</h2><p>Здесь можно трогать всё. Сделай прогноз, измени одно условие и проверь, что получилось. Вектор умеет управлять стендами и объяснять наблюдения.</p><p>В залах с пометкой «Вопрос зала» пока доступны короткие опыты для размышления.</p></section>');
 function stars(){
  $('savedBody').className='standList';
  $('savedBody').innerHTML=cards(stands.filter(d=>saved.has(d.id)))||'<div class="empty"><p>Здесь появятся любимые опыты</p><a class="cta" href="#home">В музей</a></div>';
  for(const el of document.querySelectorAll('.save')){
   const id=el.dataset.save,on=saved.has(id);
   el.classList.toggle('on',on);el.setAttribute('aria-label',el.title=on?'Убрать из избранного':'В избранное');
   el.onclick=()=>{
    if(on)saved.delete(id);else saved.add(id);
    try{localStorage.setItem('saved:'+id,on?'no':'yes');if(id===pendulum.id)localStorage.removeItem('tyklabStar')}catch{}
    stars()
   }
  }
  icons()
 }
 function search(){
  const q=$('search').value.toLowerCase().replaceAll('ё','е').replace(/класс.*/,'').trim();
  const matches=stands.filter(d=>[d.name,d.tagline,d.tags,...d.halls.map(i=>halls[i][0]),...d.grades].join(' ').toLowerCase().replaceAll('ё','е').includes(q));
  $('standList').innerHTML=cards(matches)||'<p>Такого опыта пока нет. Попробуй «падение» или «маятник».</p>';stars()
 }
 $('search').oninput=search;search();
 return {stars,setHall(i){$('mechanics').textContent=halls[i][0];$('mechanics').onclick=()=>hall(i)},guide(){
  modal('<section><div class="kicker">Вектор</div><h2>Какой опыт обсудим?</h2>'+stands.map(d=>`<a class="cta" href="#${d.id}">${d.name}</a>`).join('')+'</section>')
 }}
}
