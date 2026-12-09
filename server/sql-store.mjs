export function sqlStore(db) {
  return {
    async list() {
      const {results} = await db.prepare('SELECT kind,id,data,revision FROM academy_record ORDER BY rowid DESC').all();
      return results.map(row => ({...row,data:JSON.parse(row.data)}));
    },
    async find(kind,id) {
      const row = await db.prepare('SELECT data,revision FROM academy_record WHERE kind=? AND id=?').bind(kind,id).first();
      return row && {...row,data:JSON.parse(row.data)};
    },
    async write(kind,id,data,revision) {
      const payload = JSON.stringify(data);
      const statement = revision === 0
        ? db.prepare('INSERT INTO academy_record(kind,id,data) VALUES(?,?,?) ON CONFLICT(kind,id) DO NOTHING').bind(kind,id,payload)
        : db.prepare('UPDATE academy_record SET data=?,revision=revision+1 WHERE kind=? AND id=? AND revision=?').bind(payload,kind,id,revision);
      const result = await statement.run();
      return Boolean(result.meta.changes);
    }
  };
}
