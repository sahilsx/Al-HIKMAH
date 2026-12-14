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

test('topics are scoped to one class and date, and stale edits are rejected',async t=>{
  const {read,put}=workspace(t);
  await put('classes',{...lesson,id:'first'});
  await put('classes',{...lesson,id:'second'});
  await put('students',{id:'student',name:'Amina',classId:'first'});
  const date='2026-12-04';
  const record={classId:'first',topic:'  Reading practice ',date};
  await put('lessonTopics',{...record,classId:'missing'},0,400);
  await put('lessonTopics',{...record,date:'2026-11-31'},0,400);
  await put('lessonTopics',record);
  await put('lessonTopics',{...record,topic:'Stale edit'},0,409);
  await put('lessonTopics',{...record,classId:'second',topic:'Vocabulary'});
  await put('attendance',{date,studentId:'student',status:'Present'});
  await put('students',{id:'student',name:'Amina',classId:'second'},1);
  await put('attendance',{date,studentId:'student',status:'Absent'},1);
  const db=await read();
  assert.equal(db.attendance[date].student.classId,'first');
  assert.equal(db.lessonTopics[date+'_first'].topic,'Reading practice');
  assert.equal(db.lessonTopics[date+'_second'].topic,'Vocabulary');
});

test('bulk roll call fills blanks without overwriting another session or a changed roster',async t=>{
  const {read,put}=workspace(t);
  await put('classes',{...lesson,id:'first'});
  const students=['a','b'].map(id=>({id,classId:'first',revision:0}));
  for(const student of students) await put('students',{...student,name:'Student '+student.id});
  const date='2026-12-07';
  await put('fillPresent',{date,students:[students[0],{...students[1],classId:'wrong'}]},0,409);
  assert.equal((await read()).attendance[date],undefined);
  await put('attendance',{date,studentId:'a',status:'Late'});
  await put('fillPresent',{date,students},0,409);
  const marks=(await read()).attendance[date];
  assert.equal(marks.a.status,'Late');
  assert.equal(marks.b.status,'Present');
  await put('fillPresent',{date,students:[{...students[0],revision:1}]},0,409);
  await put('attendance',{date,studentId:'b',status:''},1);
  await put('fillPresent',{date,students:[{...students[1],revision:2}]});
  assert.equal((await read()).attendance[date].b.status,'Present');
});

test('student contact and enrollment details are optional, validated and saved across edits',async t=>{
  const {put,read}=workspace(t);
  await put('classes',{...lesson,id:'first'});
  const student={id:'one',classId:'first',name:'Aisha',guardian:'Sana',guardianPhone:'+91 12345 67890',enrolledOn:'2026-12-01'};
  await put('students',{...student,guardianPhone:'bad'},0,400);
  await put('students',{...student,enrolledOn:'2026-02-29'},0,400);
  await put('students',student);
  assert.deepEqual((await read()).students[0],{...student,revision:1});
  await put('students',{...student,guardianPhone:'',enrolledOn:''},1);
  const saved=(await read()).students[0];
  assert.equal(saved.guardianPhone,'');
  assert.equal(saved.enrolledOn,'');
});

test('fee payments handle partial, duplicate, concurrent, excessive and voided entries',async t=>{
  const {put,read}=workspace(t);
  await put('classes',{...lesson,id:'first'});
  for(const id of ['a','b'])await put('students',{id,name:'Student '+id,classId:'first'});
  const fee={id:'fee',studentId:'a',title:'Tuition',date:'2025-01-01',amount:'100.30',status:'Due'};
  const first={id:fee.id,amount:'50.10',date:'2025-01-02',method:'Cash',paymentId:'payment1'};
  const second={...first,paymentId:'payment2',method:'UPI',amount:'50.20',reference:' A-01 '};
  const saved=async()=>(await read()).fees[0];
  await put('fees',fee);
  for(const invalid of [{amount:'0'},{amount:'-2'},{amount:'1.025'},{amount:'101'},{date:'2025-02-29'},{date:'2999-01-01'},{method:'unknown'}]){
    await put('recordPayment',{...first,...invalid},1,400);
  }
  await put('recordPayment',first,1);
  await put('recordPayment',first,1);
  assert.equal((await saved()).payments.length,1);
  assert.equal((await saved()).status,'Due');
  await put('recordPayment',second,1,409);
  await put('recordPayment',{...second,amount:'50.21'},2,400);
  await put('fees',{...fee,amount:'40'},2,400);
  await put('fees',{...fee,studentId:'b'},2,400);
  await put('fees',{...fee,title:'December tuition',payments:[],status:'Paid'},2);
  assert.equal((await saved()).status,'Due');
  await put('recordPayment',second,3);
  assert.equal((await saved()).status,'Paid');
  assert.equal((await saved()).payments[1].reference,'A-01');
  await put('recordPayment',{...first,paymentId:'third'},4,400);
  await put('voidPayment',{id:fee.id,paymentId:'payment1',reason:' '},4,400);
  await put('voidPayment',{id:fee.id,paymentId:'payment1',reason:'Duplicate entry'},4);
  assert.equal((await saved()).status,'Due');
  assert.equal((await saved()).payments[0].voidReason,'Duplicate entry');
  await put('recordPayment',first,1,409);
  await put('recordPayment',{...first,paymentId:'third'},5);
  assert.equal((await saved()).status,'Paid');
});

test('paid-on-entry records store their method while older paid records retain their status',async t=>{
  const {put,read}=workspace(t);
  await put('classes',{...lesson,id:'first'});
  await put('students',{id:'a',name:'Student',classId:'first'});
  const fee={id:'old',studentId:'a',title:'Tuition',date:'2025-01-01',amount:'35',status:'Paid'};
  await put('fees',fee);
  await put('recordPayment',{id:'old',date:'2025-01-02',amount:'1',method:'Cash',paymentId:'late'},1,400);
  await put('fees',{...fee,id:'new',paymentDate:'2025-01-03',method:'UPI',paymentId:'new'});
  const {fees}=await read();
  assert.equal(fees.find(f=>f.id==='old').payments,undefined);
  const [payment]=fees.find(f=>f.id==='new').payments;
  assert.equal(payment.amount,'35');
  assert.equal(payment.date,'2025-01-03');
  assert.equal(payment.method,'UPI');
});

test('a fee keeps its billing month across collection and a due date change',async t=>{
  const {put,read}=workspace(t);
  await put('classes',{...lesson,id:'first'});
  await put('students',{id:'student',name:'Student',classId:'first'});
  const fee={id:'tuition',studentId:'student',title:'Tuition',amount:'100',status:'Due',date:'2025-02-05'};
  await put('fees',{...fee,billingMonth:'2025-13'},0,400);
  await put('fees',{...fee,billingMonth:'2025-01'});
  await put('recordPayment',{id:'tuition',paymentId:'abc',amount:'10',date:'2025-03-05',method:'Cash'},1);
  await put('fees',{...fee,date:'2025-02-20'},2);
  const [saved]=(await read()).fees;
  assert.equal(saved.billingMonth,'2025-01');
  assert.equal(saved.payments[0].date,'2025-03-05');
});
