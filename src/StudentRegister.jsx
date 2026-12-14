import React,{useMemo,useState} from 'react';
import {BookOpen,CalendarDays,ChevronRight,Pencil,Phone,Plus,Search,X} from 'lucide-react';
import {feeBalance} from './recordSchema.mjs';
import {monthLabel,pendingCount} from './feeReport.mjs';
import {localDate} from './academy';
import {useRecordSheet} from './useRecordSheet';
import {matchStudents,studentProfiles} from './studentProfiles.mjs';
import {attendanceReport,monthRange,rate} from './attendance.mjs';
import './student-register.css';

const currency=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2});
const calendar=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric'});
const formatDate=value=>calendar.format(new Date(value+'T12:00:00'));
const filters=[
  ['All',()=>true],['Fees due',p=>p.due>0],['On loan',p=>p.books.length>0],['Absent this month',p=>p.attendance?.Absent>0]
];

function AttendanceHistory({report,period,setPeriod}){
  return <>
    <div className="profile-subhead">
      <strong>Lesson history</strong>
      <select aria-label="Attendance period" value={period} onChange={e=>setPeriod(e.target.value)}>
        <option>This month</option><option>Last month</option><option>All dates</option>
      </select>
    </div>
    {report?<><p className="profile-totals">{report.Present} present · {report.Absent} absent · {report.Late} late · {report.Excused} excused</p>
      <ul className="profile-list">{report.entries.map(entry=><li key={entry.date}>
        <div><strong>{entry.topic||entry.title||'Class'}</strong>
          <small>{formatDate(entry.date)}{entry.topic && entry.title?' · '+entry.title:''}</small></div>
        <b data-status={entry.status}>{entry.status}</b>
      </li>)}</ul></>:<p>No attendance recorded for this period.</p>}
  </>;
}

function StudentProfile({db,profile,today,onEdit,onClose,initialView}){
  const {ref,close,handle,backdrop}=useRecordSheet(onClose,false);
  const [view,setView]=useState(initialView);
  const [period,setPeriod]=useState('This month');
  const {student,course,fees,due,paid,books}=profile;
  const attendance=useMemo(()=>{
    if(period==='This month')return profile.attendance;
    const range=period==='Last month'?monthRange(today,-1):{start:'0001-01-01',end:today};
    return attendanceReport({...db,students:[profile.student]},range)[0];
  },[db,profile,today,period]);
  const phone=student.guardianPhone;
  const metrics=[['Attendance',attendance?rate(attendance):'—'],['Fees due',currency.format(due/100)],['On loan',books.length]];
  return <dialog ref={ref} className="record-dialog student-profile" aria-labelledby="profile-name" onClick={backdrop} onCancel={e=>{e.preventDefault();close();}}>
    <form className="record-form" onSubmit={e=>e.preventDefault()}>
      <div className="record-heading" {...handle}>
        <div><p>Student profile</p><h2 id="profile-name">{student.name}</h2></div>
        <button type="button" className="record-close" aria-label="Close profile" onClick={close}><X size={19}/></button>
      </div>
      <div className="profile-body">
        <div className="profile-course">
          <div><strong>{course?.title||'Unassigned'}</strong>
            {course&&<small>{course.teacher} · {course.day} {course.time} · {course.room}</small>}</div>
          <button type="button" onClick={()=>onEdit('students',student)}><Pencil size={14}/> Edit</button>
        </div>
        <div className="profile-contact">
          <span>Guardian · {student.guardian||'Not recorded'}</span>
          {phone&&<a href={'tel:'+phone.replace(/[^+\d]/g,'')}><Phone size={14}/>{phone}</a>}
          {student.enrolledOn&&<span>Enrolled {formatDate(student.enrolledOn)}</span>}
        </div>
        <div className="profile-switch" role="group" aria-label="Student records">
          {metrics.map(([label,value])=><button key={label} type="button" aria-pressed={view===label} onClick={()=>setView(label)}>
            <b>{value}</b>{label}
          </button>)}
        </div>
        <section key={view} className="profile-records" aria-label={view}>
          {view==='Attendance'?<AttendanceHistory report={attendance} period={period} setPeriod={setPeriod}/>:view==='Fees due'?<>
            <div className="profile-subhead"><strong>{currency.format(paid/100)} paid</strong>
              <button type="button" onClick={()=>onEdit('fees',{studentId:student.id})}><Plus size={15}/> Add fee</button>
            </div>
            {profile.pendingMonths.size>0&&<p>{pendingCount(profile.pendingMonths.size)} · {[...profile.pendingMonths].sort().map(monthLabel).join(', ')}</p>}
            {fees.length?<ul className="profile-list">{[...fees].sort((a,b)=>b.date.localeCompare(a.date)).map(fee=>{
              const balance=feeBalance(fee);
              const partial=balance.paid>0 && balance.due>0;
              return <li key={fee.id}>
              <div><strong>{fee.title} · {currency.format(Number(fee.amount))}</strong><small>{monthLabel(fee.billingMonth||fee.date.slice(0,7))} · Due {formatDate(fee.date)}{partial?' · '+currency.format(balance.due/100)+' left':''}</small></div>
              <button type="button" data-status={fee.status} aria-label={'Edit '+fee.title+', '+fee.status} onClick={()=>onEdit('fees',fee)}>{partial?'Partial':fee.status}<Pencil size={13}/></button>
            </li>})}</ul>:<p>No fees recorded.</p>}
          </>:<>
            <div className="profile-subhead"><strong>Library loans</strong></div>
            {books.length?<ul className="profile-list">{books.map(book=><li key={book.id}>
              <div><strong>{book.title}</strong><small>{book.author}{!book.borrowerRef?' · Matched by name':''}</small></div>
              <button type="button" onClick={()=>onEdit('books',book,'Available')} aria-label={'Return '+book.title}>Return</button>
            </li>)}</ul>:<p>No books currently on loan.</p>}
          </>}
        </section>
      </div>
    </form>
  </dialog>;
}

