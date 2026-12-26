export function exportNotebook({format,content}){
 if(typeof content!=='string'||content.length>500000||!['csv','print','html'].includes(format))return
 const csv=format==='csv'
 if(!content.startsWith(csv?'\ufeff"№";':'<!doctype html><html lang="ru">'))return
 if(window.LabShare)return window.LabShare.notebook(format,content)
 if(window.webkit?.messageHandlers?.notebookLab)return window.webkit.messageHandlers.notebookLab.postMessage(format+'\n'+content)
 // Local preview of the same packaged report in a desktop browser.
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([content],{type:csv?'text/csv;charset=utf-8':'text/html;charset=utf-8'}))
 link.download='TykLab.'+(csv?'csv':'html')
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
