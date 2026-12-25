export const fmt=n=>Number.isFinite(n)?String(+n.toPrecision(7)).replace('.',','):'—';
export const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function number(text){
 const raw=text.trim().replace(',','.').replace('−','-');
 if(!raw)return null;
 const n=Number(raw);
 return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw)&&Math.abs(n)<=1e12&&(!n||Math.abs(n)>=1e-12)?n:NaN
}
export function pairs({rows,x,y}){
 return rows.map(({values},i)=>[values[x],values[y],i+1]).filter(([a,b])=>Number.isFinite(a)&&Number.isFinite(b)).sort((a,b)=>a[0]-b[0])
}
const span=v=>[Math.min(...v),Math.max(...v)];
export function insight(data,labels){
 const pts=pairs(data),n=pts.length;
 if(!n)return data.rows.length?'Нет пар чисел для этих осей. Проверь пропуски или выбери другие столбцы.':'Запиши первый замер, затем измени только одно условие.';
 if(n===1)return 'Есть одна точка. Измени «'+labels[data.x]+'» и сделай ещё два замера.';
 const [x0,y0,i]=pts[0],[x1,y1,j]=pts.at(-1),ys=pts.map(p=>p[1]),[min,max]=span(ys);
 const prefix='Точек на графике · '+n+'. ';
 if(x1===x0)return prefix+'При одном X среднее Y ≈ '+fmt(ys.reduce((a,b)=>a+b)/n)+', размах '+fmt(max-min)+'. Измени X, чтобы проверить зависимость.';
 if(min===max)return prefix+'При X от '+fmt(x0)+' до '+fmt(x1)+' значение Y оставалось равным '+fmt(min)+'. Проверь результат ещё при одном X.';
 return prefix+'В строках №'+i+' и №'+j+' X меняется от '+fmt(x0)+' до '+fmt(x1)+', Y от '+fmt(y0)+' до '+fmt(y1)+'. Наклон между этими точками ΔY/ΔX ≈ '+fmt((y1-y0)/(x1-x0))+'. '+(n===2?'Добавь точку между ними.':'Проверь, как лежат остальные точки относительно этой прямой.')
}
function scale(values,start,end){
 let [lo,hi]=span(values);
 if(lo===hi){const pad=Math.abs(lo)*.1||1;lo-=pad;hi+=pad}
 // Keep the five tick labels distinct even for nearly equal measurements.
 if(hi-lo<Math.max(Math.abs(hi),Math.abs(lo))*.001){const pad=Math.abs(hi)*.001;lo-=pad;hi+=pad}
 const at=v=>start+(end-start)*((v-lo)/(hi-lo));
 const ticks=Array.from({length:5},(_,i)=>lo+(hi-lo)*i/4);
 return {at,ticks}
}
const tick=v=>{const s=fmt(+v.toPrecision(5));return s.length>7?v.toExponential(1).replace('.',','):s};
export function chart(data,labels){
 const points=pairs(data),n=points.length;
 if(!n)return '<p class="labEmpty">'+insight(data,labels)+'</p>';
 const x=scale(points.map(p=>p[0]),84,475),y=scale(points.map(p=>p[1]),206,21);
 const grid=x.ticks.map((v,i)=>{
  const a=x.at(v),b=y.at(y.ticks[i]);
  return '<path d="M'+a+' 21V206 M84 '+b+'H475" stroke="currentColor" opacity=".18"/>'+
   '<text x="'+a+'" y="233" text-anchor="middle">'+tick(v)+'</text>'+
   '<text x="74" font-size="13" y="'+(b+5)+'" text-anchor="end">'+tick(y.ticks[i])+'</text>'
 }).join('');
 const coords=points.map(([a,b])=>x.at(a)+','+y.at(b)).join(' ');
 const line=data.line&&n>1?'<polyline points="'+coords+'" stroke="#2aa9c9" stroke-width="2.6" fill="none"/>':'';
 const dots=points.map(([a,b,i])=>'<circle cx="'+x.at(a)+'" cy="'+y.at(b)+'" r="5" stroke="currentColor" stroke-width="1.2" fill="#ec953c"><title>№'+i+' · '+fmt(a)+' / '+fmt(b)+'</title></circle>').join('');
 return '<figure class="labFigure"><figcaption>Y · '+esc(labels[data.y])+'</figcaption><svg role="img" aria-label="График по таблице, точек '+n+'" viewBox="0 0 520 248" fill="currentColor" font-family="sans-serif" font-size="15">'+grid+'<path d="M84 21V206H475" stroke="currentColor" fill="none"/>'+line+dots+'</svg><figcaption>X · '+esc(labels[data.x])+'</figcaption></figure>'
}
export function csv(rows,labels){
 return '\ufeff'+[['№',...labels,'Источник'],...rows.map(({values,source},i)=>[i+1,...values.map(v=>v==null?'':fmt(v)),source])].map(row=>row.map(cell=>'"'+String(cell).replaceAll('"','""')+'"').join(';')).join('\r\n')
}
export const paperStyle=`
.labPaper{color:#172845;background:white;margin:auto;max-width:980px;font:15px/1.5 system-ui,sans-serif;overflow-wrap:anywhere;padding:22px}
.labPaper h1{font-size:26px;margin:6px 0}.labPaper h2{font-size:17px;margin:18px 0 4px;break-after:avoid}
.labPaper p{white-space:pre-wrap;margin:5px 0}.labPaper small{color:#376279}
.labPaper .labTable{overflow-x:auto}.labPaper table{border-collapse:collapse;width:100%;font-size:12px;min-width:560px;font-variant-numeric:tabular-nums}
.labPaper th,.labPaper td{padding:5px;border:1px solid #bbcad5;text-align:center}.labPaper th:first-child{width:3ch}
.labPaper tr,.labPaper figure{break-inside:avoid}.labPaper figure{margin:10px auto;max-width:480px}
.labPaper .labFigure,.labPaper .labFigure svg,.labPaper .labFigure figcaption{color:#172845;background:white;padding:0}
.labPaper svg{display:block;width:100%}.labPaper figcaption:last-child{text-align:right}
@page{size:A4;margin:13mm}
@media print{.labPaper{font-size:11pt;padding:0}.labPaper .labTable{overflow:visible}.labPaper table{font-size:8pt;min-width:0}.labPaper td{white-space:nowrap}.labPaper td:last-child{white-space:normal}.labPaper th,.labPaper td{padding:2px}.labPaper figure{max-width:105mm}}
`;
export function paper(data,labels,title,date){
 const section=(name,value)=>value?'<h2>'+name+'</h2><p>'+esc(value)+'</p>':'';
 const table='<table><thead><tr><th>№</th>'+[...labels,'Источник'].map(l=>'<th>'+esc(l)+'</th>').join('')+'</tr></thead><tbody>'+
 data.rows.map(({values,source},i)=>'<tr><td>'+(i+1)+'</td>'+values.map(v=>'<td>'+fmt(v)+'</td>').join('')+'<td>'+esc(source)+'</td></tr>').join('')+'</tbody></table>';
 return '<article class="labPaper"><small>ТыкЛаб · Лабораторная работа · '+esc(date)+'</small><h1>'+esc(title)+'</h1>'+
 section('Цель',data.goal)+section('Гипотеза',data.idea)+section('Ход работы и наблюдения',data.notes)+
 '<h2>Измерения</h2><div class="labTable">'+table+'</div><small>Стенд даёт значения из физической модели. Прочерк означает отсутствие данных.</small>'+
 (pairs(data).length?'<h2>График</h2>'+chart(data,labels):'')+section('Вывод',data.conclusion)+'</article>'
}
