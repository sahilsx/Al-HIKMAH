export function sqlStore(db,scope='') {
  const prefix=scope?scope+'/':'';
  return {
    async list(kinds) {
      const condition=kinds?'kind IN ('+kinds.map(()=>'?').join(',')+')':'instr(kind,?)=1 AND instr(substr(kind,?),char(47))=0';
      const args=kinds?kinds.map(kind=>prefix+kind):[prefix,prefix.length+1];
      const {results} = await db.prepare('SELECT kind,id,data,revision FROM academy_record WHERE '+condition+' ORDER BY rowid DESC').bind(...args).all();
      return results.map(row => ({...row,kind:row.kind.slice(prefix.length),data:JSON.parse(row.data)}));
    },
    async find(kind,id) {
      const row = await db.prepare('SELECT data,revision FROM academy_record WHERE kind=? AND id=?').bind(prefix+kind,id).first();
      return row && {...row,data:JSON.parse(row.data)};
    },
    async write(kind,id,data,revision) {
      const payload = JSON.stringify(data);
      const statement = revision === 0
        ? db.prepare('INSERT INTO academy_record(kind,id,data) VALUES(?,?,?) ON CONFLICT(kind,id) DO NOTHING').bind(prefix+kind,id,payload)
        : db.prepare('UPDATE academy_record SET data=?,revision=revision+1 WHERE kind=? AND id=? AND revision=?').bind(payload,prefix+kind,id,revision);
      const result = await statement.run();
      return Boolean(result.meta.changes);
    }
  };
}
