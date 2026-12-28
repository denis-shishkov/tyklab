// Qualitative dispersion inset. Three sample wavelengths, angular spread enlarged.
const bands=['#ff7379','#80f0bc','#6fafff']
export function prism(mode){
 return `<svg class="opArt" aria-hidden="true" viewBox="0 0 400 202">
 <path d="M142 22L65 166H219Z" fill="#68cffe28" stroke="#90d5fd" stroke-width="2"/>
 <path d="M8 122L103 95" stroke="white" stroke-width="5"/>
 ${bands.map((color,i)=>`<path d="M103 95L${184.25+i*3.20833} ${101+i*6} L${!mode||mode===i+1?386:271} ${!mode||mode===i+1?121+32*i:101+6*i+(271-184.25-i*3.20833)*(20+26*i)/(386-184.25-i*3.20833)}" stroke="${color}" stroke-width="3" fill="none"/>`).join('')}
 ${mode?'<rect x="270" y="66" width="12" height="106" rx="4" fill="'+bands[mode-1]+'aa"/>':''}
 <g fill="#e1efff" font-size="15" font-weight="750" text-anchor="middle"><text x="54" y="87">Белый</text><text x="142" y="190">Призма</text><text x="275" y="44">${mode?'Фильтр':'Без фильтра'}</text></g></svg>`
}
export function spectrum(){
 return '<details class="opSpectrum"><summary>Ещё опыт · призма и цвет</summary><p>Почему белый свет меняет цвет? Призма отклоняет волны разных длин на разные углы. Это дисперсия. В обычном стекле синий луч отклоняется сильнее красного.</p><div class="opBands">'+prism(0)+'</div><div class="fSet">'+['Без фильтра','Красный','Зелёный','Синий'].map((v,i)=>'<button data-band="'+i+'" aria-pressed="'+(i===0)+'">'+v+'</button>').join('')+'</div><p class="opBandHint">Выбери красный фильтр. Сможешь ли ты увидеть сквозь него предмет, отражающий только синий свет?</p><small>Показаны три цвета непрерывного спектра, разделение усилено. Фильтры идеальные.</small></details>'
}
