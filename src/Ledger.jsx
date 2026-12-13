import React, {useState} from 'react';
import {Search, Pencil, Check, Clock3, X} from 'lucide-react';
import './directories.css';
import {useSectionMotion} from './useSectionMotion';
import {NoticeSlip} from './NoticeSlip';
import {Catalogue} from './WorkspaceVisuals';
import {days, sections, labelFor} from './academy';

const money = new Intl.NumberFormat('en-IN', {style:'currency',currency:'INR',maximumFractionDigits:2,minimumFractionDigits:0});
const prettyDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}) : value;

function FeeSummary({fees}) {
  const total=fees.reduce((sum,r)=>sum+Number(r.amount),0);
  const received=fees.reduce((sum,r)=>sum+(r.status==='Paid'?Number(r.amount):0),0);
  const percent=total?Math.round(received/total*100):0;
  return <section className="account-summary fee-statement" aria-label="Fee totals">
    <div className="fee-balance">
      <div className="collection-ring" style={{'--collected':percent+'%'}} aria-label={'Collection rate '+percent+'%'}><b aria-hidden="true">{percent}<em>%</em></b></div>
      <div><span>Total assessed</span><strong>{money.format(total)}</strong><small>{fees.length} fee entries · {percent}% collected</small></div>
    </div>
    <div className="fee-collected"><span>Collected</span><strong>{money.format(received)}</strong><small>{fees.filter(r=>r.status==='Paid').length} paid entries</small></div>
    <div className="fee-outstanding"><span>Outstanding</span><strong>{money.format(total-received)}</strong><small>{fees.filter(r=>r.status==='Due').length} awaiting payment</small></div>
    <div className="statement-track" aria-hidden="true"><i style={{width:percent+'%'}}/></div>
  </section>;
}

function RecordValue({db,row,field,page}) {
  const value=labelFor(db,field,row[field]);
  if(field==='status') {
    const positive=['Paid','Complete','Available'].includes(value);
    const Icon=positive?Check:Clock3;
    return <span className={'status '+(positive?'settled':'pending')}><Icon size={13}/>{value}</span>;
  }
  if(field==='amount') return money.format(Number(row[field]));
  if(field==='date') return <time dateTime={String(value)}><span className="mobile-due-label">Due </span>{prettyDate(String(value))}</time>;
  if(field==='studentId' || field==='name'){
    const student=field==='studentId'?db.students.find(s=>String(s.id)===row.studentId):row;
    return <span className="student-name">{value}{page==='fees'&&student&&<small>{labelFor(db,'classId',student.classId)}</small>}</span>;
  }
  return <>{value}{field==='title'&&page==='notices'&&<small>{row.desc}</small>}</>;
}

function AddressBook({rows,db,onEdit}){
  const groups=new Map();
  for(const row of [...rows].sort((a,b)=>a.name.localeCompare(b.name))){
    const letter=Array.from(row.name.trim())[0]?.toLocaleUpperCase()||'—';
    if(!groups.has(letter))groups.set(letter,[]);
    groups.get(letter).push(row);
  }
  if(!groups.size)return null;
  const groupId=letter=>'roster-'+encodeURIComponent(letter);
  function jump(letter){
    const heading=document.getElementById(groupId(letter));
    heading?.focus({preventScroll:true});
    heading?.scrollIntoView({block:'start'});
  }
  return <div className="roster-index"><div className="roster-tabs" role="group" aria-label="Jump to a name by initial">
    {Array.from(groups.keys(),letter=><button type="button" key={letter} aria-label={'Jump to '+letter} onClick={()=>jump(letter)}>{letter}</button>)}
  </div><div className="address-book">{Array.from(groups,([letter,people])=>
    <section key={letter}><h2 id={groupId(letter)} tabIndex={-1}>{letter}</h2><ul>{people.map(person=>{
      const names=person.name.trim().split(/\s+/u);
      const initials=Array.from(names[0])[0]+(names.length>1?Array.from(names[names.length-1])[0]:'');
      return <li key={person.id}><button className="student-entry" onClick={()=>onEdit('students',person)}>
        <i className="student-monogram" aria-hidden="true">{initials}</i>
        <strong>{person.name}</strong><span>{labelFor(db,'classId',person.classId)}</span>
        {person.guardian&&<small>Guardian · {person.guardian}</small>}<Pencil size={15} aria-hidden="true"/>
      </button></li>;
    })}</ul></section>
  )}</div></div>;
}

