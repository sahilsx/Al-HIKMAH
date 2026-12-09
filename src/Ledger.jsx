import React, {useState} from 'react';
import {Search, Pencil, Check, Clock3, X} from 'lucide-react';
import {Catalogue} from './WorkspaceVisuals';
import {sections, labelFor} from './academy';

const money = new Intl.NumberFormat('en-IN', {style:'currency',currency:'INR',maximumFractionDigits:2,minimumFractionDigits:0});
const prettyDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}) : value;

function FeeSummary({fees}) {
  const total=fees.reduce((sum,r)=>sum+Number(r.amount),0);
  const received=fees.reduce((sum,r)=>sum+(r.status==='Paid'?Number(r.amount):0),0);
  const percent=total?Math.round(received/total*100):0;
  return <section className="account-summary" aria-label="Fee totals">
    <div className="fee-balance">
      <div className="collection-ring" style={{'--collected':percent+'%'}} aria-label={'Collection rate '+percent+'%'}><b aria-hidden="true">{percent}<em>%</em></b></div>
      <div><span>Total assessed</span><strong>{money.format(total)}</strong><small>{fees.length} fee entries · {percent}% collected</small></div>
    </div>
    <div className="fee-collected"><span>Collected</span><strong>{money.format(received)}</strong><small>{fees.filter(r=>r.status==='Paid').length} paid entries</small></div>
    <div className="fee-outstanding"><span>Outstanding</span><strong>{money.format(total-received)}</strong><small>{fees.filter(r=>r.status==='Due').length} awaiting payment</small></div>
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
  return <div className="address-book">{Array.from(groups,([letter,people])=><section key={letter}><h2>{letter}</h2><ul>{people.map(p=><li key={p.id}><button onClick={()=>onEdit('students',p)}><strong>{p.name}</strong><span>{labelFor(db,'classId',p.classId)}</span><small>{p.guardian?'Guardian · '+p.guardian:''}</small><Pencil size={14} aria-hidden="true"/></button></li>)}</ul></section>)}</div>;
}

function TaskBook({rows,onEdit}){
  return <div className="task-book">{['Open','Complete'].map(status=>{
    const entries=rows.filter(r=>r.status===status).sort((a,b)=>a.date.localeCompare(b.date));
    if(!entries.length)return null;
    return <section key={status}><h2>{status}</h2><ul>{entries.map(r=><li key={r.id}><button onClick={()=>onEdit('tasks',r)}><span className="task-mark" aria-hidden="true">{status==='Complete'&&<Check size={15}/>}</span><strong>{r.title}</strong><time>{prettyDate(r.date)}</time></button></li>)}</ul></section>;
  })}</div>;
}

export function Ledger({db,page,onEdit}){
  const spec=sections[page];
  const [query,setQuery]=useState(''),[filter,setFilter]=useState('All');
  const fields=spec.fields.filter(([key])=>!['description','desc'].includes(key));
  const statusField=spec.fields.find(([key])=>key==='status');
  const rows=db[page].filter(row=>(filter==='All'||row.status===filter)&&spec.fields.some(([k])=>String(labelFor(db,k,row[k])||'').toLowerCase().includes(query.trim().toLowerCase())));
  const emptyText=query||filter!=='All'?'No records match these filters.':page==='fees'&&!db.students.length?'Enroll a student before recording a fee.':page==='students'&&!db.classes.length?'Create a class before enrolling a student.':'No records yet. Add your first '+spec.one+' to get started.';
  return <>{page==='fees'&&<FeeSummary fees={db.fees}/>}
    <section className="register"><div className="register-tools">
      {statusField?<div className="tabs" aria-label="Filter by status">{['All',...statusField[2]].map(v=><button key={v} aria-pressed={filter===v} onClick={()=>setFilter(v)}>{v}<span>{v==='All'?db[page].length:db[page].filter(r=>r.status===v).length}</span></button>)}</div>:<span className="record-count">{db[page].length} {db[page].length===1?'record':'records'}</span>}
      <label className="register-search"><Search size={16}/><input type="search" aria-label={'Search '+spec.name} placeholder={'Search '+spec.name.toLowerCase()} value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button type="button" aria-label="Clear search" onClick={()=>setQuery('')}><X size={14}/></button>}</label>
    </div>
    {page==='students'?<AddressBook rows={rows} db={db} onEdit={onEdit}/>:page==='tasks'?<TaskBook rows={rows} onEdit={onEdit}/>:page==='notices'?<div className="dispatches">{rows.map(row=><article key={row.id}><div><time>{prettyDate(row.date)}</time><small>{row.type}</small></div><div><h2>{row.title}</h2><p>{row.desc}</p></div><button className="edit" aria-label={'Edit '+row.title} onClick={()=>onEdit(page,row)}><Pencil size={16}/></button></article>)}</div>:['books','classes'].includes(page)?<Catalogue db={db} rows={rows} page={page} onEdit={onEdit}/>:<div className="tablewrap" role="region" aria-label={spec.name+' table'} tabIndex="0"><table><thead><tr>{fields.map(([key,label])=><th scope="col" key={key} className={'field-'+key}>{label}</th>)}<th scope="col"><span className="sr-only">Edit</span></th></tr></thead><tbody>
      {rows.map(row=><tr key={row.id}>{fields.map(([key])=><td key={key} className={'field-'+key}><RecordValue db={db} row={row} field={key} page={page}/></td>)}<td><button className="edit" aria-label={'Edit '+(row.name||row.title)+(row.studentId?' for '+labelFor(db,'studentId',row.studentId):'')} onClick={()=>onEdit(page,row)}><Pencil size={15}/></button></td></tr>)}
    </tbody></table></div>}{!rows.length&&<p className="empty">{emptyText}</p>}</section></>;
}
