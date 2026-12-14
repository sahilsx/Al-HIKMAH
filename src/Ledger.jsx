import React, {useState} from 'react';
import {Search, Check, X} from 'lucide-react';
import './directories.css';
import {FeeLedger} from './FeeLedger';
import {StudentRegister} from './StudentRegister';
import {useSectionMotion} from './useSectionMotion';
import {NoticeSlip} from './NoticeSlip';
import {Catalogue} from './WorkspaceVisuals';
import {days, sections, labelFor} from './academy';

const prettyDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}) : value;

function TaskBook({rows,onEdit}){
  return <div className="task-book">{['Open','Complete'].map(status=>{
    const entries=rows.filter(r=>r.status===status).sort((a,b)=>a.date.localeCompare(b.date));
    if(!entries.length)return null;
    return <section key={status} data-status={status}><h2>{status}</h2><ul>{entries.map(r=><li key={r.id}><button onClick={()=>onEdit('tasks',r)}><span className="task-mark" aria-hidden="true">{status==='Complete'&&<Check size={15}/>}</span><strong>{r.title}</strong><time>{prettyDate(r.date)}</time></button></li>)}</ul></section>;
  })}</div>;
}

export function Ledger({db,page,onEdit,change,busy,error}){
  useSectionMotion('[data-guest] :is(.class-grid .catalogue-card,.bookcase .catalogue-card,.address-book section,.full-slip,.task-book section,.fee-statement)','register-entered');
  const spec=sections[page];
  const [query,setQuery]=useState(''),[filter,setFilter]=useState('All'),[weekday,setWeekday]=useState('All');
  if(page==='students')return <StudentRegister db={db} onEdit={onEdit}/>;
  if(page==='fees')return <FeeLedger {...{db,onEdit,change,busy,error}}/>;
  const statusField=spec.fields.find(([key])=>key==='status');
  const rows=db[page].filter(row=>(page!=='classes'||weekday==='All'||row.day===weekday)&&(filter==='All'||row.status===filter)&&spec.fields.some(([k])=>String(labelFor(db,k,row[k])||'').toLowerCase().includes(query.trim().toLowerCase())));
  if(page==='classes') rows.sort((a,b)=>days.indexOf(a.day)-days.indexOf(b.day)||a.time.localeCompare(b.time));
  const emptyText=query||filter!=='All'||weekday!=='All'?'No records match these filters.':'No records yet. Add your first '+spec.one+' to get started.';
  return <>
    <section className="register"><div className="register-tools">
      {statusField?<div className="tabs" aria-label="Filter by status">{['All',...statusField[2]].map(v=><button key={v} aria-pressed={filter===v} onClick={()=>setFilter(v)}>{v}<span>{v==='All'?db[page].length:db[page].filter(r=>r.status===v).length}</span></button>)}</div>:<span className="record-count">{db[page].length} {db[page].length===1?'record':'records'}</span>}
      <label className="register-search"><Search size={16}/><input type="search" aria-label={'Search '+spec.name} placeholder={'Search '+spec.name.toLowerCase()} value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button type="button" aria-label="Clear search" onClick={()=>setQuery('')}><X size={14}/></button>}</label>
    </div>
    {page==='classes'&&<div className="program-days" role="group" aria-label="Filter classes by weekday">{['All',...days].map(day=><button key={day} type="button" aria-label={day==='All'?'All days':day} aria-pressed={weekday===day} onClick={()=>setWeekday(day)}>{day==='All'?'All days':day.slice(0,3)}</button>)}</div>}
    {page==='tasks'?<TaskBook rows={rows} onEdit={onEdit}/>:page==='notices'?<div className="notice-archive">{rows.map(row=><NoticeSlip key={row.id} row={row} onEdit={onEdit}/>)}</div>:<Catalogue db={db} rows={rows} page={page} onEdit={onEdit}/>}{!rows.length&&<p className="empty">{emptyText}</p>}</section></>;
}
