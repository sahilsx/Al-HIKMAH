import { sections, scholarKey } from '../src/recordSchema.mjs';

const kinds = Object.keys(sections);
const idPattern = /^[\w-]{1,100}$/;
const respond = (body, status = 200) => Response.json(body, {status, headers: {'Cache-Control':'no-store'}});

class InputError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

function validDate(value) {
  if (!/^\d{4}-\d\d-\d\d$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(+date) && date.toISOString().startsWith(value);
}

async function requireRecord(db, kind, id) {
  const row = await db.find(kind,id);
  if (!row) throw new InputError('The linked ' + sections[kind].one + ' must be saved first.');
}

async function borrowerName(db,ref) {
  const match=/^(students|scholars)\/([\w-]{1,100})$/.exec(ref);
  if(match) return (await db.find(match[1],match[2]))?.data.name;
  // Some teachers predate scholar profiles and exist only on saved classes.
  if(ref.startsWith('teachers/')) {
    const lessons=await db.list(['classes']);
    return lessons.find(c=>c.data.teacher && 'teachers/'+scholarKey(c.data.teacher)===ref)?.data.teacher;
  }
}

async function cleanRecord(db, kind, input) {
  const record = {};
  for (const [key, label, type] of sections[kind].fields) {
    const value = String(input[key] ?? '').trim();
    if ((!value && type !== 'optional') || value.length > 10000) throw new InputError('Check ' + label + '.');
    if (Array.isArray(type) && !type.includes(value)) throw new InputError('Invalid ' + label + '.');
    if (type === 'time' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new InputError('Invalid time.');
    if (type === 'date' && !validDate(value)) throw new InputError('Invalid date.');
    if (type === 'amount' && (!/^\d+(\.\d{1,2})?$/.test(value) || Number(value)<=0 || !Number.isSafeInteger(Math.round(Number(value)*100)))) throw new InputError('Enter a positive fee with up to two decimal places.');
    if (type === 'student' || type === 'class') await requireRecord(db, type==='student'?'students':'classes',value);
    record[key]=value;
  }
  if (kind==='books') {
    if (record.status==='Available') record.borrower='';
    else if (input.borrowerRef) {
      if(typeof input.borrowerRef!=='string') throw new InputError('Invalid borrower.');
      record.borrowerRef=input.borrowerRef;
      record.borrower=await borrowerName(db,input.borrowerRef);
      if(!record.borrower) throw new InputError('Select a saved student or scholar.');
    } else if (!record.borrower) throw new InputError('Select a borrower.');
  }
  if (kind==='classes' && input.scholarId) {
    if (typeof input.scholarId!=='string'||!idPattern.test(input.scholarId)) throw new InputError('Invalid scholar.');
    await requireRecord(db,'scholars',input.scholarId);
    record.scholarId=input.scholarId;
    // The profile is the single source of truth for linked class names.
    delete record.teacher;
  }
  return record;
}

async function snapshot(db) {
  const result=Object.fromEntries(kinds.map(kind=>[kind,[]]));
  result.attendance={};
  const results=await db.list();
  for (const row of results) {
    const data=row.data;
    if (row.kind==='attendance') {
      (result.attendance[data.date] ??= {})[data.studentId]={status:data.status,revision:row.revision};
    } else result[row.kind].push({...data,id:row.id,revision:row.revision});
  }
  // Older classes have only a teacher string. Resolve it against the original
  // name even after multiple renames, without rewriting every class on each edit.
  const profiles=new Map(result.scholars.map(s=>[s.id,s.name]));
  const byName=new Map(result.scholars.map(s=>[scholarKey(s.name),s.id]));
  for(const s of result.scholars) {
    if(s.legacyTeacher) byName.set(scholarKey(s.legacyTeacher),s.id);
    delete s.legacyTeacher;
  }
  for(const lesson of result.classes) {
    const id=lesson.scholarId || byName.get(scholarKey(lesson.teacher));
    if(profiles.has(id)) {
      lesson.scholarId=id;
      lesson.teacher=profiles.get(id);
    }
  }
  const borrowers=new Map(result.students.map(s=>['students/'+s.id,s.name]));
  for(const [id,name] of profiles) borrowers.set('scholars/'+id,name);
  for(const book of result.books) {
    if(!book.borrowerRef) continue;
    if(book.borrowerRef.startsWith('teachers/')) {
      const id=byName.get(book.borrowerRef.slice('teachers/'.length));
      if(id) book.borrowerRef='scholars/'+id;
    }
    book.borrower=borrowers.get(book.borrowerRef) || book.borrower;
  }
  return result;
}

async function linkScholar(db,input,data) {
  const rows=await db.list(['scholars','classes']);
  const scholars=rows.filter(r=>r.kind==='scholars');
  const legacy=rows.filter(r=>r.kind==='classes' && !r.data.scholarId);
  const current=scholars.find(r=>r.id===input.id)?.data;
  const source=legacy.find(r=>r.id===input.sourceClassId)?.data;
  const claimed=new Set(scholars.flatMap(({data:s})=>[s.name,s.legacyTeacher].filter(Boolean).map(scholarKey)));
  if (!current && input.sourceClassId && (!source || source.teacher!==input.originalName || claimed.has(scholarKey(source.teacher)))) {
    throw new InputError('This assignment changed. Reopen the scholar directory.',409);
  }
  const original=current?.name || source?.teacher;
  const target=scholarKey(data.name);
  const matchesLegacy=key=>legacy.some(r=>scholarKey(r.data.teacher)===key);
  if(scholars.some(r=>r.id!==input.id && scholarKey(r.data.name)===target)
    || (original && scholarKey(original)!==target && !claimed.has(target) && matchesLegacy(target))) {
    throw new InputError('This scholar is already in the directory.',409);
  }
  if(current?.legacyTeacher) data.legacyTeacher=current.legacyTeacher;
  else if(original && matchesLegacy(scholarKey(original)) &&
      !scholars.some(r=>r.data.legacyTeacher && scholarKey(r.data.legacyTeacher)===scholarKey(original))) {
    data.legacyTeacher=original;
  }
}

export async function academyApi(request, db) {
  try {
    if (new URL(request.url).pathname !== '/api/academy') return respond({error:'Unknown endpoint.'},404);
    if (request.method==='GET') return respond(await snapshot(db));
    if (request.method!=='PUT') return respond({error:'Unsupported method.'},405);
    const origin=request.headers.get('origin');
    if (origin && origin!==new URL(request.url).origin) return respond({error:'Invalid request origin.'},403);
    if (!request.headers.get('content-type')?.startsWith('application/json')) return respond({error:'Expected JSON.'},415);
    let body;
    try { body=await request.json(); } catch { throw new InputError('Invalid JSON.'); }
    const {kind,record,revision=0}=body??{};
    if (!record || typeof record!=='object' || !Number.isSafeInteger(revision) || revision<0) throw new InputError('Invalid record.');
    let data, id;
    if (kind==='attendance') {
      const {date,studentId,status}=record;
      if (typeof date!=='string'||typeof studentId!=='string'||!validDate(date)||!idPattern.test(studentId)||!['','Present','Absent','Excused'].includes(status)) throw new InputError('Invalid attendance entry.');
      await requireRecord(db,'students',studentId);
      data={date,studentId,status};
      id=date+'_'+studentId;
    } else {
      if (!kinds.includes(kind)||typeof record.id!=='string'||!idPattern.test(record.id)) throw new InputError('Invalid record type or identifier.');
      data=await cleanRecord(db,kind,record);
      if(kind==='scholars') await linkScholar(db,record,data);
      id=record.id;
    }
    if (!await db.write(kind,id,data,revision)) {
      const stored=await db.find(kind,id);
      if (JSON.stringify(stored?.data)!==JSON.stringify(data)) throw new InputError('This record changed in another session. Reopen it to use the latest version.',409);
      return respond({revision:stored.revision});
    }
    return respond({revision:revision+1});
  } catch(error) {
    if(error instanceof InputError) return respond({error:error.message},error.status);
    return respond({error:'The academy database is unavailable. Please retry.'},503);
  }
}
