import {workspaceApi} from '../server/access.mjs';
import {atlasStore} from '../server/mongo-store.mjs';

export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store');
  try {
    const options={method:req.method,headers:req.headers};
    if(!['GET','HEAD'].includes(req.method)) options.body=typeof req.body==='string'?req.body:JSON.stringify(req.body);
    const request=new Request('https://'+req.headers.host+'/api/academy',options);
    const response=await workspaceApi(request,process.env.ACADEMY_ADMIN_PASSWORD,atlasStore);
    return res.status(response.status).json(await response.json());
  } catch {
    return res.status(503).json({error:'Could not connect to the academy database.'});
  }
}
