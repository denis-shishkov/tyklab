export const tourAgent={
 rules:'Ты у одного из шестнадцати стендов. Ориентируйся на title, experiment, principle и текущие measurements. Допустимо только {"params":{"ключ":число},"playing":true,"restart":true,"reset":true,"rate":0.5,"theory":true}. Бери ключи из controls, для выбора из choices передавай индекс с нуля, для ползунка число от min до max с шагом step. Передавай только изменённые параметры. Не выдавай решение проверочной задачи. Не придумывай замеры. На стендах 11,39,40,57,103 нет пуска. В опытах 24 после удара, 80 после старта и 115 для начальной массы требуется restart при смене начальных условий.',
 parse(input){
  const params={};
  if(input.params&&typeof input.params==='object')for(const [k,v] of Object.entries(input.params)){
   if(/^[a-z]{1,14}$/.test(k)&&Number.isFinite(v))params[k]=v
  }
  return Object.keys(params).length?{params}:{}
 },
 reply:text=>text
};
