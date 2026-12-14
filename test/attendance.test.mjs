import test from 'node:test';
import assert from 'node:assert/strict';
import {attendanceReport,monthRange,registerRows,registerDates,rate} from '../src/attendance.mjs';

test('the register includes unmarked students and counts late as attended, excluding excused days',()=>{
  const db={classes:[{id:'one',title:'Arabic'}],students:[
    {id:'a',name:'Ayesha',classId:'one'},{id:'b',name:'Bilal',classId:'one'}
  ],attendance:{
    '2026-12-01':{a:{status:'Late'}},
    '2026-12-02':{a:{status:'Absent'}},
    '2026-12-03':{a:{status:'Excused'}}
  }};
  const filters={...monthRange('2026-12-01'),group:'one',query:''};
  const [a,b]=registerRows(db,filters);
  assert.equal(a.byDate.get('2026-12-01').status,'Late');
  assert.equal(rate(a),'50%');
  assert.equal(rate(b),'—');
  assert.equal(registerRows(db,{...filters,query:'bil'})[0].student.id,'b');
});

test('date columns page across year boundaries without losing a day',()=>{
  const {dates,pages}=registerDates('2026-12-01','2027-01-02');
  assert.equal(pages,2);
  assert.equal(dates.length,31);
  assert.equal(dates.at(-1),'2026-12-31');
  assert.deepEqual(registerDates('2026-12-01','2027-01-02',1).dates,['2027-01-01','2027-01-02']);
});

test('calendar ranges include the last day of leap months and cross year boundaries',()=>{
  assert.deepEqual(monthRange('2024-03-31',-1),{start:'2024-02-01',end:'2024-02-29'});
  assert.deepEqual(monthRange('2026-01-10',-1),{start:'2025-12-01',end:'2025-12-31'});
  assert.deepEqual(monthRange('2026-12-14'),{start:'2026-12-01',end:'2026-12-31'});
});

test('inclusive history handles legacy marks, class changes, unmarked days and topic search',()=>{
  const db={
    classes:[{id:'a',title:'First'},{id:'b',title:'Second'}],
    students:[{id:'1',name:'Aisha',classId:'b'},{id:'2',name:'Sana',classId:'a'}],
    attendance:{
      '2026-11-30':{'1':{classId:'a',status:'Present'}},
      '2026-12-01':{'1':{status:'Absent'},'2':{status:'Excused'}},
      '2026-12-02':{'1':{status:''}},
      '2026-12-03':{'2':{status:'Present'}}
    },
    lessonTopics:{'2026-11-30_a':{topic:'Basic grammar'}}
  };
  const range={start:'2026-11-30',end:'2026-12-02'};
  const rows=attendanceReport(db,range);
  assert.deepEqual(rows.map(r=>[r.student.name,r.Present,r.Absent,r.Excused,r.entries.length]),[['Aisha',1,1,0,2],['Sana',0,0,1,1]]);
  assert.deepEqual(rows[0].entries.map(e=>e.title),['Second','First']);
  assert.equal(attendanceReport(db,{...range,group:'a',query:'GRAMMAR'})[0].entries[0].topic,'Basic grammar');
  assert.equal(attendanceReport(db,{...range,start:range.end}).length,0);
  assert.equal(attendanceReport(db,{...range,query:'sana'}).length,1);
});
