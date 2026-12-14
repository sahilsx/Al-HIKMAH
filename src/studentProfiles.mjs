import {attendanceReport,monthRange} from './attendance.mjs';
import {feeBalance} from './recordSchema.mjs';

export function studentProfiles(db,today){
  const classes=new Map(db.classes.map(c=>[c.id,c]));
  const profiles=new Map(db.students.map(student=>[student.id,{
    student,course:classes.get(student.classId),fees:[],due:0,paid:0,pendingMonths:new Set(),books:[],attendance:null
  }]));
  const month=monthRange(today);
  for(const report of attendanceReport(db,{start:month.start,end:today})){
    profiles.get(report.student.id).attendance=report;
  }
  for(const fee of db.fees){
    const profile=profiles.get(fee.studentId);
    if(!profile)continue;
    profile.fees.push(fee);
    const {paid,due}=feeBalance(fee);
    profile.paid+=paid;
    profile.due+=due;
    if(due && fee.date)profile.pendingMonths.add(fee.billingMonth||fee.date.slice(0,7));
  }
  // Older loans only have a name. Never guess between namesakes or override a saved reference.
  const byName=new Map();
  for(const profile of profiles.values()){
    const name=profile.student.name;
    byName.set(name,byName.has(name)?null:profile);
  }
  for(const scholar of db.scholars||[])byName.delete(scholar.name);
  for(const course of db.classes)byName.delete(course.teacher);
  for(const book of db.books){
    if(book.status!=='On loan')continue;
    const profile=book.borrowerRef
      ?book.borrowerRef.startsWith('students/') && profiles.get(book.borrowerRef.slice('students/'.length))
      :byName.get(book.borrower);
    if(profile)profile.books.push(book);
  }
  return [...profiles.values()].sort((a,b)=>a.student.name.localeCompare(b.student.name));
}

export function matchStudents(profiles,classId,query){
  const search=query.toLowerCase().trim();
  const digits=search.replace(/\D/g,'');
  return profiles.filter(({student,course})=>{
    if(classId && student.classId!==classId)return false;
    return !search || [student.name,student.guardian,course?.title,course?.teacher,student.guardianPhone]
      .some(value=>value?.toLowerCase().includes(search)) ||
      (digits && !/[^+\d ().-]/.test(search) && student.guardianPhone?.replace(/\D/g,'').includes(digits));
  });
}
