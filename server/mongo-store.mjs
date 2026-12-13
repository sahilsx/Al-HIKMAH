import {MongoClient} from 'mongodb';

let connection;
export async function atlasStore(scope='') {
  if (!connection) {
    if (!process.env.MONGODB_URI) throw new Error('MongoDB connection is not configured.');
    const client = new MongoClient(process.env.MONGODB_URI,{maxPoolSize:5,serverSelectionTimeoutMS:8000});
    connection = client.connect().then(() => client.db(process.env.MONGODB_DB || 'darasgah')).catch(async error => {
      connection = undefined;
      await client.close();
      throw error;
    });
  }
  const db=await connection;
  return mongoStore(db.collection(scope?'guest_records':'academy_records'),scope);
}

export function mongoStore(collection,scope='') {
  const key=(kind,id)=>(scope?scope+'/':'')+kind+'/'+id;
  return {
    list(kinds) {
      const filter=scope?{scope,_id:{$gte:scope+'/',$lt:scope+'0'}}:{};
      if(kinds) filter.kind={$in:kinds};
      return collection.find(filter, {projection:{_id:0}}).sort({createdAt:-1,_id:-1}).toArray();
    },
    async insertMissing(records) {
      if(!records.length)return;
      const createdAt=new Date();
      await collection.bulkWrite(records.map(([kind,id,data])=>({
        updateOne:{
          filter:{_id:key(kind,id)},
          update:{$setOnInsert:{...(scope?{scope}:{}),kind,id,data,revision:1,createdAt}},
          upsert:true
        }
      })),{ordered:false});
    },
    find(kind,id) {
      return collection.findOne({_id:key(kind,id)},{projection:{_id:0}});
    },
    async write(kind,id,data,revision) {
      const _id = key(kind,id);
      if (revision===0) {
        try {
          await collection.insertOne({_id,...(scope?{scope}:{}),kind,id,data,revision:1,createdAt:new Date()});
          return true;
        } catch(error) {
          if(error.code===11000) return false;
          throw error;
        }
      }
      const result=await collection.updateOne({_id,revision},{$set:{data},$inc:{revision:1}});
      return result.modifiedCount===1;
    }
  };
}
