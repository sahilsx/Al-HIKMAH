import {flushSync} from 'react-dom';
import React, { useState, useEffect, useRef } from 'react';
import { BookOpen, LayoutDashboard, Users, CalendarDays, GraduationCap, Library, Megaphone, ClipboardCheck, Wallet, ListChecks, Plus, X, Bookmark } from 'lucide-react';
import { sections, localDate } from './academy';
import { importLegacyRecords, loadAcademy, storeRecord } from './backend';
import {AtlasNavigation,Viewfinder,WeekInstrument} from './StudyAtlas';
import {Faculty,Colophon} from './Editorial';
const Ledger=React.lazy(()=>import('./Ledger').then(m=>({default:m.Ledger})));
import {Masthead,AnimatedValue} from './WorkspaceVisuals';
import './portal.css';
import './editorial.css';
import './atlas.css';
import './workspace.css';

const nav = [
  ['overview','Overview',LayoutDashboard],['classes','Classes',CalendarDays],['students','Students',Users],
  ['scholars','Scholars',GraduationCap],['attendance','Attendance',ClipboardCheck],['fees','Fees',Wallet],
  ['books','Library',Library],['notices','Noticeboard',Megaphone],['tasks','Tasks',ListChecks]
];
function currentPage() {
  const hash=window.location.hash.slice(1);
  return nav.some(([id])=>id===hash)?hash:'overview';
}
const pageNames={fees:'Fee ledger',students:'Student register',classes:'Class directory',books:'Library catalogue',attendance:'Attendance register',tasks:'Task register',overview:'Academy overview',scholars:'Teaching scholars',notices:'Noticeboard'};
const groups=[['Workspace',['overview']],['Academic',['classes','students','scholars','attendance']],['Administration',['fees','books','notices','tasks']]];
function RecordForm({kind,row,db,close,save,busy,error}) {
  const ref=useRef(null);
  const [recordId]=useState(()=>row?.id??crypto.randomUUID());
  useEffect(()=>{ref.current.showModal();},[]);
  const spec=sections[kind];
  function submit(e) {
    e.preventDefault();
    const values=Object.fromEntries([...new FormData(e.currentTarget)].map(([k,v])=>[k,v.trim()]));
    if(spec.fields.some(([key,,type])=>type!=='optional'&&!values[key])) {e.currentTarget.querySelector('input')?.focus();return;}
    save({...row,...values,id:recordId});
  }
  return <dialog aria-labelledby="record-dialog-title" ref={ref} onCancel={e=>{e.preventDefault();close();}}><form onSubmit={submit}><div className="line"><h2 id="record-dialog-title">{row?'Edit':'Add'} {spec.one}</h2><button type="button" className="icon" aria-label="Close" disabled={busy} onClick={close}><X/></button></div>
    {spec.fields.map(([key,label,type])=>{
      const options=type==='class'?db.classes.map(r=>[r.id,r.title]):type==='student'?db.students.map(r=>[r.id,r.name]):Array.isArray(type)?type.map(x=>[x,x]):null;
      const attrs={name:key,required:type!=='optional',defaultValue:row?.[key]??(type==='date'?localDate():undefined)};
      return <label key={key}>{label}{options?<select {...attrs}>{options.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>:type==='textarea'?<textarea {...attrs}/>:<input {...attrs} pattern={!type?'.*\\S.*':undefined} type={type==='amount'?'number':['time','date'].includes(type)?type:'text'} min={type==='amount'?'0.01':undefined} step={type==='amount'?'0.01':undefined}/>}</label>;
    })}
    {error&&<p role="alert">{error}</p>}<div className="actions"><button type="button" onClick={close}>Cancel</button><button disabled={busy} className="primary">{busy?'Saving…':'Save '+spec.one}</button></div>
  </form></dialog>;
}
function Attendance({db,change,busy}) {
 const [date,setDate]=useState(localDate),[group,setGroup]=useState('');
 const rows=db.students.filter(s=>!group||s.classId===group);
 return <section className="panel"><div className="filters"><label>Register date<input type="date" value={date} required onChange={e=>e.target.value&&setDate(e.target.value)}/></label><label>Class<select value={group} onChange={e=>setGroup(e.target.value)}><option value="">All classes</option>{db.classes.map(c=><option value={c.id} key={c.id}>{c.title}</option>)}</select></label></div>
 {rows.length?rows.map(s=><div key={s.id} className="lesson"><strong>{s.name}</strong><select aria-label={'Attendance for '+s.name} disabled={busy} value={db.attendance[date]?.[s.id]?.status||''} onChange={e=>change('attendance',{date,studentId:s.id,status:e.target.value},db.attendance[date]?.[s.id]?.revision||0)}>{['','Present','Absent','Excused'].map(v=><option key={v} value={v}>{v||'Unmarked'}</option>)}</select></div>):<p className="empty">Enroll a student in this class to start its attendance register.</p>}</section>;
}
export default function App(){
 const [db,setDb]=useState(null),[page,setPage]=useState(currentPage),[modal,setModal]=useState(null),[error,setError]=useState('');
 const [busy,setBusy]=useState(false),[migrationError,setMigrationError]=useState('');
 const serial=useRef(0),lock=useRef(false);
 const refresh=React.useCallback(async()=>{
   const current=++serial.current;
   const data=await loadAcademy();
   if(current===serial.current) setDb(data);
 },[]);
 useEffect(()=>{
   let active=true;
   async function start(){
     try {await importLegacyRecords();}
     catch {if(active)setMigrationError('Earlier browser records could not all be imported. They are still on this device. Reload to retry.');}
     if(active)refresh().catch(()=>setError('Could not load academy records. Please retry.'));
   }
   start();
   function navigate(){
     const switchPage=()=>{setPage(currentPage());window.scrollTo({top:0,behavior:'instant'});};
     if(document.startViewTransition&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
       document.startViewTransition(()=>flushSync(switchPage));
     } else switchPage();
   }
   function sync(){if(!document.hidden)refresh().catch(()=>setError('Could not refresh academy records.'));}
   window.addEventListener('hashchange',navigate);window.addEventListener('focus',sync);
   const timer=setInterval(sync,30000);
   return ()=>{active=false;clearInterval(timer);window.removeEventListener('hashchange',navigate);window.removeEventListener('focus',sync);};
 },[refresh]);
 async function change(kind,record,revision){
   if(lock.current)return false;
   lock.current=true;setBusy(true);setError('');
   try {
     await storeRecord(kind,record,revision);
     await refresh();return true;
   } catch(err){
     setError(err.message||'The server could not confirm the change.');
     try{await refresh();}catch{}
     return false;
   } finally {lock.current=false;setBusy(false);}
 }
 function edit(kind,row){setError('');setModal({kind,row});}
 if(!db && page==='overview') return <div className="shell page-overview"><AtlasNavigation nav={nav} page={page} db={db}/><main id="main-content" tabIndex="-1"><Viewfinder db={db}/><div className="content" id="academy-day" tabIndex="-1"><p role="status">{error||'Loading academy records…'}</p>{error&&<button onClick={()=>window.location.reload()}>Retry</button>}</div></main></div>;
 if(!db) return <main className="content"><h1>Academy workspace</h1><p role="status">{error||'Loading academy records…'}</p>{error&&<button onClick={()=>window.location.reload()}>Retry</button>}</main>;
 const spec=sections[page];
 const scholars=[...new Set(db.classes.map(r=>r.teacher))];
 const stats=[['students','Students enrolled',db.students.length,Users],['classes','Weekly classes',db.classes.length,CalendarDays],['scholars','Teaching scholars',scholars.length,GraduationCap],['books','Library titles',db.books.length,BookOpen]];
 const group=groups.find(([,ids])=>ids.includes(page))[0];
 return <div className={'shell page-'+page}><AtlasNavigation nav={nav} page={page} db={db}/><main id="main-content" tabIndex="-1">
 {page==='overview'&&<Viewfinder db={db}/>}
 <div className="content" key={page}>{migrationError&&<p role="alert">{migrationError}</p>}{error&&!modal&&<p role="alert">{error}</p>}
 <div id="academy-day" tabIndex="-1"><Masthead page={page} title={pageNames[page]} group={group} db={db}>
 {page==='overview'?<button className="primary" onClick={()=>edit(db.classes.length?'students':'classes')}><Plus size={17}/> {db.classes.length?'Add student':'Add class'}</button>:spec&&<button className="primary" disabled={(page==='fees'&&!db.students.length)||(page==='students'&&!db.classes.length)} onClick={()=>edit(page)}><Plus size={17}/> Add {spec.one}</button>}
 </Masthead></div>
 {page==='overview'?<>
 <div className="stats">{stats.map(([id,label,value,Icon],i)=><a href={'#'+id} key={id}><span className={'statIcon t'+i}><Icon size={20}/></span><b><AnimatedValue value={value}/></b><small>{label}</small></a>)}</div>
 <div className="columns"><WeekInstrument db={db} onEdit={edit}/><section className="panel bulletin"><div className="line"><h2><Bookmark size={20}/> Noticeboard</h2><a href="#notices">View all</a></div>{!db.notices.length&&<p className="empty">No notices yet.</p>}{db.notices.slice(0,3).map(n=><button className="notice" key={n.id} onClick={()=>edit('notices',n)}><span>{n.type} · {n.date}</span><strong>{n.title}</strong></button>)}</section></div></>:<>
 {page==='attendance'?<Attendance db={db} change={change} busy={busy}/>:page==='scholars'?<Faculty db={db} scholars={scholars} onEdit={edit}/>:<React.Suspense fallback={<p role="status">Loading register…</p>}><Ledger key={page} db={db} page={page} onEdit={edit}/></React.Suspense>}</>}
 </div><Colophon/></main>{modal&&<RecordForm {...modal} db={db} busy={busy} error={error} close={()=>{if(!busy)setModal(null);}} save={async record=>{
   if(await change(modal.kind,record,modal.row?.revision||0))setModal(null);
 }}/> }</div>;
}
