import React,{useMemo,useState,useRef,useLayoutEffect} from 'react';
import {ChevronLeft,ChevronRight,BookOpen,Search,X,ClipboardCheck} from 'lucide-react';
import {localDate} from './academy';
import {useRecordSheet} from './useRecordSheet';
import {registerDates,registerRows,monthRange,rate} from './attendance.mjs';
import './attendance.css';

const periods=['Daily','This month','Last month','Custom range'];
const statuses=['Present','Absent','Late','Excused'];
const calendar=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric'});
const formatDate=date=>calendar.format(new Date(date+'T12:00:00'));

function LessonTopic({date,classId,record,busy,change}){
  const [draft,setDraft]=useState(null);
  const saved=record?.topic||'';
  const text=draft?.topic??saved;
  async function submit(event){
    event.preventDefault();
    if(!draft || busy) return;
    if(await change('lessonTopics',{date,classId,topic:text},draft.revision)) setDraft(null);
  }
  return <form className="lesson-topic" onSubmit={submit}>
    <label htmlFor="lesson-topic"><BookOpen size={15}/> Lesson topic</label>
    <input id="lesson-topic" value={text} placeholder="What did the class cover?" maxLength={240} disabled={busy}
      onChange={e=>setDraft({topic:e.target.value,revision:draft?.revision??record?.revision??0})}/>
    {draft && draft.revision!==(record?.revision??0) ?
      <button type="button" onClick={()=>setDraft(null)}>Reload topic</button>:
      <button disabled={busy || text.trim()===saved}>{saved && !draft?'Saved':'Save topic'}</button>}
  </form>;
}

function MarkButtons({student,status,disabled,onMark,full=false}){
  return <div className="mark-buttons" role="group" aria-label={'Attendance for '+student.name}>
    {statuses.map(value=><button key={value} disabled={disabled} type="button" data-status={value}
      title={value} aria-label={value} aria-pressed={status===value}
      onClick={()=>onMark(status===value?'':value)}>{full?value:value[0]}</button>)}
  </div>;
}

function Legend(){
  return <div className="roll-key">{statuses.map(s=><span key={s}><b data-status={s}>{s[0]}</b>{s}</span>)}</div>;
}

function DailyRegister({db,group,date,query,change,busy}){
  const [filter,setFilter]=useState('');
  const entries=db.attendance[date]||{};
  const classes=new Map(db.classes.map(c=>[c.id,c]));
  const rows=db.students.filter(s=>{
    const mark=entries[s.id];
    const classId=(mark?.status && mark.classId) || s.classId;
    return (!group || classId===group) && s.name.toLowerCase().includes(query.trim().toLowerCase());
  }).sort((a,b)=>a.name.localeCompare(b.name));
  const blanks=rows.filter(student=>!entries[student.id]?.status);
  const marked=rows.length-blanks.length;
  const visible=filter==='Unmarked'?blanks:filter?rows.filter(s=>entries[s.id]?.status===filter):rows;
  const sheetDate=new Date(date+'T12:00:00');
  const key=date+'_'+group;
  const future=date>localDate();
  function fill(){
    const students=blanks.map(({id,classId})=>({id,classId,revision:entries[id]?.revision||0}));
    change('fillPresent',{date,students},0);
  }
  return <>
    <div className="roll-banner">
      <time key={date} className="roll-calendar" dateTime={date}><span>{sheetDate.toLocaleDateString('en-GB',{month:'short'})}</span><b>{sheetDate.getDate()}</b></time>
      <div><h2>{sheetDate.toLocaleDateString('en-GB',{weekday:'long'})}</h2>
        <small aria-live="polite">{busy?'Saving…':marked+' of '+rows.length+' marked'}</small></div>
      <progress value={marked} max={rows.length||1} aria-label="Register completion"/>
      <button className="fill-roll" disabled={busy||future||!blanks.length||Boolean(filter && filter!=='Unmarked')} data-complete={!blanks.length} onClick={fill}>
        <ClipboardCheck size={16}/>{!rows.length?'No students':!blanks.length?'Roll complete':marked?'Mark remaining '+blanks.length+' present':'Mark all '+blanks.length+' present'}
      </button>
    </div>
    {group?<LessonTopic key={key} date={date} classId={group} record={db.lessonTopics?.[key]} busy={busy} change={change}/>:
      <p className="topic-tip">Choose a class to record its lesson topic.</p>}
    <div className="daily-counts" role="group" aria-label="Filter by attendance status">
      {['',...statuses,'Unmarked'].map(value=><button key={value} data-status={value}
        aria-pressed={filter===value} onClick={()=>setFilter(filter===value?'':value)}>
        <b>{!value?rows.length:value==='Unmarked'?blanks.length:rows.filter(s=>entries[s.id]?.status===value).length}</b>
        {value||'All'}
      </button>)}
    </div>
    <div className="roll-guidance">{future?'Choose today or an earlier date.':'Marks save automatically. Tap again to clear.'}</div>
    {visible.length?visible.map(s=>{
      const entry=entries[s.id];
      const course=classes.get((entry?.status && entry.classId)||s.classId);
      return <div key={s.id} className="lesson roll-line" data-mark={entry?.status||undefined}>
        <div><strong>{s.name}</strong>{!group&&<small>{course?.title}</small>}</div>
        <MarkButtons student={s} status={entry?.status} disabled={busy||future}
          onMark={status=>change('attendance',{date,studentId:s.id,status},entry?.revision||0)}/>
      </div>;
    }):<p className="empty">{filter?'No students with this status.':query?'No students match your search.':'No students enrolled in this register.'}</p>}
  </>;
}

