import {readFile} from 'node:fs/promises';
import {MongoClient} from 'mongodb';
import {isDeepStrictEqual} from 'node:util';
import {sections} from '../src/recordSchema.mjs';

async function importRecords() {
  const path=process.argv[2];
  if(!path||!process.env.MONGODB_URI) throw new Error('Provide an academy JSON export path and set MONGODB_URI.');
  const snapshot=JSON.parse(await readFile(path,'utf8'));
  const rows=[];
  for(const kind of Object.keys(sections)){
    if(!Array.isArray(snapshot[kind])) throw new Error('Invalid export.');
    for(const {id,revision,...data} of snapshot[kind].slice().reverse()) rows.push({kind,id,revision,data});
  }
  for(const [date,students] of Object.entries(snapshot.attendance)){
    for(const [studentId,{revision,status,classId}] of Object.entries(students)){
      rows.push({kind:'attendance',id:date+'_'+studentId,revision,data:{date,studentId,status,...(classId?{classId}:{})}});
    }
  }
  for(const [id,{revision,...data}] of Object.entries(snapshot.lessonTopics||{})){
    rows.push({kind:'lessonTopics',id,revision,data});
  }
  if(rows.some(r=>typeof r.id!=='string'||!Number.isSafeInteger(r.revision)||r.revision<1)) throw new Error('Invalid record identifier or revision.');
  const client=new MongoClient(process.env.MONGODB_URI);
  try{
    const collection=client.db(process.env.MONGODB_DB||'darasgah').collection('academy_records');
    for(const row of rows){
      const _id=row.kind+'/'+row.id;
      await collection.updateOne({_id},{$setOnInsert:{...row,createdAt:new Date()}},{upsert:true});
      const saved=await collection.findOne({_id},{projection:{_id:0,createdAt:0}});
      if(!isDeepStrictEqual(saved,row)) throw new Error('Conflicting destination record. Import stopped without overwriting it.');
    }
    console.log('Verified '+rows.length+' imported academy records.');
  }finally{await client.close();}
}
importRecords().catch(error=>{
  console.error(error.name==='Error'?error.message:'Atlas import failed. Check the export, credentials and network access.');
  process.exitCode=1;
});
