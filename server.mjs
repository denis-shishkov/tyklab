import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {config,converse} from './connector.mjs';
import {parseEnv} from 'node:util';
import {isIP} from 'node:net';
import {quota} from './quota.mjs';
export function server(conf,options={}){
 const html=readFileSync(new URL('./index.html',import.meta.url));
 const assets=new Map();
 const fingerprint=createHash('sha256').update(html);
 for(const [name,type] of Object.entries({'manifest.webmanifest':'application/manifest+json','icon-192.png':'image/png','icon-180.png':'image/png','icon-512.png':'image/png','sw.js':'text/javascript'})){
  let data=readFileSync(new URL('./pwa/'+name,import.meta.url));
  fingerprint.update(data);
  if(name==='sw.js')data=Buffer.from(data.toString().replace('__BUILD__',fingerprint.digest('hex').slice(0,20)));
  assets.set('/'+name,{data,type})
 }
 const prod=options.public===true;
 const budget=quota(options.file,options.minute,options.day);
 let active=0;
 const app=createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; worker-src 'self'; manifest-src 'self'; font-src data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
  function end(status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))}
  const host=req.headers.host;
  if(req.url==='/healthz'&&req.method==='GET')return end(200,{ok:true});
  if(prod?host!=='tyklab.ru':!['127.0.0.1:','localhost:'].some(h=>host===h+req.socket.localPort))return end(403,{});
  if(['HEAD','GET'].includes(req.method)&&['/','/index.html'].includes(req.url)){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':html.length});return res.end(html)}
  if(['HEAD','GET'].includes(req.method)&&assets.has(req.url)){
   const {data,type}=assets.get(req.url);
   res.writeHead(200,{'Content-Type':type,'Content-Length':data.length});return res.end(data)
  }
  const current=typeof conf==='function'?conf():conf;
  if(req.method==='GET'&&req.url==='/api/status')return end(200,{enabled:current.enabled,provider:current.provider});
  if(req.method!=='POST'||req.url!=='/api/ask')return end(404,{});
  if(req.headers.origin!==(prod?'https://':'http://')+host||req.headers['content-type']?.split(';')[0]!=='application/json')return end(403,{});
  // Only the edge proxy connects to the private service. It overwrites X-Real-IP.
  const ip=prod?req.headers['x-real-ip']:req.socket.remoteAddress;
  if(!ip||!isIP(ip))return end(403,{});
  if(!current.enabled)return end(503,{});
  let body;
  try{
   let raw='';req.setEncoding('utf8');
   for await(const part of req){raw+=part;if(raw.length>20000)return end(413,{})}
   body=JSON.parse(raw);
   if(typeof body.question!=='string'||body.question.length>650||!body.question.trim())throw Error();
  }catch{return end(400,{})}
  if(active>=8)return end(503,{error:'busy'});
  active++;
  try{
   const debit=()=>{
    const retry=budget.take(ip);
    if(retry)throw Object.assign(Error('quota'),{retry});
   };
   end(200,await converse(current,body,debit));
  }catch(e){
   if(e.retry){res.setHeader('Retry-After',e.retry);return end(429,{error:'ip_limit',retry:e.retry})}
   end(502,{error:e.providerCode||(e.name==='TimeoutError'?'timeout':'provider_unavailable')})
  }finally{active--}
 });
 app.once('close',()=>budget.close());
 return app;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const env=fileURLToPath(new URL('./.env',import.meta.url));
 function read(){try{return {...(existsSync(env)?parseEnv(readFileSync(env,'utf8')):{}),...process.env}}catch{return process.env}}
 const prod=process.env.TYKLAB_PUBLIC==='1';
 const settings=read(),port=Number(settings.PORT||4318);
 if(prod)settings.AI_PLATFORM_API_TOKEN=readFileSync('/run/secrets/deepseek','utf8').trim();
 const conf=config(settings);
 if(prod&&!conf.enabled)throw Error('Missing DeepSeek configuration');
 const app=server(prod?conf:()=>config(read()),{public:prod,file:prod?'/data/quota.sqlite':':memory:',minute:Number(settings.AI_PER_MINUTE||10),day:Number(settings.AI_PER_DAY||100)});
 app.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Порт занят. Выбери другой PORT в .env.':'Не удалось запустить музей.');process.exitCode=1});
 app.listen(port,prod?'0.0.0.0':'127.0.0.1',()=>console.log('ТыкЛаб   '+(prod?'https://tyklab.ru':'http://127.0.0.1:'+app.address().port)+'\nВектор   '+(conf.enabled?conf.provider:'Локальный режим')));
}