function StudentSheet({db,row,day,busy,change,error,onClose}){
  const {ref,close,handle,backdrop}=useRecordSheet(onClose,busy);
  const {student,entries}=row;
  const mark=db.attendance[day]?.[student.id];
  const classId=(mark?.status && mark.classId)||student.classId;
  const course=db.classes.find(c=>c.id===classId);
  const [failed,setFailed]=useState(false);
  async function update(status){
    if(await change('attendance',{date:day,studentId:student.id,status},mark?.revision||0)) close();
    else setFailed(true);
  }
  return <dialog ref={ref} className="record-dialog roll-dialog" aria-labelledby="roll-title"
    onClick={backdrop} onCancel={e=>{e.preventDefault();close();}}>
    <form className="record-form" onSubmit={e=>e.preventDefault()}>
      <div className="record-heading" {...handle}>
        <div><p>Attendance register</p><h2 id="roll-title">{student.name}</h2></div>
        <button type="button" className="record-close" aria-label="Close" disabled={busy} onClick={close}><X size={19}/></button>
      </div>
      {day?<div className="record-fields">
        <div className="record-wide"><strong>{formatDate(day)} · {course?.title}</strong>
          <small>{db.lessonTopics?.[day+'_'+classId]?.topic||'No topic recorded'}</small></div>
        <MarkButtons full student={student} status={mark?.status} disabled={busy} onMark={update}/>
        {mark?.status&&<button className="record-wide" type="button" disabled={busy} onClick={()=>update('')}>Clear mark</button>}
        {failed && error && <p className="record-wide" role="alert">{error}</p>}
      </div>:<div className="record-fields">
        <div className="record-wide"><strong>{rate(row)} attendance</strong>
          <small>{statuses.map(s=>row[s]+' '+s.toLowerCase()).join(' · ')}</small></div>
        {entries.length?<ul className="record-wide history-log">{entries.map(entry=>
          <li key={entry.date}><time>{formatDate(entry.date)}</time><span data-status={entry.status}>{entry.status}</span>
            <strong>{entry.title}</strong><small>{entry.topic||'No topic recorded'}</small></li>)}</ul>:
          <p className="record-wide">No attendance recorded for this period.</p>}
      </div>}
    </form>
  </dialog>;
}

