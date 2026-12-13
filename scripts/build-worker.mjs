import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';

// Keep the existing React build and serve its versioned assets from the same Worker as the API.
const assets={};
for(const path of readdirSync('build',{recursive:true})){
  const mime=path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':path.endsWith('.html')?'text/html':path.endsWith('.txt')?'text/plain':null;
  const binaryType={webp:'image/webp',jpg:'image/jpeg',woff2:'font/woff2'}[path.split('.').pop()];
  if(binaryType) assets['/'+path]=[binaryType,readFileSync('build/'+path).toString('base64')];
  if(mime) assets['/'+path]=[mime,readFileSync('build/'+path,'utf8')];
}
const schema=readFileSync('src/recordSchema.mjs','utf8');
const api=readFileSync('server/api.mjs','utf8').replace("import { sections, scholarKey } from '../src/recordSchema.mjs';",schema);
mkdirSync('dist/server',{recursive:true});
writeFileSync('dist/server/index.js',api+'\n'+readFileSync('server/guest-demo.mjs','utf8')+'\n'+readFileSync('server/access.mjs','utf8').replace(/^import .*;$/gm,'')+'\n'+readFileSync('server/sql-store.mjs','utf8')+'\nconst assets='+JSON.stringify(assets)+`;
export default {async fetch(request,env){
  const path=new URL(request.url).pathname;
  if(path.startsWith('/api/')) return workspaceApi(request,env.ACADEMY_ADMIN_PASSWORD,scope=>sqlStore(env.DB,scope));
  const file=assets[path==='/'?'/index.html':path];
  if(!Array.isArray(file)) return new Response('Not found',{status:404});
  const body=!file[0].startsWith('text/')?Uint8Array.from(atob(file[1]),c=>c.charCodeAt(0)):file[1];
  return new Response(body,{headers:{'Content-Type':file[0]+'; charset=utf-8','Cache-Control':path.startsWith('/static/')?'public, max-age=31536000, immutable':'no-cache'}});
}};
`);
