// Only numerical model values are interpolated. No notebook text goes into the markup.
import {labById} from './exhibits.js'
import {equation} from './exhibit.js'
const f=n=>String(+n.toFixed(5)).replace('.',',').replace('-','−')
const frac=(a,b)=>'<span class="scFrac"><span>'+a+'</span><span>'+b+'</span></span>'
const row=s=>'<div class="scEq">'+s+'</div>'
export function equations(id,[a,b,c,d,e,h,j,k]){
 if(id==='arcs'){
  const one=(angle,L,T)=>k?row('L ≈ '+f(c)+' cos '+f(angle)+'° · '+frac('1 − exp(−'+f(k)+' · '+f(T)+')',f(k)))+row('L ≈ '+f(L)+' м'):row('L = '+frac(f(c)+'² sin (2 · '+f(angle)+'°)','9,81')+' ≈ '+f(L)+' м')
  return row(k?'L = v₀ cos α · '+frac('1 − exp(−kt)','k'):'L = '+frac('v₀² sin 2α','g'))+one(a,d,h)+one(b,e,j)
 }
 if(id==='target')return row('Δy = '+frac('gt²','2')+' ≈ '+frac(f(h)+' · '+f(a)+'²','2')+' ≈ '+f(e)+' м')+row('y = v₀t sin α − Δy')+row('y ≈ '+f(k)+' · '+f(a)+' · sin '+f(j)+'° − '+f(e)+' ≈ '+f(c)+' м')
 if(id==='spread')return row('L̄ = '+frac('Σ Lᵢ',a)+' ≈ '+f(b)+' м')+row('σ = √('+frac('Σ (Lᵢ − L̄)²',a)+') ≈ '+f(c)+' м')+row('ΔL̄ ≈ '+f(b)+' − '+f(d)+' ≈ '+f(e)+' м')
 if(id==='pool')return row('pₓ = m (vₐₓ + vᵦₓ)')+row('pₓ ≈ '+f(j)+' · ('+f(c)+' + '+f(e)+') ≈ '+f(j*b)+' кг·м/с')+row('p<sub>z</sub> ≈ '+f(j)+' · ('+f(d)+' + ('+f(h)+')) ≈ 0')+row('v⃗ₐ · v⃗ᵦ = 0')
 if(id==='cradle')return row('E = Σ ('+frac('mᵢvᵢ²','2')+' + mᵢghᵢ)')+row('ΔE ≈ '+f(c)+' − '+f(b)+' ≈ '+f(c-b)+' Дж')+row('Сохранилось '+frac(f(b),f(c))+' · 100 % ≈ '+f(100*b/c)+' %')
 if(id==='chaos')return row('d = √(Δx² + Δy²)')+row('d ≈ √(('+f(c)+')² + ('+f(d)+')²)')+row('d ≈ '+f(b)+' м при t ≈ '+f(a)+' с')
 if(id==='film')return e>0?row('Δt = '+frac('Б − А','ν')+' = '+frac(d+' − '+c,a)+' ≈ '+f(e)+' с')+row('g ≈ '+frac('2h','Δt²')+' ≈ '+frac('2 · '+f(b),f(e)+'²')+' ≈ '+f(h)+' м/с²')+row('δ = '+frac('g − 9,81','9,81')+' · 100 % ≈ '+f(j)+' %'):'<p>Поставь обе метки по порядку, чтобы получить численный расчёт.</p>'+row('g ≈ '+frac('2h','Δt²'))
 if(id==='chute')return row('F<sub>с</sub> = '+frac('ρCSv²',2)+' ≈ '+f(e)+' Н')+row('a = '+frac('mg − F<sub>с</sub>','m')+' ≈ '+frac(f(d)+' − '+f(e),f(d/9.81))+' ≈ '+f(c)+' м/с²')+row('v<sub>пр</sub> = √('+frac('2mg','ρCS')+') ≈ '+f(h)+' м/с')
 if(id==='sensors')return row('F<sub>А</sub> = −F<sub>Б</sub> ≈ '+f(b)+' Н')+row('a<sub>А</sub> = '+frac(f(b),f(h))+' ≈ '+f(d)+' м/с²')+row('a<sub>Б</sub> = '+frac(f(c),f(j))+' ≈ '+f(e)+' м/с²')
 if(id==='springs')return row('K = '+(a===h?'k':a<h?frac('k','2'):'2k')+' = '+f(a)+' Н/м')+row('Δx = '+frac('mg','K')+' ≈ '+frac(f(e),f(a))+' м ≈ '+f(b)+' см')+row('F₁ ≈ '+f(c)+' Н, Δx₁ ≈ '+f(d)+' см')
 if(id==='launcher')return row('E₀ = '+frac('kx₀²',2)+' = '+frac(f(j)+' · '+f(a/100)+'²',2)+' ≈ '+f(b)+' Дж')+row('E₀ = '+frac('kx²',2)+' + '+frac('mv²',2))+row(f(d)+' + '+f(e)+' ≈ '+f(b)+' Дж')
 if(id==='clocks')return row('T₁ = 2π√('+frac('m','k')+') ≈ '+f(2*Math.PI*Math.sqrt(a/1000/h))+' с')+row('T₂ ≈ 2π√('+frac('ℓ','g')+') ≈ '+f(2*Math.PI*Math.sqrt(j/9.81))+' с')+row('m = '+f(a/1000)+' кг, ℓ = '+f(j)+' м')

 if(id==='chase')return row('xₐ = '+d+' + '+f(e)+' · '+f(a)+' ≈ '+f(b)+' м')+row('xᵦ = '+f(h)+' · '+f(a)+' ≈ '+f(c)+' м')+
  (h>e?row('t = '+frac('фора','vᵦ − vₐ')+' = '+frac(d,f(h)+' − '+f(e))+' ≈ '+f(d/(h-e))+' с'):row('vᵦ ≤ vₐ · встречи нет'))
 if(id==='strobe')return row('a = '+frac(5,7)+' g sin '+f(h)+'° ≈ '+f(e)+' м/с²')+row('s = '+frac('at²',2)+' ≈ '+frac(f(e)+' · '+f(c),2)+' ≈ '+f(b)+' м')
 if(id==='ferry')return row('vₓ = '+f(e)+' + 3 sin ('+f(d)+'°) ≈ '+f(h)+' м/с')+row('vᵧ = 3 cos ('+f(d)+'°) ≈ '+f(j)+' м/с')+row('t = '+frac('12 м','vᵧ')+' ≈ '+f(12/j)+' с')+row('Снос у берега ≈ '+f(12*h/j)+' м')
 if(id==='puck')return row('v = '+f(e)+' − '+f(h)+' ≈ '+f(j)+' м/с')+row('Δx = '+f(c)+' − '+f(d)+' ≈ '+f(b)+' м')

 if(id==='scale')return row('c = '+frac('10 мм',10/a)+' = '+a+' мм')+row('ℓ = x₂ − x₁ = '+d+' − '+c+' = '+b+' мм')
 if(id==='stack')return row('d = '+frac('h','N')+' = '+frac(b+' мм',a)+' = '+f(c)+' мм')+
   row('Δd = '+frac('Δh','N')+' = '+frac('0,5 мм',a)+' = '+f(d)+' мм')
 return row('v = '+frac('Δx','Δt')+' = '+frac(f(d)+' − '+f(b),f(c)+' − '+f(a))+' = '+f((d-b)/(c-a))+' м/с')
}
export function schoolExample(id,rows){
 if(!labById.has(id)&&!['scale','stack','robot','chase','strobe','ferry','puck','sensors','springs','launcher','clocks','chaos','film','chute','arcs','target','spread','pool','cradle'].includes(id))return ''
 let i=rows.length-1
 while(i>=0&&(rows[i].source!=='Стенд'||!rows[i].values.every(Number.isFinite)))i--
 if(i<0)return ''
 const v=rows[i].values
 let heading='Расчёт по строке '+(i+1),values=v
 if(id==='robot'){
  const prior=rows[i-1]
  if(!prior||prior.source!=='Стенд'||!prior.values.every(Number.isFinite)||v[0]<=prior.values[0])return ''
  values=[prior.values[0],prior.values[1],v[0],v[1]]
  heading='Средняя проекция скорости между замерами '+i+' и '+(i+1)
 }
 return '<section style="break-inside:avoid"><h2>'+heading+'</h2>'+(labById.has(id)?equation(labById.get(id),values):equations(id,values))+'</section>'
}
