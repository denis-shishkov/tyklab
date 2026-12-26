import {worlds} from '../physics.js';
import {calculate} from './image-model.js';
import {forces as friction,water} from './tour-model.js';

// Walk the expression backwards to
// isolate any of its leaves. Only these trusted formulas are executable.
const operations={
 '+':[(a,b)=>a+b,(v,b)=>v-b,(v,a)=>v-a],
 '−':[(a,b)=>a-b,(v,b)=>v+b,(v,a)=>a-v],
 '×':[(a,b)=>a*b,(v,b)=>v/b,(v,a)=>v/a],
 '/':[(a,b)=>a/b,(v,b)=>v*b,(v,a)=>a/v],
 '²':[a=>a*a,Math.sqrt],
 '√':[Math.sqrt,a=>a*a],
 sin:[a=>Math.sin(a*Math.PI/180),a=>Math.asin(a)*180/Math.PI]
};
const pretty=n=>String(+n.toPrecision(7)).replace('.',',');
function tree(rpn){
 const stack=[];
 for(const token of rpn.split(' ')){
  if(!Object.hasOwn(operations,token)){stack.push({token});continue}
  const children=stack.splice(1-operations[token].length);
  stack.push({token,children})
 }
 if(stack.length!==1)throw Error('formula');
 return stack[0]
}
function value(node,vars){
 const {token,children}=node;
 return children?operations[token][0](...children.map(n=>value(n,vars))):token==='π'?Math.PI:Number(vars[token]??token)
}
function print(node,vars={}){
 const {token:k,children:c}=node;
 if(!c)return k in vars?'('+pretty(vars[k])+')':k;
 if(c.length===1)return k==='²'?print(c[0],vars)+'²':k+'('+print(c[0],vars)+')';
 return '('+print(c[0],vars)+' '+k+' '+print(c[1],vars)+')'
}
function contains(node,k){return node.token===k||node.children?.some(n=>contains(n,k))}
function isolate(node,key,result,vars){
 if(node.token===key)return result;
 const {token,children:c}=node,i=contains(c[0],key)?0:1;
 return isolate(c[i],key,operations[token][i+1](result,c.length===2?value(c[1-i],vars):0),vars)
}
export function solve(row,key,vars){
 const {lhs,expr,fields}=row;
 // Flight time occurs twice. Select the non-negative time of impact.
 let answer;
 if(lhs==='H'&&key==='t'){
  const v=vars['v₀'],g=vars.g;
  if(g<=0)throw Error('Для этой формулы нужно положительное ускорение падения.');
  answer=(Math.sqrt(v*v+2*g*vars.H)-v)/g
 }else answer=key===lhs?value(expr,vars):isolate(expr,key,vars[lhs],vars);
 const all={...vars,[key]:answer};
 for(const [name,[unit,,signed]] of Object.entries(fields)){
  const v=all[name];
  if(!Number.isFinite(v))throw Error('Нет однозначного конечного ответа. Проверь делители и исходные данные.');
  if((!signed&&v<0)||(unit==='°'&&v>90))throw Error('В этих условиях нет решения в допустимом диапазоне.')
 }
 const check=value(expr,all);
 if(!Number.isFinite(check)||Math.abs(check-all[lhs])>1e-8*Math.max(1,Math.abs(all[lhs])))throw Error('Подстановка не даёт решения. Проверь исходные данные.');
 return {answer,check:print(expr,all)+' = '+pretty(check)}
}
function formula(name,unit,expr,params,signed=false){
 const [lhs,...rest]=expr.split(' '),node=tree(rest.join(' '));
 return {name,lhs,expr:node,display:lhs+' = '+print(node),fields:{[lhs]:[unit,0,signed],...params}}
}
const f=formula;
const N=v=>['Н',v,true],m=v=>['м',v],kg=v=>['кг',v],sec=v=>['с',v],speed=v=>['м/с',v,true],acc=v=>['м/с²',v,true],cm=v=>['см',v,true],ohm=v=>['Ом',v];
const weight=(M,g)=>f('Сила тяжести','Н','F m g ×',{m:kg(M),g:acc(g)});
const period=(L,g)=>f('Период при малых углах','с','T 2 π × L g / √ ×',{L:m(L),g:acc(g)});
const fall=(H,g)=>f('Из покоя в вакууме','с','t 2 H × g / √',{H:m(H),g:acc(g)});
const kinetic=(M,v)=>f('Кинетическая энергия','Дж','E m v ² × 2 /',{m:kg(M),v:['м/с',Math.abs(v)]});
const spring=(k,x)=>f('Сила упругости по модулю','Н','F k x ×',{k:['Н/м',k],x:m(Math.abs(x))});
const power=(a,M)=>f('Второй закон Ньютона','Н','F m a ×',{m:kg(M),a:acc(a)},true);
const lens=(u,v)=>f('Тонкая линза или сферическое зеркало','см','F 1 1 u / 1 v / + /',{u:cm(u),v:cm(Number.isFinite(v)?v:30)},true);
const zoom=(a,b)=>f('Угловое увеличение трубы со знаком','×','Г -1 Fоб × Fок /',{Fоб:cm(a),Fок:cm(b)},true);
const frequency=T=>f('Частота','Гц','ν 1 T /',{T:sec(T)});
const potential=(M,g,h)=>f('Потенциальная энергия','Дж','E m g × h ×',{m:kg(M),g:acc(g),h:m(h)});
export function relations(id,s){
 const p=id==='pendulum'?s.p[s.active]:s.p||{},g=worlds[p.world]?.[1]??9.81;
 if(id==='pendulum'){
  const r=s.m[s.active].at(s.t);
  return [period(p.L,g),frequency(s.m[s.active].T),weight(p.M,g),kinetic(p.M,p.L*r.speed),potential(p.M,g,p.L*(1-Math.cos(r.angle))),
   f('Период по секундомеру','с','T t n /',{t:sec(10),n:['раз',5]})]
 }
 if(id==='free-fall'){
  const t=(Math.sqrt(p.down**2+2*g*p.height)-p.down)/g;
  return [fall(p.height,g),f('Бросок в вакууме, ось вниз','м','H v₀ t × g t ² × 2 / +',{'v₀':speed(p.down),t:sec(t),g:acc(g)}),
   f('Горизонтальный путь со знаком, вакуум','м','x vₓ t ×',{'vₓ':speed(p.vx),t:sec(t)},true),weight(p.massB,g),kinetic(p.massB,Math.hypot(p.down,p.vx))]
 }
 if(id==='feather'||s.n===19){
  const q=id==='feather'?p:s.fall.p;
  return [fall(q.height,g),f('Сопротивление воздуха','Н','F ρ C × S × v ² × 2 /',{ρ:['кг/м³',1.2*q.density/100],C:['',1.2],S:['м²',q.area/10000],v:['м/с',2]}),weight(.002,g)]
 }
 if(id==='hooke'||s.n===11){
  const k=p.stiffness??49.05,M=id==='hooke'?p.load:p.load===4?.1:p.load/10;
  return [f('Удлинение в равновесии','м','x m g × k /',{m:kg(M),g:acc(g),k:['Н/м',k]}),spring(k,s.x||M*g/k),weight(M,g),f('Энергия пружины','Дж','E k x ² × 2 /',{k:['Н/м',k],x:m(Math.abs(s.x||M*g/k))})]
 }
 if(id==='newton'||s.n===8||s.n===9){
  const M=p.mass||4,F=p.thrust??p.pull??p.force,drag=s.n===8?friction(s).friction:p.drag||0;
  return [power((F-drag)/M,M),f('Скорость при постоянном ускорении','м/с','v v₀ a t × +',{'v₀':speed(p.initial||0),a:acc((F-drag)/M),t:sec(s.t||1)},true),f('Равнодействующая вдоль движения','Н','F Fт Fтр −',{Fт:N(F),Fтр:N(drag)},true),kinetic(M,s.carts?.[0].v??s.v),
   f('Импульс силы','Н·с','J F t ×',{F:N(F),t:sec(.6)},true)]
 }
 if(id==='optics'){
  const o=s.scene.items.find(x=>x.id===s.scene.selected)||s.scene.items[0];
  const a=s.paths?.[0]?.legs.find(l=>l.event)?.event?.incidence??30;
  const refraction=f('Закон Снеллиуса · углы от нормали','', 'n₂ n₁ α sin × β sin /',{'n₁':['',1],α:['°',a],β:['°',Math.asin(Math.sin(a*Math.PI/180)/(o?.n||1.6))*180/Math.PI]});
  const mirror=f('Закон отражения · от нормали','°','β α',{α:['°',a]});
  return o?.type==='mirror'?[mirror,refraction]:o?.type==='lens'?[lens(30,1/(1/o.f-1/30)),refraction]:[refraction,mirror]
 }
 if(id==='imaging'){
  const a=calculate(p);
  if(p.mode==='eye')return [f('Коррекция у глаза без зазора','дптр','D Δ A −',{Δ:['дптр',p.defect,true],A:['дптр',p.accommodation]},true),f('Оптическая сила','дптр','D 1 F /',{F:['м',p.power?1/p.power:1,true]},true)];
  if(p.mode==='microscope')return [f('Увеличение микроскопа по модулю','×','Г M 25 × Fок /',{M:['×',p.micro],Fок:cm(a.fe)}),lens(a.u,a.v)];
  if(['binoculars','telescope'].includes(p.mode))return [zoom(p.fo,p.fe),f('Длина трубы в фокусе','см','L Fоб Fок +',{Fоб:cm(p.fo),Fок:cm(p.fe)}),f('Площадь объектива','см²','S π D ² × 4 /',{D:['см',p.aperture]})];
  const u=p.mode==='camera'?p.distance:p.u,v=Number.isFinite(a.v)?a.v:-u;
  if(p.mode==='mirror'&&p.flat)return [f('Плоское зеркало · изображение за зеркалом','см','v -1 u ×',{u:cm(u)},true)];
  if(p.mode==='bench'&&p.second)return [f('Расстояние от второй линзы до промежуточного изображения со знаком','см','u₂ d v₁ −',{d:cm(p.gap),'v₁':cm(p.u===p.f?30:1/(1/p.f-1/u))},true),lens(u,1/(1/p.f-1/u))];
  return [lens(u,v),f('Линейное увеличение','×','Г -1 v × u /',{v:cm(v),u:cm(u)},true),...(p.mode==='mirror'?[f('Радиус сферического зеркала','см','R 2 F ×',{F:cm(p.f)},true)]:[])]
 }
 switch(s.n){
  case 15:case 16:return [period(p.length,g),frequency(2*Math.PI*Math.sqrt(p.length/g)),s.n===15?f('Шаг рисунка на ленте','см','x v T ×',{v:['см/с',[2,4,8][p.belt]],T:sec(2*Math.PI*Math.sqrt(p.length/g))}):f('Энергия связи','Дж','E k x ² × 2 /',{k:['Н/м',[0,1,2.4][p.link]],x:m(.2)})];
  case 24:return [f('Суммарный импульс','кг·м/с','p m₁ v₁ × m₂ v₂ × +',{'m₁':kg(p.massA??2),'v₁':speed(s.v1),'m₂':kg(p.mass),'v₂':speed(s.v2)},true),kinetic(p.massA??2,s.v1),kinetic(p.mass,s.v2)];
  case 39:case 40:return [f('Закон Ома · замкнутая цепь','А','I U R /',{U:['В',p.volts],R:ohm(p.parallel?5:20)}),f('Последовательно','Ом','R R₁ R₂ +',{'R₁':ohm(10),'R₂':ohm(10)}),f('Параллельно','Ом','R 1 1 R₁ / 1 R₂ / + /',{'R₁':ohm(10),'R₂':ohm(10)}),f('Мощность','Вт','P I ² R ×',{I:['А',p.volts/10],R:ohm(10)})];
  case 57:return [f('Крайняя тень, смещение со знаком','мм','x x₀ d +',{'x₀':['мм',p.offset,true],d:['мм',p.spread,true]},true),f('Яркость одного канала RGB','', 'C 255 k ×',{k:['доля',p.red]})];
  case 80:return [f('Круговая орбита','км/с','v μ r / √',{μ:['км³/с²',398600],r:['км',Math.hypot(s.x,s.y)]}),f('Период круговой орбиты','с','T 2 π × r × v /',{r:['км',8000],v:['км/с',p.speed]})];
  case 89:return [f('Сила Архимеда','Н','F ρ g × V ×',{ρ:['кг/м³',1000],g:acc(g),V:['м³',water(p).displaced/1000]}),weight(water(p).mass,g)];
  case 93:return [f('Закон Бойля — Мариотта','мл','V₂ p₁ V₁ × p₂ /',{'p₁':['кПа',100],'V₁':['мл',2],'p₂':['кПа',p.squeeze]})];
  case 101:return [f('Время до конца шнура','с','t L v /',{L:m(6),v:speed(p.velocity)})];
  case 103:return [f('Длина волны','м','λ v ν /',{v:speed(340),ν:['Гц',p.freq]}),frequency(1/p.freq)];
  case 115:return [f('Время плавления','с','t λ m × P /',{λ:['Дж/г',334],m:['г',s.initialIce],P:['Вт',p.watts]}),f('Количество теплоты','Дж','Q P t ×',{P:['Вт',p.watts],t:sec(s.t||1)})]
 }
 return []
}