function AddressBook({rows,onEdit,open}){
  const groups=new Map();
  for(const row of rows){
    const letter=Array.from(row.student.name.trim())[0]?.toLocaleUpperCase()||'—';
    if(!groups.has(letter))groups.set(letter,[]);
    groups.get(letter).push(row);
  }
  const groupId=letter=>'roster-'+encodeURIComponent(letter);
  function jump(letter){
    const heading=document.getElementById(groupId(letter));
    heading?.focus({preventScroll:true});
    heading?.scrollIntoView({block:'start'});
  }
  return <div className="roster-index"><div className="roster-tabs" role="group" aria-label="Jump to a name by initial">
    {Array.from(groups.keys(),letter=><button type="button" key={letter} aria-label={'Jump to '+letter} onClick={()=>jump(letter)}>{letter}</button>)}
  </div><div className="address-book">{Array.from(groups,([letter,people])=>
    <section key={letter}><h2 id={groupId(letter)} tabIndex={-1}>{letter}</h2><ul>{people.map(({student,course,attendance,books,due})=>{
      const names=student.name.trim().split(/\s+/u);
      const initials=Array.from(names[0])[0]+(names.length>1?Array.from(names[names.length-1])[0]:'');
      return <li key={student.id}>
        <button className="student-entry" aria-label={'View profile for '+student.name} onClick={()=>open(student.id)}>
          <i className="student-monogram" aria-hidden="true">{initials}</i>
          <strong>{student.name}</strong><span>{course?.title||'Unassigned'}</span>
          <small>{student.guardian?'Guardian · '+student.guardian:''}</small>
          <div className="student-signals">
            {attendance&&<b title="Attendance this month"><CalendarDays size={13}/>{rate(attendance)}</b>}
            {due>0&&<b className="student-due">{currency.format(due/100)} due</b>}
            {books.length>0&&<b title="Books on loan"><BookOpen size={13}/>{books.length}</b>}
          </div>
          <ChevronRight aria-hidden="true" size={15}/>
        </button>
        <button className="student-edit" aria-label={'Edit '+student.name} onClick={()=>onEdit('students',student)}><Pencil size={15}/></button>
      </li>;
    })}</ul></section>
  )}</div></div>;
}

export function StudentRegister({db,onEdit}){
  const [query,setQuery]=useState('');
  const [group,setGroup]=useState('');
  const [filter,setFilter]=useState(0);
  const [selected,select]=useState(null);
  const today=localDate();
  const profiles=useMemo(()=>studentProfiles(db,today),[db,today]);
  const matching=matchStudents(profiles,group,query);
  const rows=matching.filter(filters[filter][1]);
  const profile=profiles.find(p=>p.student.id===selected);
  function reset(){setQuery('');setGroup('');setFilter(0);}
  return <section className="register student-directory" aria-label="Student directory">
    <div className="student-tools">
      <label className="register-search"><Search size={16}/><input type="search" aria-label="Search students" title="Search by student, guardian, phone, class or scholar" placeholder="Name or phone" value={query} onChange={e=>setQuery(e.target.value)}/>
        {query&&<button type="button" aria-label="Clear search" onClick={()=>setQuery('')}><X size={14}/></button>}
      </label>
      <select aria-label="Filter by class" value={group} onChange={e=>setGroup(e.target.value)}>
        <option value="">All classes</option>
        {[...db.classes].sort((a,b)=>a.title.localeCompare(b.title)).map(c=><option key={c.id} value={c.id}>{c.title}</option>)}
      </select>
      <div className="student-filters" role="group" aria-label="Filter student records">
        {filters.map(([label,test],i)=><button key={label} aria-pressed={filter===i} onClick={()=>setFilter(i)}>
          {label}<b>{matching.filter(test).length}</b>
        </button>)}
      </div>
    </div>
    {rows.length?<AddressBook rows={rows} onEdit={onEdit} open={select}/>:<div className="empty">
      {profiles.length?<><p>No students match these filters.</p><button onClick={reset}>Clear filters</button></>:db.classes.length?'Add your first student to start the register.':'Create a class before enrolling a student.'}
    </div>}
    {profile&&<StudentProfile profile={profile} db={db} today={today} onEdit={onEdit} onClose={()=>select(null)}
      initialView={filter===1?'Fees due':filter===2?'On loan':'Attendance'}/>}
  </section>;
}
