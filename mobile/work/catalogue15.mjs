import {sequence} from './TykLab-iOS/Web/sequence.js'
import {missions} from './TykLab-iOS/Web/missions.js'
import {labs} from './TykLab-iOS/Web/exhibits.js'
import {forecast} from './TykLab-iOS/Web/predict.js'
import {readFileSync,writeFileSync} from 'node:fs'
const catalog=JSON.parse(readFileSync('TykLab-iOS/TykLab/Laboratory/catalog.json')).experiments
const rows=[['№','Зал','Название в музее','Классы','Вопрос','Действие','Что проверить','Подсказка','Прогноз','Правильный вариант','Модель и допущения','ID','Путь внутри музея']]
for(const [i,id] of sequence.entries()){
 const d=catalog.find(d=>d.id===id),n=i+1
 const a=missions[n],q=forecast(n)
 const hall=[33,56,76,88,100,114,127,144].findIndex(x=>x>=n)
 rows.push([n,['Механика','Электричество','Оптика','Космос','Жидкости и газы','Волны и звук','Тепло и вещество','Микромир'][hall],d.name,a[5],...a.slice(1,5),q.question,q.key,labs.find(e=>e.n===n)?.note||'См. расчёты на стенде',id,d.path])
}
const cell=x=>'"'+String(x).replaceAll('"','""')+'"'
writeFileSync('walk15.csv','\uFEFF'+rows.map(a=>a.map(cell).join(';')).join('\r\n')+'\r\n')
console.log(rows.length-1)
