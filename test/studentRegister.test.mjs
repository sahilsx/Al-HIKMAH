import test from 'node:test';
import assert from 'node:assert/strict';
import {studentProfiles,matchStudents} from '../src/studentProfiles.mjs';

const db={
  classes:[{id:'c',title:'Arabic',teacher:'Teacher'}],scholars:[{name:'Sana'}],
  students:[
    {id:'1',name:'Mariam',guardian:'Ayesha',guardianPhone:'+91 12345 67890',classId:'c'},
    {id:'2',name:'Mariam',classId:'d'},{id:'3',name:'Sana',classId:'d'},{id:'4',name:'Ali',classId:'c'}
  ],
  fees:[{studentId:'1',amount:'25.55',status:'Paid'},{studentId:'1',amount:'4.01',status:'Due'},
    {studentId:'1',amount:'2.02',status:'Due'},{studentId:'2',amount:'1',status:'Due'}],
  attendance:{'2026-12-02':{'1':{status:'Absent'}},'2026-11-30':{'1':{status:'Present'}}},
  books:[
    {status:'On loan',borrower:'Old name',borrowerRef:'students/1'},
    {status:'On loan',borrower:'Mariam'},{status:'On loan',borrower:'Sana'},
    {status:'On loan',borrower:'Ali'},{status:'On loan',borrower:'Ali',borrowerRef:'scholars/1'},
    {status:'Available',borrowerRef:'students/1'}
  ]
};

test('student summaries keep fees, monthly marks and active loans scoped to the student',()=>{
  const profiles=studentProfiles(db,'2026-12-14');
  const first=profiles.find(p=>p.student.id==='1');
  assert.equal(first.paid,2555);
  assert.equal(first.due,603);
  assert.equal(first.attendance.Absent,1);
  assert.equal(first.attendance.Present,0);
  assert.deepEqual(first.books,[db.books[0]]);
  assert.deepEqual(profiles.find(p=>p.student.id==='4').books,[db.books[3]]);
  assert.equal(profiles.flatMap(p=>p.books).length,2);
});

test('class and directory search work together with formatted phones and missing details',()=>{
  const profiles=studentProfiles(db,'2026-12-14');
  for(const query of ['AYESHA','mariam','1234567890']){
    assert.deepEqual(matchStudents(profiles,'c',query).map(p=>p.student.id),['1']);
  }
  assert.equal(matchStudents(profiles,'','Arabic').length,2);
  assert.equal(matchStudents(profiles,'d','teacher').length,0);
});
