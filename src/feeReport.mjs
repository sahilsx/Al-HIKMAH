import {feeBalance} from './recordSchema.mjs';

const monthFormat=new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric'});
export const monthLabel=key=>monthFormat.format(new Date(key+'-01T12:00:00'));
export const pendingCount=n=>n+' '+(n===1?'month':'months')+' pending';

export function ledgerRows(db,today){
  const students=new Map(db.students.map(student=>[student.id,student]));
  const classes=new Map(db.classes.map(course=>[course.id,course.title]));
  return db.fees.map(fee=>{
    const student=students.get(fee.studentId);
    const course=classes.get(student?.classId);
    const name=student?.name||'Unknown student';
    const {total,paid,due}=feeBalance(fee);
    const month=fee.billingMonth||fee.date.slice(0,7);
    return {fee,student,name,course,month,total,paid,due,overdue:due>0 && fee.date<today};
  }).sort((a,b)=>Number(Boolean(b.due))-Number(Boolean(a.due)) ||
    a.fee.date.localeCompare(b.fee.date)||a.name.localeCompare(b.name));
}

export const feeFilters={
  All:()=>true,
  Due:r=>r.due>0,
  Overdue:r=>r.overdue,
  Partial:r=>r.paid>0 && r.due>0,
  Paid:r=>!r.due
};

export function filterFees(rows,{query='',group='',start='',end=''}){
  const term=query.trim().toLowerCase();
  return rows.filter(({student,course,name,fee})=>
    (!group||student?.classId===group) && (!start||fee.date>=start) && (!end||fee.date<=end) &&
    (!term||[name,course,fee.title,student?.guardian,fee.amount,fee.date,fee.status].some(s=>String(s??'').toLowerCase().includes(term))||
      fee.payments?.some(p=>p.reference?.toLowerCase().includes(term))));
}

export function feeTotals(rows){
  const totals={total:0,paid:0,due:0,overdue:0};
  for(const row of rows){
    totals.total+=row.total;
    totals.paid+=row.paid;
    totals.due+=row.due;
    if(row.overdue)totals.overdue+=row.due;
  }
  return totals;
}

// Group charges by the month billed, regardless of when installments arrive.
export function monthSummary(rows){
  const groups=new Map();
  for(const row of rows){
    if(!groups.has(row.month))groups.set(row.month,[]);
    groups.get(row.month).push(row);
  }
  const months=new Map();
  const pending=[];
  for(const month of [...groups.keys()].sort()){
    const charges=groups.get(month);
    const totals=feeTotals(charges);
    months.set(month,{month,charges,...totals});
    if(totals.due>0)pending.push(month);
  }
  return {...feeTotals(rows),months,pending,rows};
}

export function monthlyAccounts(db,rows,scope=''){
  const courses=new Map(db.classes.map(c=>[c.id,c.title]));
  const byStudent=new Map();
  for(const row of rows){
    if(!row.month.startsWith(scope))continue;
    const id=row.fee.studentId;
    if(!byStudent.has(id))byStudent.set(id,[]);
    byStudent.get(id).push(row);
  }
  return db.students.map(student=>({
    student,course:courses.get(student.classId),...monthSummary(byStudent.get(student.id)||[])
  })).sort((a,b)=>b.pending.length-a.pending.length||b.due-a.due||a.student.name.localeCompare(b.student.name));
}

function csv(lines){
  const quote=value=>{
    const text=String(value??'').replace(/"/g,'""');
    return '"'+(/^[\s]*[=+@-]/.test(text)?"'":'')+text+'"';
  };
  return lines.map(row=>row.map(quote).join(',')).join('\r\n');
}

export function monthlyCsv(accounts){
  const lines=[['Student','Class','Student balance (INR)','Pending months','Months outstanding','Billing month','Assessed (INR)','Paid (INR)','Balance (INR)','Overdue (INR)']];
  for(const {student,course,months,pending,due:balance} of accounts){
    const base=[student.name,course,(balance/100).toFixed(2),pending.length,pending.join(', ')];
    if(!months.size)lines.push([...base,'No fee','','','','']);
    for(const {month,total,paid,due,overdue} of months.values()){
      lines.push([...base,month,...[total,paid,due,overdue].map(n=>(n/100).toFixed(2))]);
    }
  }
  return csv(lines);
}

export function ledgerCsv(rows){
  const lines=[['Student','Class','Fee','Billing month','Due date','Assessed (INR)','Paid (INR)','Balance (INR)','Status','Overdue']];
  for(const {name,course,month,fee,total,paid,due,overdue} of rows){
    lines.push([name,course,fee.title,month,fee.date,...[total,paid,due].map(n=>(n/100).toFixed(2)),
      !due?'Paid':paid?'Partial':'Due',overdue?'Yes':'No']);
  }
  return csv(lines);
}
