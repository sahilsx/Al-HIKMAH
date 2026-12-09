import {MongoClient} from 'mongodb';

let connection;
export async function atlasStore() {
  if (!connection) {
    if (!process.env.MONGODB_URI) throw new Error('MongoDB connection is not configured.');
    const client = new MongoClient(process.env.MONGODB_URI,{maxPoolSize:5,serverSelectionTimeoutMS:8000});
    connection = client.connect().then(() => mongoStore(client.db(process.env.MONGODB_DB || 'darasgah').collection('academy_records'))).catch(async error => {
      connection = undefined;
      await client.close();
      throw error;
    });
  }
  return connection;
}

export function mongoStore(collection) {
  return {
    list() {
      return collection.find({}, {projection:{_id:0}}).sort({createdAt:-1,_id:-1}).toArray();
    },
    find(kind,id) {
      return collection.findOne({_id:kind+'/'+id},{projection:{_id:0}});
    },
    async write(kind,id,data,revision) {
      const _id = kind+'/'+id;
      if (revision===0) {
        try {
          await collection.insertOne({_id,kind,id,data,revision:1,createdAt:new Date()});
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
