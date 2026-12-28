import {build} from 'esbuild';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
const req=createRequire(import.meta.url);
const file=x=>fs.readFileSync(x,'utf8'), bytes=x=>fs.readFileSync(x).toString('base64');
const result=await build({entryPoints:['app.js'],footer:{js:file('statistics.js')},bundle:true,loader:{'.wav':'binary'},format:'iife',write:false,minify:true,legalComments:'inline',target:'es2021'});
let fonts='',licenses='';
for(let pkg of ['three','lucide','@fontsource-variable/manrope']){
 let dir=path.dirname(req.resolve(pkg));
 while(!fs.existsSync(path.join(dir,'LICENSE'))) {if(dir===path.dirname(dir))throw Error(pkg);dir=path.dirname(dir)}
 licenses+=file(path.join(dir,'LICENSE'))+'\n';
 if(pkg.includes('manrope')) for(let set of ['cyrillic','latin']){
 const data=bytes(path.join(dir,'files/manrope-'+set+'-wght-normal.woff2'));
 fonts+=`@font-face{font-family:Manrope;src:url(data:font/woff2;base64,${data}) format("woff2");font-weight:200 800;unicode-range:${set==='latin'?'U+0000-03ff,U+2000-2fff':'U+0400-052f'};}`;
 }
}
const doc=`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#090e19"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="ТыкЛаб"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon-180.png"><link rel="icon" href="/icon-192.png"><title>ТыкЛаб — интерактивный музей физики</title><meta name="description"><meta name="robots"><link rel="canonical"><style>${fonts}.land,.art{background-image:url(data:image/png;base64,${bytes('atlas.png')})}.avatar,.figure{background-image:url(data:image/png;base64,${bytes('vector.png')})}${file('style.css')+file('mobile.css')+file('museum.css')+file('optics.css')+file('imaging.css')+file('tour.css')+file('sound.css')+file('voice.css')+file('lab.css')+file('report.css')}</style></head><body>${file('layout.html')}<script>${result.outputFiles[0].text.replaceAll('</script','<\\/script')}</script><!--${licenses.replaceAll('--','—')}--></body></html>`;
fs.writeFileSync('index.html',doc);
