import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {sqlStore} from '../server/sql-store.mjs';
import {academyApi} from '../server/api.mjs';

function workspace(t){
  const sql=new DatabaseSync(':memory:');
  t.after(()=>sql.close());
  sql.exec(readFileSync(new URL('../drizzle/0000_academy_records.sql',import.meta.url),'utf8'));
  const store=sqlStore({prepare(query){
    const stmt=sql.prepare(query);
    return {bind:(...args)=>({
      all:()=>({results:stmt.all(...args)}),first:()=>stmt.get(...args),
      run:()=>({meta:stmt.run(...args)})
    })};
  }},'test-guest');
  const url='http://localhost/api/academy';
  return {
    read:async()=> (await academyApi(new Request(url),store)).json(),
    async put(kind,record,revision=0,expected=200){
      const res=await academyApi(new Request(url,{
        method:'PUT',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({kind,record,revision})
      }),store);
      assert.equal(res.status,expected,await res.text());
    }
  };
}
const lesson={title:'Arabic',teacher:'Teacher A',day:'Monday',time:'09:00',room:'Hall'};

test('renames follow both legacy and ID assignments, including reassignments',async t=>{
  const {read,put}=workspace(t);
  await put('classes',{...lesson,id:'first'});
  await put('classes',{...lesson,id:'second',teacher:'teacher  a'});
  await put('scholars',{id:'a',sourceClassId:'first',originalName:'Teacher A',name:'Teacher B'});
  await put('classes',{...lesson,id:'third',teacher:'Teacher B',scholarId:'a'});
  await put('scholars',{id:'a',name:'Teacher C'},1);
  const {classes}=await read();
  assert.equal(classes.length,3);
  assert.ok(classes.every(c=>c.teacher==='Teacher C' && c.scholarId==='a'));
  await put('scholars',{id:'b',name:'Teacher D'});
  await put('classes',{...lesson,id:'first',teacher:'Teacher D',scholarId:'b'},1);
  await put('scholars',{id:'a',name:'Teacher E'},2);
  const updated=await read();
  assert.equal(updated.classes.find(c=>c.id==='first').teacher,'Teacher D');
  assert.equal(updated.classes.filter(c=>c.teacher==='Teacher E').length,2);
  await put('scholars',{id:'b',name:'teacher e'},1,409);
});

test('loans require a borrower and returns clear the name on the server',async t=>{
  const {read,put}=workspace(t);
  const book={id:'book',title:'Atlas',author:'Author',subject:'Geography',status:'On loan'};
  await put('books',{...book,borrower:'  '},0,400);
  await put('books',{...book,borrower:'  Aman  '});
  const [saved]=(await read()).books;
  assert.equal(saved.borrower,'Aman');
  await put('books',{...saved,status:'Available'},1);
  const [returned]=(await read()).books;
  assert.equal(returned.status,'Available');
  assert.equal(returned.borrower,'');
});

test('borrower selections use directory records, follow renames and clear on return', async t=>{
  const {read,put}=workspace(t);
  await put('classes',{...lesson,id:'first'});
  await put('students',{id:'a',name:'Sana',classId:'first'});
  await put('scholars',{id:'a',name:'Sana'});
  const book={id:'book',title:'Atlas',author:'Author',subject:'Geography',status:'On loan'};
  await put('books',{...book,borrowerRef:'students/missing'},0,400);
  await put('books',{...book,borrowerRef:'students/a',borrower:'Wrong name'});
  await put('books',{...book,id:'book2',borrowerRef:'scholars/a'});
  await put('books',{...book,id:'book3',borrowerRef:'teachers/teacher a'});
  await put('scholars',{id:'a',name:'Sana Khan'},1);
  const {books}=await read();
  assert.equal(books.find(r=>r.id==='book').borrower,'Sana');
  assert.equal(books.find(r=>r.id==='book2').borrower,'Sana Khan');
  assert.equal(books.find(r=>r.id==='book3').borrower,'Teacher A');
  await put('books',{...book,borrowerRef:'students/a',status:'Available'},1);
  const returned=(await read()).books.find(r=>r.id==='book');
  assert.equal(returned.borrower,'');
  assert.equal(returned.borrowerRef,undefined);
});