function TaskBook({rows,onEdit}){
  return <div className="task-book">{['Open','Complete'].map(status=>{
    const entries=rows.filter(r=>r.status===status).sort((a,b)=>a.date.localeCompare(b.date));
    if(!entries.length)return null;
    return <section key={status} data-status={status}><h2>{status}</h2><ul>{entries.map(r=><li key={r.id}><button onClick={()=>onEdit('tasks',r)}><span className="task-mark" aria-hidden="true">{status==='Complete'&&<Check size={15}/>}</span><strong>{r.title}</strong><time>{prettyDate(r.date)}</time></button></li>)}</ul></section>;
  })}</div>;
}

export function Ledger({db,page,onEdit}){
  useSectionMotion('[data-guest] :is(.class-grid .catalogue-card,.bookcase .catalogue-card,.address-book section,.full-slip,.task-book section,.fee-statement)','register-entered');
  const spec=sections[page];
  const [query,setQuery]=useState(''),[filter,setFilter]=useState('All'),[weekday,setWeekday]=useState('All');
  const fields=spec.fields.filter(([key])=>!['description','desc'].includes(key));
  const statusField=spec.fields.find(([key])=>key==='status');
  const rows=db[page].filter(row=>(page!=='classes'||weekday==='All'||row.day===weekday)&&(filter==='All'||row.status===filter)&&spec.fields.some(([k])=>String(labelFor(db,k,row[k])||'').toLowerCase().includes(query.trim().toLowerCase())));
  if(page==='classes') rows.sort((a,b)=>days.indexOf(a.day)-days.indexOf(b.day)||a.time.localeCompare(b.time));
  const emptyText=query||filter!=='All'||weekday!=='All'?'No records match these filters.':page==='fees'&&!db.students.length?'Enroll a student before recording a fee.':page==='students'&&!db.classes.length?'Create a class before enrolling a student.':'No records yet. Add your first '+spec.one+' to get started.';
  return <>{page==='fees'&&<FeeSummary fees={db.fees}/>}
    <section className="register"><div className="register-tools">
      {statusField?<div className="tabs" aria-label="Filter by status">{['All',...statusField[2]].map(v=><button key={v} aria-pressed={filter===v} onClick={()=>setFilter(v)}>{v}<span>{v==='All'?db[page].length:db[page].filter(r=>r.status===v).length}</span></button>)}</div>:<span className="record-count">{db[page].length} {db[page].length===1?'record':'records'}</span>}
      <label className="register-search"><Search size={16}/><input type="search" aria-label={'Search '+spec.name} placeholder={'Search '+spec.name.toLowerCase()} value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button type="button" aria-label="Clear search" onClick={()=>setQuery('')}><X size={14}/></button>}</label>
    </div>
    {page==='classes'&&<div className="program-days" role="group" aria-label="Filter classes by weekday">{['All',...days].map(day=><button key={day} type="button" aria-label={day==='All'?'All days':day} aria-pressed={weekday===day} onClick={()=>setWeekday(day)}>{day==='All'?'All days':day.slice(0,3)}</button>)}</div>}
    {page==='students'?<AddressBook rows={rows} db={db} onEdit={onEdit}/>:page==='tasks'?<TaskBook rows={rows} onEdit={onEdit}/>:page==='notices'?<div className="notice-archive">{rows.map(row=><NoticeSlip key={row.id} row={row} onEdit={onEdit}/>)}</div>:['books','classes'].includes(page)?<Catalogue db={db} rows={rows} page={page} onEdit={onEdit}/>:<div className="tablewrap" role="region" aria-label={spec.name+' table'} tabIndex="0"><table><thead><tr>{fields.map(([key,label])=><th scope="col" key={key} className={'field-'+key}>{label}</th>)}<th scope="col"><span className="sr-only">Edit</span></th></tr></thead><tbody>
      {rows.map(row=><tr key={row.id}>{fields.map(([key])=><td key={key} className={'field-'+key}><RecordValue db={db} row={row} field={key} page={page}/></td>)}<td><button className="edit" aria-label={'Edit '+(row.name||row.title)+(row.studentId?' for '+labelFor(db,'studentId',row.studentId):'')} onClick={()=>onEdit(page,row)}><Pencil size={15}/></button></td></tr>)}
    </tbody></table></div>}{!rows.length&&<p className="empty">{emptyText}</p>}</section></>;
}