const dayLabel=new Intl.DateTimeFormat('en-GB',{weekday:'short'});
const monthLabel=new Intl.DateTimeFormat('en-GB',{month:'short'});
function RegisterGrid({db,group,query,start,end,takeRoll,busy,change,error}){
  const [page,setPage]=useState(0);
  const [selected,select]=useState(null);
  const scroll=useRef(null);
  const today=localDate();
  const valid=start && end && start<=end;
  const rows=useMemo(()=>valid?registerRows(db,{group,query,start,end}):[],[db,group,query,start,end,valid]);
  const hasRows=rows.length>0;
  useLayoutEffect(()=>{
    const grid=scroll.current;
    if(!grid)return;
    const todayCell=grid.querySelector('thead [data-today=true]');
    const lastLesson=Array.from(grid.querySelectorAll('thead [data-recorded=true]')).pop();
    const focus=(query.trim() && lastLesson) || todayCell || lastLesson;
    const left=grid.querySelector('thead .roll-name').offsetWidth;
    const available=grid.clientWidth-left-grid.querySelector('thead .roll-rate').offsetWidth;
    // Anchor on the header cell, since the button is positioned relative to that cell.
    grid.scrollLeft=focus?Math.max(0,focus.offsetLeft-left-Math.floor((available-focus.offsetWidth)*.75/focus.offsetWidth)*focus.offsetWidth):0;
  },[page,group,query,hasRows,today]);
  if(!valid) return <p className="empty" role="alert">{!start||!end?'Choose both dates.':'The end date must be on or after the start date.'}</p>;
  const {dates,pages}=registerDates(start,end,page);
  const classes=new Map(db.classes.map(c=>[c.id,c]));
  const header=dates.map(date=>{
    const d=new Date(date+'T12:00:00');
    return {date,weekday:dayLabel.format(d),day:d.getDate(),month:monthLabel.format(d)};
  });
  const selectedRow=selected && rows.find(row=>row.student.id===selected.id);
  const totals=statuses.map(status=>rows.reduce((count,r)=>count+r[status],0));
  return <>
    <div className="register-caption">
      <div><h2>{formatDate(start)}{start!==end?' – '+formatDate(end):''}</h2>
        <small>{rows.length} {rows.length===1?'student':'students'} · {group?classes.get(group)?.title:'All classes'}</small></div>
      <button className="fill-roll" onClick={()=>takeRoll(today)}><ClipboardCheck size={16}/>Take attendance</button>
    </div>
    <div className="roll-guidance"><Legend/><span>Tap a date to take roll, a cell to edit, or a name for details.</span></div>
    {pages>1&&<div className="register-pages">
      <button aria-label="Previous dates" disabled={!page} onClick={()=>setPage(page-1)}><ChevronLeft size={16}/></button>
      {formatDate(dates[0])} – {formatDate(dates[dates.length-1])}
      <button aria-label="Next dates" disabled={page+1===pages} onClick={()=>setPage(page+1)}><ChevronRight size={16}/></button>
    </div>}
    {rows.length?<div className="roll-grid" ref={scroll} tabIndex="0" role="region" aria-label="Student attendance by date">
      <table><thead><tr>
        <th scope="col" className="roll-name">Student</th>
        {header.map(({date,day,month,weekday})=><th scope="col" key={date} data-today={date===today} data-recorded={rows.some(row=>row.byDate.has(date))}>
          <button disabled={date>today} aria-current={date===today?'date':undefined} aria-label={'Take roll on '+formatDate(date)}
            title={formatDate(date)} onClick={()=>takeRoll(date)}>
            <small>{start.slice(0,7)===end.slice(0,7)?weekday:month}</small>{day}
          </button>
        </th>)}
        {statuses.map(s=><th key={s} scope="col" title={s} data-status={s}>{s[0]}</th>)}
        <th scope="col" className="roll-rate">Rate</th>
      </tr></thead>
      <tbody>{rows.map(row=>{
        const {student,byDate}=row;
        const course=classes.get(student.classId);
        const topicOnly=!student.name.toLowerCase().includes(query.trim().toLowerCase());
        return <tr key={student.id}>
          <th scope="row" className="roll-name">
            <button onClick={()=>select({id:student.id})}><span>{String(row.number).padStart(2,'0')}</span>
              <span>{student.name}{!group&&<small>{course?.title}</small>}</span></button>
          </th>
          {header.map(({date,weekday})=>{
            const entry=byDate.get(date);
            const otherClass=group && !entry && student.classId!==group;
            const scheduled=course?.day?.slice(0,3)===weekday;
            const filtered=!entry && (db.attendance[date]?.[student.id]?.status || topicOnly);
            const disabled=date>today || otherClass || Boolean(filtered);
            const label=student.name+', '+formatDate(date)+', '+(entry?.status||'Unmarked');
            return <td key={date} data-scheduled={scheduled} data-today={date===today}>
              <button disabled={disabled} aria-label={label} title={label} data-status={entry?.status}
                onClick={()=>select({id:student.id,day:date})}>{entry?.status[0]||(disabled?'':scheduled?'·':'')}</button>
            </td>;
          })}
          {statuses.map(s=><td key={s} data-status={s}>{row[s]}</td>)}
          <td className="roll-rate">{rate(row)}</td>
        </tr>;
      })}</tbody>
      <tfoot><tr><th scope="row" className="roll-name">Present + late</th>
        {dates.map(date=><td key={date}>{rows.filter(r=>['Present','Late'].includes(r.byDate.get(date)?.status)).length||'–'}</td>)}
        {totals.map((total,i)=><td key={statuses[i]}>{total}</td>)}
        <td className="roll-rate">{rate({Present:totals[0],Absent:totals[1],Late:totals[2]})}</td>
      </tr></tfoot></table>
    </div>:<p className="empty">No students match these filters.</p>}
    <p className="topic-tip">A dot marks a scheduled class awaiting attendance. Late counts as present. Excused and unmarked days are excluded from rates.</p>
    {selectedRow&&<StudentSheet db={db} row={selectedRow} day={selected.day} busy={busy} change={change} error={error} onClose={()=>select(null)}/>}
  </>;
}

