function reportCount(n){
 const suffix=n%100>=11&&n%100<=14?'ов':n%10===1?'':n%10>=2&&n%10<=4?'а':'ов'
 return n+' ответ'+suffix
}
// WKWebView has no default JavaScript confirm panel.
function confirmClear(){
 return new Promise(resolve=>{
  const box=document.createElement('dialog')
  box.id='clearReport'
  box.setAttribute('aria-labelledby','clearTitle')
  box.innerHTML='<form method="dialog"><strong id="clearTitle">Удалить ответы всех участников?</strong><p>Если нужен отчёт, сначала сохрани CSV. Удалённые ответы нельзя восстановить.</p><div class="tg-row"><button value="cancel">Отмена</button><button value="delete">Удалить ответы</button></div></form>'
  document.body.append(box)
  box.onclose=()=>{box.remove();resolve(box.returnValue==='delete')}
  box.showModal()
 })
}
