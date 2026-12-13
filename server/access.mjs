import {seedGuestDemo} from './guest-demo.mjs';
import {academyApi} from "./api.mjs";

// A guest capability identifies one private workspace. Only its hash is stored.
async function hashAccess(value) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,'0')).join('');
}

export async function workspaceApi(request,password,getStore) {
  const authorization=request.headers.get('authorization') || '';
  const guest=/^Guest ([0-9a-f]{64})$/.exec(authorization);
  let scope='';
  if(guest) scope=await hashAccess(guest[1]);
  else {
    const fail=(error,status)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
    if(!authorization.startsWith('Basic ')) return fail('Choose guest access or sign in.',401);
    if(!password) return fail('Staff sign-in has not been configured.',503);
    const expected='Basic '+btoa(String.fromCharCode(...new TextEncoder().encode('admin:'+password)));
    const [a,b]=await Promise.all([hashAccess(expected),hashAccess(authorization)]);
    let difference=0;
    for(let i=0;i<a.length;i++) difference |= a.charCodeAt(i)^b.charCodeAt(i);
    if(difference) return fail('Incorrect username or password.',401);
  }
  const store=await getStore(scope);
  if(guest && request.method==='GET' && new URL(request.url).pathname==='/api/academy') await seedGuestDemo(store);
  return academyApi(request,store);
}