export default function Attendance({db,change,busy,error}){
  const [period,setPeriod]=useState('This month');
  const [date,setDate]=useState(localDate);
  const [group,setGroup]=useState('');
  const [query,setQuery]=useState('');
  const [custom,setCustom]=useState(()=>monthRange(localDate()));
  const daily=period==='Daily';
  const range=period==='Custom range'?custom:monthRange(localDate(),period==='Last month'?-1:0);
  function takeRoll(day){
    setDate(day);
    setQuery('');
    setPeriod('Daily');
  }
  return <section className="panel roll-sheet">
    <div className="roll-period" role="group" aria-label="Attendance period">
      {periods.map(value=><button key={value} type="button" aria-pressed={value===period}
        onClick={()=>{setPeriod(value);if((value==='Daily')!==daily)setQuery('');}}>{value}</button>)}
    </div>
    <div className="filters attendance-filters">
      {daily&&<label>Register date<input type="date" value={date} max={localDate()} required onChange={e=>e.target.value&&setDate(e.target.value)}/></label>}
      {period==='Custom range'&&<div className="range-dates">
        <label>From<input type="date" required value={custom.start} onChange={e=>setCustom({...custom,start:e.target.value})}/></label>
        <label>To<input type="date" required value={custom.end} onChange={e=>setCustom({...custom,end:e.target.value})}/></label>
      </div>}
      <label>Class<select value={group} onChange={e=>setGroup(e.target.value)}><option value="">All classes</option>{db.classes.map(c=><option value={c.id} key={c.id}>{c.title}</option>)}</select></label>
      <label className="roll-search"><span className={daily?'sr-only':undefined}>{daily?'Search students':'Student or topic'}</span>
        <span className="search-box"><Search size={16} aria-hidden="true"/><input type="search" placeholder={daily?'Search students':'Search'} value={query} onChange={e=>setQuery(e.target.value)}/></span>
      </label>
    </div>
    {daily?<DailyRegister key={date+'_'+group} {...{db,group,date,query,change,busy}}/>:<RegisterGrid key={range.start+'_'+range.end} db={db} group={group} query={query} {...range} takeRoll={takeRoll} busy={busy} change={change} error={error}/>}
  </section>;
}
