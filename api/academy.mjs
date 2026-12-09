import {createHash,timingSafeEqual} from 'node:crypto';
import {academyApi} from '../server/api.mjs';
import {atlasStore} from '../server/mongo-store.mjs';

const digest=value=>createHash('sha256').update(value).digest();

export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store');
  const password=process.env.ACADEMY_ADMIN_PASSWORD;
  if(!password) return res.status(503).json({error:'Administrator access has not been configured.'});
  const expected='Basic '+Buffer.from('admin:'+password).toString('base64');
  if(!timingSafeEqual(digest(String(req.headers.authorization||'')),digest(expected))){
    res.setHeader('WWW-Authenticate','Basic realm="Darasgah staff", charset="UTF-8"');
    return res.status(401).json({error:'Staff sign-in required.'});
  }
  try {
    const options={method:req.method,headers:req.headers};
    if(!['GET','HEAD'].includes(req.method)) options.body=typeof req.body==='string'?req.body:JSON.stringify(req.body);
    const request=new Request('https://'+req.headers.host+'/api/academy',options);
    const response=await academyApi(request,await atlasStore());
    return res.status(response.status).json(await response.json());
  } catch {
    return res.status(503).json({error:'Could not connect to the academy database.'});
  }
}
