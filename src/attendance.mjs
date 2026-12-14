// Dates in the register are local calendar dates, compared as YYYY-MM-DD.
export function monthRange(today,offset=0){
  const [year,month]=today.split('-').map(Number);
  const day=(monthIndex,date)=>new Date(Date.UTC(year,monthIndex,date)).toISOString().slice(0,10);
  return {start:day(month-1+offset,1),end:day(month+offset,0)};
}

export function attendanceReport(db,{start,end,group='',query=''}){
  const titles=new Map(db.classes.map(c=>[c.id,c.title]));
  const students=new Map(db.students.map(s=>[s.id,s]));
  const records=new Map();
  const search=query.trim().toLowerCase();
  const dates=Object.keys(db.attendance).filter(date=>date>=start && date<=end).sort().reverse();
  for(const date of dates){
    for(const [studentId,mark] of Object.entries(db.attendance[date])){
      const student=students.get(studentId);
      if(!student || !mark.status) continue;
      const classId=mark.classId||student.classId;
      if(group && classId!==group) continue;
      const topic=db.lessonTopics?.[date+'_'+classId]?.topic || '';
      if(search && !student.name.toLowerCase().includes(search) && !topic.toLowerCase().includes(search)) continue;
      if(!records.has(studentId)) records.set(studentId,{student,entries:[],Present:0,Absent:0,Late:0,Excused:0});
      const report=records.get(studentId);
      report[mark.status]++;
      report.entries.push({date,status:mark.status,topic,title:titles.get(classId),classId});
    }
  }
  return [...records.values()].sort((a,b)=>a.student.name.localeCompare(b.student.name));
}

export function rate({Present,Late,Absent}){
  const marked=Present+Late+Absent;
  return marked?Math.round(100*(Present+Late)/marked)+'%':'—';
}

export function registerRows(db,filters){
  const {group,query=''}=filters;
  const records=new Map(attendanceReport(db,filters).map(row=>[row.student.id,row]));
  // Keep enrolled students visible even before their first roll call.
  const rows=[...db.students].sort((a,b)=>a.name.localeCompare(b.name));
  return rows.map((student,index)=>{
    const report=records.get(student.id);
    if(!report && ((group && student.classId!==group) || !student.name.toLowerCase().includes(query.trim().toLowerCase()))) return null;
    const row=report || {student,entries:[],Present:0,Absent:0,Late:0,Excused:0};
    return {...row,number:index+1,byDate:new Map(row.entries.map(e=>[e.date,e]))};
  }).filter(Boolean);
}

// Page long custom ranges in groups of 31 columns. Totals cover the full range.
export function registerDates(start,end,page=0){
  const first=Date.parse(start+'T00:00:00Z');
  const count=1+(Date.parse(end+'T00:00:00Z')-first)/86400000;
  const offset=page*31;
  const dates=Array.from({length:Math.min(31,count-offset)},(_,i)=>
    new Date(first+(offset+i)*86400000).toISOString().slice(0,10));
  return {dates,pages:Math.ceil(count/31)};
}
