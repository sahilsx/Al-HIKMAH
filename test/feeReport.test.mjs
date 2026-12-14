import test from 'node:test';
import assert from 'node:assert/strict';
import {monthlyAccounts,monthlyCsv,feeFilters,feeTotals,ledgerRows,filterFees,ledgerCsv} from '../src/feeReport.mjs';
import {studentProfiles} from '../src/studentProfiles.mjs';

const today='2026-12-14';
const db={students:[{id:'a',name:'Sara',classId:'c'},{id:'b',name:'Sara',classId:'d'}],
  classes:[{id:'c',title:'Arabic'},{id:'d',title:'Tajweed'}],attendance:{},books:[],
  fees:[
    {studentId:'a',title:'Annual fee',amount:'50.23',status:'Due',date:'2026-12-12',payments:[
      {amount:'20.21',reference:'Receipt 123'},{amount:'4',voidReason:'Incorrect'}]},
    {studentId:'a',title:'Books',amount:'15',status:'Paid',date:'2026-11-30'},
    {studentId:'b',title:'Tuition',amount:'50',status:'Due',date:today}
  ]};

test('ledger totals and profile balances agree to the paise and due today is not overdue',()=>{
  const rows=ledgerRows(db,today);
  assert.deepEqual(feeTotals(rows),{total:11523,paid:3521,due:8002,overdue:3002});
  assert.equal(rows.filter(feeFilters.Due).length,2);
  assert.equal(rows.filter(feeFilters.Partial).length,1);
  assert.equal(rows.filter(feeFilters.Overdue).length,1);
  assert.equal(rows.filter(feeFilters.Paid).length,1);
  const profile=studentProfiles(db,today).find(p=>p.student.id==='a');
  const totals=feeTotals(filterFees(rows,{group:'c'}));
  assert.deepEqual([profile.due,profile.paid],[totals.due,totals.paid]);
});

test('filters use inclusive due dates, student class and payment references, CSV escapes formula-like text',()=>{
  const rows=ledgerRows(db,today);
  const selected=filterFees(rows,{query:'RECEIPT',start:'2026-12-12',end:'2026-12-12',group:'c'});
  assert.equal(selected.length,1);
  assert.equal(filterFees(rows,{group:'d',query:'Arabic'}).length,0);
  const csv=ledgerCsv([{...selected[0],name:'=1+1,"abc"'}]);
  assert.match(csv,/'=1\+1,""abc""/);
  assert.match(csv,/"50.23","20.21","30.02","Partial","Yes"/);
});

test('monthly register counts distinct outstanding billing months, even with multiple charges and late payments',()=>{
  const fees=[
    {studentId:'a',title:'Tuition',amount:'500',billingMonth:'2025-12',date:'2026-01-05',status:'Due',payments:[{amount:'200',date:'2026-02-05'}]},
    {studentId:'a',title:'Books',amount:'30.50',billingMonth:'2025-12',date:'2026-01-30',status:'Due'},
    {studentId:'a',title:'Tuition',amount:'500',date:'2026-01-10',status:'Paid'},
    {studentId:'a',title:'Tuition',amount:'500',date:'2026-12-20',status:'Due'}
  ];
  const rows=ledgerRows({...db,fees},today);
  const accounts=monthlyAccounts(db,rows);
  const [a,b]=accounts;
  assert.deepEqual(a.pending,['2025-12','2026-12']);
  assert.equal(a.months.get('2025-12').due,33050);
  assert.equal(a.months.get('2025-12').charges.length,2);
  assert.equal(a.months.get('2026-01').due,0);
  assert.equal(a.due,83050);
  assert.equal(a.overdue,33050);
  assert.equal(b.months.size,0);
  assert.equal(b.pending.length,0);
  assert.equal(monthlyAccounts(db,rows,'2026')[0].pending.length,1);
  assert.equal(monthlyAccounts(db,rows,'2025-12')[0].paid,20000);
  assert.match(monthlyCsv(accounts),/"2","2025-12, 2026-12","2025-12","530.50","200.00","330.50"/);
});

test('student profile shows the same pending months as the ledger after a payment',()=>{
  const fees=[...db.fees,{studentId:'a',billingMonth:'2026-09',date:'2026-12-01',amount:'10',status:'Due'}];
  const data={...db,fees};
  const getMonths=()=>[...studentProfiles(data,today).find(p=>p.student.id==='a').pendingMonths].sort();
  assert.deepEqual(getMonths(),['2026-09','2026-12']);
  fees.at(-1).payments=[{amount:'10',date:'2026-12-12'}];
  assert.deepEqual(getMonths(),['2026-12']);
});

test('guest history fills only missing demo months and does not duplicate them on reload',async()=>{
  const {guestRecords}=await import('../server/guest-demo.mjs');
  const existing=[
    {kind:'tasks',id:'demo-task-shelf-review',data:{}},
    {kind:'notices',id:'demo-notice-reading',data:{date:'2026-01-15'}},
    {kind:'students',id:'demo-student-sara',revision:1,data:{name:'Sara'}},
    {kind:'students',id:'demo-student-yusuf',revision:2,data:{name:'Edited demo'}},
    {kind:'students',id:'real',revision:1,data:{name:'New student'}},
    {kind:'fees',id:'original',data:{studentId:'demo-student-sara',date:'2026-01-10',billingMonth:'2025-12',amount:'42'}}
  ];
  const store={list:async()=>existing,insertMissing:async rows=>{
    for(const [kind,id,data] of rows)existing.push({kind,id,data});
  }};
  await guestRecords(store);
  await guestRecords(store);
  const fees=existing.filter(r=>r.kind==='fees');
  assert.equal(fees.length,5);
  assert.ok(fees.every(f=>f.data.studentId==='demo-student-sara'));
  assert.deepEqual(fees.map(f=>f.data.billingMonth),['2025-12','2025-11','2025-10','2025-09','2025-08']);
  assert.equal(fees[0].data.amount,'42');
});
