
const ids=('scale stack robot chase strobe ferry puck tour-friction tour-double-force sensors tour-spring-scale springs launcher clocks tour-sand-trace tour-coupled chaos film tour-air-gap chute arcs target spread tour-collision pool cradle').split(' ')
const tour={39:'current',40:'garland',57:'shadows',80:'satellite',89:'steel-boat',93:'diver',101:'pulse',103:'silence',115:'melting'}
export const sequence=Array.from({length:144},(_,i)=>ids[i]||(tour[i+1]?'tour-'+tour[i+1]:'exp'+(i+1)))
export const ordinal=d=>sequence.indexOf(d.id)+1
const folds=s=>s.toLowerCase().replaceAll('ё','е')
const groups=[
 ['Вся программа',null],
 ['На кухне',[2,90,116,117,124,126,115]],
 ['Полетели!',[18,20,21,22,80,82,86]],
 ['В ритме',[14,15,16,101,105,106,112,113]],
 ['Разглядеть невидимое',[57,77,78,109,114,129,130,139]],
 ['От атома до звезды',[128,131,132,85,135,137,138]]
]
let hall=-1,track=0
export function catalogControls($,halls,refresh){
 const panel=document.createElement('div')
 panel.id='labPicker'
 const select=(k,title,items)=>'<select aria-label="'+title+'" id="'+k+'">'+items.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select>'
 panel.innerHTML=select('pickHall','Зал',['Все залы',...halls.map(a=>a[0])])+select('pickTrack','Маршрут',groups.map(a=>a[0]))+'<small id="pickResult" aria-live="polite"></small>'
 $('standList').before(panel)
 $('search').placeholder='Тема, класс или №'
 $('pickHall').onchange=e=>{track=0;hall=+e.target.value-1;$('pickTrack').value=0;$('search').value='';refresh()}
 $('pickTrack').onchange=e=>{hall=-1;track=+e.target.value;$('pickHall').value=0;$('search').value='';refresh()}
}
export function lookup($,entries,halls){
 const raw=folds($('search').value.trim()),num=raw.match(/^(?:№|#|опыт)\s*(\d+)$/)||raw.match(/^(\d{2,3})$/)
 const terms=raw.replace(/класс.*/,'').trim().split(/\s+/)
 const set=groups[track][1]
 const all=entries.filter(d=>{
  if(num)return ordinal(d)===+num[1]
  if(hall!==-1&&!d.halls.includes(hall)||set&&!set.includes(ordinal(d)))return false
  if(!raw&&d.id.startsWith('laser-'))return false
  if(/^\d+\s*класс/.test(raw))return d.grades.some(g=>{
   const [a,b=a]=String(g).split(/\D+/).map(Number);return a<=+terms[0]&&+terms[0]<=b
  })
  const keywords=folds([d.name,d.tagline,d.tags,...d.halls.map(i=>halls[i][0]),...d.grades].join(' '))
  return terms.every(q=>keywords.includes(q))
 })
 if(set&&!num)all.sort((a,b)=>set.indexOf(ordinal(a))-set.indexOf(ordinal(b)))
 $('pickResult').textContent='Найдено · '+all.length
 return all
}
export function neighbours(d,pages,el){
 const n=ordinal(d),via=groups[track][1],list=via?.includes(n)?via:null
 el.hidden=!n
 if(!n){el.innerHTML='';return}
 const idx=list?list.indexOf(n):n-1,L=list?list.length:144
 const link=j=>{
  const q=pages.get(sequence[(list?list[j]:j+1)-1])
  return q?'<a href="'+q.path+'"><small>'+(j<idx?'← Назад':'Дальше →')+' · №'+ordinal(q)+'</small><b>'+q.name+'</b></a>':'<span></span>'
 }
 el.innerHTML='<small>'+(list?groups[track][0]:'Программа опытов')+' · '+(idx+1)+' из '+L+'</small>'+link(idx-1)+link(idx+1)
}
