import {progress} from './tour-progress.js';
import {routes,tour,item} from './tour-data.js';
const key='tyklab-pilot-v1';
let data={active:null,rows:[],seq:0},storage=true;
try{const v=JSON.parse(sessionStorage.getItem(key));if(v&&Array.isArray(v.rows))data=v}catch{storage=false}
function save(){try{sessionStorage.setItem(key,JSON.stringify(data))}catch{storage=false}}
export const participating=()=>data.active!==null;
export const inRoute=n=>participating()&&routes[data.active].includes(n);
export const recorded=n=>inRoute(n)&&data.rows.find(r=>r.seq===data.seq&&r.n===n);
export function record(s){
 if(!inRoute(s.n)||recorded(s.n))return;
 data.rows.push({seq:data.seq,group:data.active,n:s.n,skipped:!!s.skipped,pre:s.pre,post:s.post,ease:s.ease,help:!!s.help,changes:s.changes||0,trials:s.trials||0});
 save()
}
const titles=['Силы и плавание','Скорость и падение','Свет и энергия','Колебания и волны'];
const buttons=(g,qs)=>qs.map((q,i)=>'<button data-op="'+g+'" data-i="'+i+'">'+q.replace(/^\+/,'')+'</button>').join('');
export function task(s){
 const d=item(s.n),row=recorded(s.n);
 if(row){s.pre=row.pre;s.post=row.post;s.ease=row.ease}
 const pre=s.pre!=null,post=s.post!=null;
 const next=inRoute(s.n)&&routes[data.active].find(n=>!recorded(n)),destination=next?item(next).path:'/pilot/';
 const answer=(i,arr)=>arr[i]?.replace(/^\+/,'');
 const line=pre?'<div class="tg-note">Прогноз · '+answer(s.pre,d.pre)+(post?' · '+(d.pre[s.pre].startsWith('+')?'совпал':'стоит пересмотреть'):'')+'</div>':'';
 if(!pre)return '<b>1 · Предскажи</b><p>'+d.before+'</p><div class="tg-row">'+buttons('pre',d.pre)+'</div>';
 if(inRoute(s.n)&&!post&&!s.skipped){
  const [count,total,hint]=progress(s);
  if(count<total)return line+'<b>2 · Наблюдай · '+count+' из '+total+'</b><p>'+hint+'</p><button data-op="skip">Не получилось · к вопросу</button>'
 }
 if(!s.seen&&!post&&!s.skipped)return line+'<p>2 · '+d.text+'</p>';
 if(!post)return line+'<b>3 · Проверь себя</b><p>'+d.after+'</p><div class="tg-row">'+buttons('post',d.post)+'</div>';
 const ok=d.post[s.post].startsWith('+');
 return line+'<b>'+(ok?'Верно!':'Разберём ответ')+'</b><p>'+d.after+'<br>Твой ответ · '+answer(s.post,d.post)+(!ok?'. Правильный · '+answer(d.post.findIndex(t=>t.startsWith('+')),d.post):'')+'</p><p>'+d.why+'</p>'+
 (inRoute(s.n)&&!row?'<p>Что получилось с управлением?</p><div class="tg-row">'+buttons('ease',['Самостоятельно','С подсказкой','Запутался'])+'</div>':'<div class="tg-row"><a href="'+destination+'">'+(next?'Дальше · '+item(next).name:'К маршрутам')+' →</a></div>')
}
function csv(){
 const rows=[['Участник на устройстве','Маршрут','Опыт','Название','Прогноз','Прогноз верен','Ответ на перенос','Перенос верен','Управление','Обращение к Вектору','Изменений','Запусков','Опыт завершён']];
 for(const r of data.rows){
  const d=item(r.n),a=d.pre[r.pre],b=d.post[r.post];
  rows.push([r.seq,titles[r.group],r.n,d.name,a.replace(/^\+/,''),+a.startsWith('+'),b.replace(/^\+/,''),+b.startsWith('+'),['Самостоятельно','С подсказкой','Запутался'][r.ease],+r.help,r.changes,r.trials,+!r.skipped])
 }
 const contents=rows.map(row=>row.map(a=>'"'+String(a).replaceAll('"','""')+'"').join(';')).join('\r\n');
 const link=document.createElement('a');link.download='TykLab-pilot-'+data.rows.length+'.csv';
 link.href=URL.createObjectURL(new Blob(['\ufeff',contents],{type:'text/csv;charset=utf-8'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
export function dashboard(host,go,clear){
 function show(){
  const active=participating(),done=active?routes[data.active].filter(recorded).length:0;
  host.innerHTML='<div class="tg-pilot"><small>ТыкЛаб · 7–9 классы</small><h1>Музейный маршрут</h1><p>Выбери программу из четырёх опытов. Сначала сделай прогноз, потом проверь его руками и реши новую задачу. Можно просто открыть любой стенд по названию.</p>'+
   '<p>В режиме группы Вектор отвечает на устройстве. Номер участника, выборы, оценка удобства и счётчики действий хранятся '+(storage?'в этой вкладке до её закрытия':'только до перезагрузки страницы')+'. Имена и тексты чата в отчёт не попадают. Выгрузку сохраняет ведущий. Участие добровольное, можно остановиться на любом шаге.</p>'+
   (active?'<div class="tg-banner">Участник '+data.seq+' · '+titles[data.active]+' · '+done+' из 4 <button id="tg-finish">'+(done===4?'Завершить маршрут':'Закончить досрочно')+'</button></div>':'')+
   '<div class="tg-routes">'+routes.map((r,j)=>'<section><small>0'+(j+1)+' · '+(j===0?'от 7':j===2?'от 8':'от 9')+' класса</small><h2>'+titles[j]+'</h2>'+r.map(n=>'<a href="'+item(n).path+'">'+(recorded(n)?'✓ ':'')+item(n).name+' →</a>').join('')+
   (!active?'<button data-run="'+j+'">Начать с участником</button>':data.active===j&&done<4?'<a class="cta" href="'+item(r.find(n=>!recorded(n))).path+'">Продолжить</a>':'')+'</section>').join('')+'</div>'+
   '<h2>Ведущему</h2><p>Дайте участнику самому выбрать прогноз. Не подсказывайте ответ. Если нужна помощь, отметьте, на чём он остановился. Для следующего школьника завершите текущий маршрут и начните новый. Для каждого устройства сохраните отдельную выгрузку до закрытия вкладки.</p>'+
   '<div class="tg-row"><button id="tg-export" '+(!data.rows.length?'disabled':'')+'>Скачать CSV · '+data.rows.length+' ответов</button><button id="tg-clear">Удалить ответы</button></div>'+
   (data.rows.length?'<details><summary>Сводка по опытам</summary>'+tour.map(d=>{
    const a=data.rows.filter(r=>r.n===d.n);if(!a.length)return '';
    return '<p>'+d.name+' · '+a.length+' ответов. Завершили опыт — '+a.filter(r=>!r.skipped).length+'. Верный прогноз — '+a.filter(r=>d.pre[r.pre].startsWith('+')).length+', перенос — '+a.filter(r=>d.post[r.post].startsWith('+')).length+', справились без помощи — '+a.filter(r=>r.ease===0).length+'.</p>'
   }).join('')+'</details>':'')+'</div>';
  for(const b of host.querySelectorAll('[data-run]'))b.onclick=()=>{clear();data.active=+b.dataset.run;data.seq++;save();go(item(routes[data.active][0]))};
  const end=host.querySelector('#tg-finish');if(end)end.onclick=()=>{data.active=null;clear();save();show()};
  host.querySelector('#tg-export').onclick=csv;
  host.querySelector('#tg-clear').onclick=()=>{if(confirm('Удалить все ответы в этой вкладке? Сначала сохрани CSV, если он нужен.')){data={seq:0,active:null,rows:[]};clear();save();show()}}
 }
 show()
}
