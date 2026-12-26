import {relations,solve} from './notebook.js';
const $=id=>document.getElementById(id);
const number=n=>String(+n.toPrecision(9)).replace('.',',');
export function worksheet(stand,s){
 const host=$('worksheet');
 host.open=false;
 host.innerHTML='<summary>Свои данные и обратные задачи</summary><div class="paper"><select id="relation" aria-label="Формула"></select><strong id="math"></strong><p>Что найти? Выбери одну величину, остальные введи в указанных единицах.</p><div id="unknown" class="labOptions"></div><div id="given"></div><div id="solution" aria-live="polite"></div><button id="sample">Взять значения со стенда</button><small>Расчёт ведётся отдельно от опыта. Начальные значения можно менять. Для модулей берём неотрицательный корень.</small></div>';
 let list,row,key,data;
 function calculate(){
  const target=$('solution');
  try{
   const vars={};
   for(const input of $('given').querySelectorAll('input')){
    const str=input.value.trim().replace(',','.').replace('−','-');
    if(!str||!Number.isFinite(Number(str)))throw Error('Введи число для '+input.name);
    vars[input.name]=Number(str)
   }
   const result=solve(row,key,vars);data={...vars,[key]:result.answer};
   target.textContent=key+' = '+number(result.answer)+' '+row.fields[key][0]+'\nПроверка  ·  '+result.check;
   target.classList.remove('invalid')
  }catch(e){target.textContent=e.message;target.classList.add('invalid')}
 }
 function render(){
  $('math').textContent=row.display;
  $('unknown').replaceChildren();$('given').replaceChildren();
  for(const [k,[unit]] of Object.entries(row.fields)){
   const b=document.createElement('button');b.textContent=k+(unit?' · '+unit:'');
   b.setAttribute('aria-pressed',k===key);b.onclick=()=>{key=k;render()};$('unknown').append(b);
   if(k===key)continue;
   const label=document.createElement('label');label.textContent=k+(unit?', '+unit:'');
   const input=document.createElement('input');input.name=k;input.inputMode=row.fields[k][2]?'text':'decimal';input.value=number(data[k]);
   input.autocomplete='off';input.oninput=calculate;label.append(input);$('given').append(label)
  }
  calculate()
 }
 function select(){
  row=list[$('relation').selectedIndex];key=row.lhs;
  data=Object.fromEntries(Object.entries(row.fields).map(([k,v])=>[k,v[1]]));
  render()
 }
 function load(){
  const i=$('relation').selectedIndex;
  list=relations(stand.id,s);$('relation').replaceChildren(...list.map(r=>new Option(r.name)));
  $('relation').selectedIndex=i<list.length&&i>=0?i:0;select()
 }
 $('sample').onclick=load;$('relation').onchange=select;
 host.ontoggle=()=>{if(host.open&&!list)load()}
}
