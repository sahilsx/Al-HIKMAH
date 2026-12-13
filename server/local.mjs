import http from 'node:http';
import {createGzip} from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,readFileSync,existsSync,createReadStream} from 'node:fs';
import {resolve,sep,extname} from 'node:path';
import {atlasStore} from './mongo-store.mjs';
import {sqlStore} from './sql-store.mjs';
import {workspaceApi} from './access.mjs';

function localStore(){
const folder=process.env.ACADEMY_DATA_DIR || '.academy-data';
mkdirSync(folder,{recursive:true});
const sql=new DatabaseSync(resolve(folder,'academy.sqlite'));
if(!sql.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='academy_record'").get()){
  sql.exec(readFileSync(new URL('../drizzle/0000_academy_records.sql',import.meta.url),'utf8'));
}
const db={prepare(query){
  const stmt=sql.prepare(query);
  const bind=(...args)=>({first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)}),all:()=>({results:stmt.all(...args)})});
  return {...bind(),bind};
}};
return scope=>sqlStore(db,scope);
}
const getStore=process.env.MONGODB_URI ? atlasStore : localStore();
const root=resolve('build'),port=Number(process.env.PORT||4173);
const origin='http://127.0.0.1:'+port;
http.createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,origin);
    if(req.headers.host!==new URL(origin).host && req.headers.host!=='localhost:'+port){res.writeHead(403).end();return;}
    if(url.pathname.startsWith('/api/')){
      const opts={method:req.method,headers:req.headers};
      if(!['HEAD','GET'].includes(req.method)){opts.body=req;opts.duplex='half';}
      const request=new Request('http://'+req.headers.host+url.pathname,opts);
      const response=await workspaceApi(request,process.env.ACADEMY_ADMIN_PASSWORD,getStore);
      res.writeHead(response.status,Object.fromEntries(response.headers)).end(await response.text());return;
    }
    const file=resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
    if(!file.startsWith(root+sep)||!existsSync(file)){res.writeHead(404).end();return;}
    const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json'};
    const type=mime[extname(file)]||'application/octet-stream';
    const gzip=/^(text\/|application\/json)/.test(type) && /\bgzip\b/.test(req.headers['accept-encoding']||'');
    res.writeHead(200,{'Content-Type':type,'Vary':'Accept-Encoding',...(gzip?{'Content-Encoding':'gzip'}:{}),'Cache-Control':url.pathname.startsWith('/static/')?'public,max-age=31536000,immutable':'no-cache'});
    const stream=createReadStream(file);
    (gzip?stream.pipe(createGzip()):stream).pipe(res);
  } catch {res.writeHead(500).end('Request failed');}
}).listen(port,'127.0.0.1',()=>console.log('Academy running at '+origin));
