function download(name,content,type){
 parent.postMessage({lab:'notebook',format:type==='text/csv'?'csv':type==='print'?'print':'html',content},'*')
}
function confirmNotebook(title){
 return new Promise(resolve=>{
  const box=document.createElement('dialog')
  box.id='clearReport'
  box.innerHTML='<form method="dialog"><strong></strong><p>Удалённые данные нельзя восстановить. Сохранённые файлы останутся.</p><div class="tg-row"><button value="cancel">Отмена</button><button value="delete">Удалить</button></div></form>'
  box.querySelector('strong').textContent=title
  document.body.append(box)
  box.onclose=()=>{box.remove();resolve(box.returnValue==='delete')}
  box.showModal()
 })
}
