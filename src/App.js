import {flushSync} from 'react-dom';
import React, { useState, useEffect, useRef } from 'react';
import { BookOpen, LayoutDashboard, Users, CalendarDays, GraduationCap, Library, Megaphone, ClipboardCheck, Wallet, ListChecks, Plus, X, Bookmark, ArrowUpRight } from 'lucide-react';
import { sections, localDate, scholarDirectory, scholarKey } from './academy';
import {feeBalance,paymentMethods} from './recordSchema.mjs';
import { importLegacyRecords, loadAcademy, storeRecord } from './backend';
import Attendance from './Attendance.jsx';
import {NoticeSlip} from './NoticeSlip';
import {useRecordSheet} from './useRecordSheet';
import {useSectionMotion} from './useSectionMotion';
import {cacheGuest} from './guestSession';
import GuestOverview from './GuestOverview';
import {AtlasNavigation,Viewfinder,WeekInstrument} from './StudyAtlas';
import {Faculty,Colophon} from './Editorial';
const Ledger=React.lazy(()=>import('./Ledger').then(m=>({default:m.Ledger})));
import {Masthead,AnimatedValue} from './WorkspaceVisuals';
import './portal.css';
import './editorial.css';
import './atlas.css';
import './workspace.css';
import './register-pages.css';
import './record-form.css';
import './academic-registers.css';
import './guest-registers.css';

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
function BorrowerSelect({db,scholars,row,close}) {
  const byName=(a,b)=>a.name.localeCompare(b.name);
  const classes=new Map(db.classes.map(c=>[c.id,c.title]));
  const students=db.students.map(s=>({ref:'students/'+s.id,name:s.name,detail:classes.get(s.classId)})).sort(byName);
  const faculty=scholars.map(({name,profile})=>({
    ref:profile?'scholars/'+profile.id:'teachers/'+scholarKey(name),name,detail:profile?.subject
  })).sort(byName);
  const choices=[...students,...faculty];
  const matches=choices.filter(person=>person.name===row?.borrower);
  const current=choices.find(person=>person.ref===row?.borrowerRef) || (matches.length===1 && matches[0]);
  const previous=row?.status==='On loan' && row.borrower && !current;
  const empty=!choices.length && !previous;
  const option=person=><option key={person.ref} value={person.ref}>{person.name}{person.detail?' · '+person.detail:''}</option>;
  return <div className="record-wide">
    <label><span>Borrower name</span>
      <select name="borrower" required defaultValue={current?.ref || (previous?'previous':'')}>
        <option value="" disabled>{empty?'No borrowers available':'Select a borrower'}</option>
        {previous&&<option value="previous">{row.borrower} · Current loan</option>}
        {students.length>0&&<optgroup label="Students">{students.map(option)}</optgroup>}
        {faculty.length>0&&<optgroup label="Scholars">{faculty.map(option)}</optgroup>}
      </select>
    </label>
    {empty&&<p className="record-hint">Add a <a href="#students" onClick={close}>student</a> or <a href="#scholars" onClick={close}>scholar</a> before lending a book.</p>}
  </div>;
}

function RecordForm({kind,row,db,scholars,close:onClose,save,busy,error,bookStatus}) {
  const {ref,close,handle,backdrop,markChanged}=useRecordSheet(onClose,busy);
  const [recordId]=useState(()=>row?.id??crypto.randomUUID());
  const spec=sections[kind];
  const [nameError,setNameError]=useState('');
  const [availability,setAvailability]=useState(bookStatus || row?.status || 'Available');
  const [feeStatus,setFeeStatus]=useState(row?.status||'Due');
  const tracked=kind==='fees' && Boolean(row?.payments?.length);
  const paying=kind==='fees' && !tracked && row?.status!=='Paid' && feeStatus==='Paid';
  const loan=kind==='books' && availability==='On loan';
  const statusChange=kind==='books' && row && availability!==row.status;
  const quickLoan=kind==='books' && Boolean(bookStatus);
  const editing=Boolean(row?.id || row?.sourceClassId);
  const heading=quickLoan?(loan?(statusChange?'Lend book':'Edit loan'):(statusChange?'Return book':'Availability')):(editing?'Edit ':'Add ')+spec.one;
  const saveLabel=statusChange?(loan?'Save loan':'Confirm return'):'Save '+spec.one;
  const needsScholar=kind==='classes' && !scholars.length;
  async function submit(e) {
    e.preventDefault();
    if(busy || ref.current.dataset.leaving) return;
    const values=Object.fromEntries([...new FormData(e.currentTarget)].map(([k,v])=>[k,v.trim()]));
    if(paying)values.paymentId=recordId;
    if(quickLoan){
      for(const key of ['title','author','subject']) values[key]=row[key];
    }
    if(spec.fields.some(([key,,type])=>type!=='optional'&&!values[key])) {e.currentTarget.querySelector('input')?.focus();return;}
    if(kind==='classes'){
      values.scholarId=scholars.find(s=>s.name===values.teacher)?.profile?.id;
    }
    if(kind==='books'){
      values.borrowerRef=loan && values.borrower!=='previous'?values.borrower:'';
      values.borrower=loan && !values.borrowerRef?row?.borrower:'';
    }
    if(kind==='scholars' && scholars.some(s=>s.profile && s.profile.id!==recordId && scholarKey(s.name)===scholarKey(values.name))){
      setNameError('This scholar is already in the directory.');
      return;
    }
    if(await save({...row,...values,id:recordId})) close();
  }
  const Icon=nav.find(([id])=>id===kind)[2];
  return <dialog className="record-dialog" data-register={kind} data-mode={editing?'edit':'add'} aria-labelledby="record-dialog-title" ref={ref} onClick={backdrop} onCancel={e=>{e.preventDefault();close();}}>
  <form className="record-form" onSubmit={submit} onChange={()=>{markChanged();setNameError('');}}>
    <div className="record-heading" {...handle}><div><p>{pageNames[kind]}</p><h2 id="record-dialog-title">{heading}</h2></div>
      <span className="record-stamp" aria-hidden="true"><svg className="record-rosette" viewBox="-100 -100 200 200" fill="none" stroke="currentColor" strokeWidth=".65">
        <circle r="64"/><circle r="88" strokeDasharray="2 4"/>
        {Array.from({length:12},(_,i)=><path key={i} transform={`rotate(${30*i})`} d="M0 -96 21 -55 0 -30 -21 -55Z M0 -82 12 -56 0 -44 -12 -56Z"/>)}
      </svg><Icon size={26} strokeWidth={1.4}/></span>
      <button type="button" className="record-close" aria-label="Close" disabled={busy} onClick={close}><X size={19}/></button></div>
    <div className="record-fields">
    {quickLoan&&<div className="record-wide loan-title"><strong>{row.title}</strong><span>{row.author}</span></div>}
    {spec.fields.map(([key,label,type])=>{
      if(kind==='fees' && key==='studentId'){
        const classes=new Map(db.classes.map(course=>[course.id,course.title]));
        return <label className="record-wide" key={key}><span>{label}</span>
          {tracked?<><input type="hidden" name={key} value={row.studentId}/><strong>{db.students.find(s=>s.id===row.studentId)?.name}</strong></>:
            <select name={key} required defaultValue={row?.studentId||''}>
              <option value="" disabled>Select a student</option>
              {[...db.students].sort((a,b)=>a.name.localeCompare(b.name)).map(s=><option key={s.id} value={s.id}>{s.name} · {classes.get(s.classId)}{s.guardian?' · '+s.guardian:''}</option>)}
            </select>}
        </label>;
      }
      if(kind==='fees' && key==='date')return <React.Fragment key={key}>
        <label className="record-wide"><span>Billing month</span>
          <input type="month" name="billingMonth" required pattern="[0-9]{4}-(0[1-9]|1[0-2])" placeholder="YYYY-MM"
            defaultValue={row?.billingMonth||(row?.date||localDate()).slice(0,7)}/>
        </label>
        <label className="record-half"><span>Due date</span><input name="date" type="date" required defaultValue={row?.date||localDate()}/></label>
      </React.Fragment>;
      if(kind==='fees' && key==='status'){
        if(tracked)return <div key={key} className="record-wide record-hint">
          <input type="hidden" name="status" value={row.status}/>
          ₹{(feeBalance(row).paid/100).toLocaleString('en-IN')} received. The ledger calculates the balance from payment history.
        </div>;
        return <React.Fragment key={key}>
          <label className="record-half"><span>Status</span><select name="status" value={feeStatus} onChange={e=>setFeeStatus(e.target.value)}>
            <option>Due</option><option>Paid</option>
          </select></label>
          {paying&&<>
            <label className="record-half"><span>Paid on</span><input name="paymentDate" type="date" required defaultValue={localDate()} max={localDate()}/></label>
            <label className="record-half"><span>Method</span><select name="method" required defaultValue=""><option value="" disabled>Choose method</option>{paymentMethods.map(m=><option key={m}>{m}</option>)}</select></label>
            <label className="record-wide"><span>Reference <small>Optional</small></span><input name="reference" maxLength={100}/></label>
          </>}
        </React.Fragment>;
      }
      if(quickLoan && !['status','borrower'].includes(key)) return null;
      if(kind==='books' && key==='status') return <fieldset key={key} className="record-wide loan-field">
        <legend>{label}</legend>
        <div className="loan-options">{type.map(status=><button key={status} type="button" aria-pressed={availability===status} onClick={()=>{markChanged();setAvailability(status);}}>{status}</button>)}</div>
        <input type="hidden" name="status" value={availability}/>
        {statusChange && !loan && <p className="record-hint">Confirm that {row.borrower||'the borrower'} returned this book.</p>}
      </fieldset>;
      if(key==='borrower') return loan?<BorrowerSelect key={key} db={db} scholars={scholars} row={row} close={close}/>:null;
      if(key==='teacher'){
        const assigned=row && scholars.find(s=>scholarKey(s.name)===scholarKey(row.teacher));
        return <div key={key} className="record-wide">
          <label><span>{label}</span>
            <select name={key} required defaultValue={assigned?.name||''} disabled={needsScholar}>
              <option value="" disabled>{needsScholar?'No scholars available':'Select a scholar'}</option>
              {scholars.map(({name})=><option key={name} value={name}>{name}</option>)}
            </select>
          </label>
          {needsScholar&&<p className="record-hint"><a href="#scholars" onClick={close}>Add a scholar</a> before creating a class.</p>}
        </div>;
      }
      const options=type==='class'?db.classes.map(r=>[r.id,r.title]):type==='student'?db.students.map(r=>[r.id,r.name]):Array.isArray(type)?type.map(x=>[x,x]):null;
      const attrs={name:key,required:type!=='optional',defaultValue:row?.[key]??(type==='date'?localDate():undefined)};
      if(key==='guardianPhone'||key==='enrolledOn') return <label className="record-wide" key={key}>
        <span>{label}<small>Optional</small></span>
        {key==='guardianPhone'?<input {...attrs} type="tel" maxLength={30}/>:<input {...attrs} type="date"/>}
      </label>;
      return <label className={['day','time','amount','date','status','type'].includes(key)?'record-half':'record-wide'} key={key}><span>{label}{type==='optional'&&<small>Optional</small>}</span>{options?<select {...attrs}>{options.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>:type==='textarea'?<textarea {...attrs}/>:<input {...attrs} pattern={!type?'.*\\S.*':undefined} type={type==='amount'?'number':['time','date'].includes(type)?type:'text'} min={type==='amount'?'0.01':undefined} step={type==='amount'?'0.01':undefined}/>}</label>;
    })}
    </div>{(nameError||error)&&<p className="record-error" role="alert">{nameError||error}</p>}<div className="actions record-actions"><button type="button" disabled={busy} onClick={close}>Cancel</button><button disabled={busy||needsScholar} className="primary">{busy?'Saving…':saveLabel}</button></div>
  </form></dialog>;
}
export default function App({authorization,initialData=null,leave}){
 const [db,setDb]=useState(initialData),[page,setPage]=useState(currentPage),[modal,setModal]=useState(null),[error,setError]=useState('');
 const [busy,setBusy]=useState(false),[migrationError,setMigrationError]=useState('');
 const serial=useRef(0),lock=useRef(false);
 const overviewReady=page==='overview' && Boolean(db);
 useSectionMotion('.page-overview :is(.agenda-sheet,.register-folio,.week-instrument,.notice-pocket,.footer-signature)','overview-arrived',overviewReady);
 const refresh=React.useCallback(async()=>{
   const current=++serial.current;
   const data=await loadAcademy(authorization);
   if(current===serial.current){setDb(data);cacheGuest(authorization,data);}
 },[authorization]);
 useEffect(()=>{
   let active=true;
   async function start(){
     let needsRefresh=!initialData || authorization.startsWith('Guest ');
     try {
       if(authorization.startsWith('Basic ') && localStorage.getItem('al-hikmah-academy-v1')){
         needsRefresh=true;
         await importLegacyRecords(authorization);
       }
     }
     catch {if(active)setMigrationError('Earlier browser records could not all be imported. They are still on this device. Reload to retry.');}
     if(active&&needsRefresh)refresh().catch(()=>setError('Could not load academy records. Please retry.'));
   }
   Promise.resolve().then(()=>{if(active)start();});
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
 },[refresh,authorization,initialData]);
 async function change(kind,record,revision){
   if(lock.current)return false;
   lock.current=true;setBusy(true);setError('');
   try {
     await storeRecord(authorization,kind,record,revision);
     await refresh();return true;
   } catch(err){
     setError(err.message||'The server could not confirm the change.');
     try{await refresh();}catch{}
     return false;
   } finally {lock.current=false;setBusy(false);}
 }
 function edit(kind,row,bookStatus){setError('');setModal({kind,row,bookStatus});}
 const Overview=authorization.startsWith('Guest ')?GuestOverview:Viewfinder;
 if(!db && page==='overview') return <div className="shell page-overview"><AtlasNavigation leave={leave} guest={authorization.startsWith('Guest ')} nav={nav} page={page} db={db}/><main id="main-content" tabIndex="-1"><Overview db={db}/><div className="content" id="academy-day" tabIndex="-1"><p role="status">{error||'Loading academy records…'}</p>{error&&<button onClick={()=>{setError('');refresh().catch(()=>setError('Could not load academy records. Please retry.'));}}>Retry</button>}</div></main></div>;
 if(!db) return <main className="content"><h1>Academy workspace</h1><p role="status">{error||'Loading academy records…'}</p>{error&&<button onClick={()=>{setError('');refresh().catch(()=>setError('Could not load academy records. Please retry.'));}}>Retry</button>}</main>;
 const spec=sections[page];
 const scholars=scholarDirectory(db);
 const stats=[['students','Students enrolled',db.students.length,Users],['classes','Weekly classes',db.classes.length,CalendarDays],['scholars','Teaching scholars',scholars.length,GraduationCap],['books','Library titles',db.books.length,BookOpen]];
 const group=groups.find(([,ids])=>ids.includes(page))[0];
 return <div className={'shell page-'+page} data-guest={authorization.startsWith('Guest ') && page!=='overview'?'true':undefined}><AtlasNavigation leave={leave} guest={authorization.startsWith('Guest ')} nav={nav} page={page} db={db}/><main id="main-content" tabIndex="-1">
 {page==='overview'&&<Overview db={db}/>}
 <div className="content" key={page}>{migrationError&&<p role="alert">{migrationError}</p>}{error&&!modal&&<p role="alert">{error}</p>}
 <div id="academy-day" tabIndex="-1">{page==='overview'?<section className="register-folio" aria-labelledby="register-folio-title">
   <div className="folio-cover"><span className="folio-emblem" aria-hidden="true"><BookOpen size={24}/></span>
     <h2 id="register-folio-title">Academy <em>overview</em></h2>
   </div>
   <div className="folio-directory">{stats.map(([id,label,value,Icon])=><a href={'#'+id} className={'folio-row folio-'+id} key={id}>
     <span className="folio-tab" aria-hidden="true"><Icon size={18}/></span><span>{label}</span><b><AnimatedValue value={value}/></b><ArrowUpRight size={16} aria-hidden="true"/>
   </a>)}</div>
 </section>:<Masthead page={page} title={pageNames[page]} group={group} db={db}>
 {spec&&<button className="primary" disabled={(page==='fees'&&!db.students.length)||(page==='students'&&!db.classes.length)} onClick={()=>edit(page)}><Plus size={17}/> Add {spec.one}</button>}
 </Masthead>}</div>
 {page==='overview'?<>
 <div className="columns"><WeekInstrument db={db} onEdit={edit}/><section className="notice-pocket"><div className="pocket-head"><h2><Bookmark size={20}/> Noticeboard</h2><a href="#notices">View all <ArrowUpRight size={15}/></a></div>{!db.notices.length&&<p className="empty">No notices yet.</p>}{db.notices.slice(0,3).map(n=><NoticeSlip key={n.id} row={n} compact onEdit={edit}/>)}</section></div></>:<>
 {page==='attendance'?<Attendance db={db} change={change} busy={busy} error={error}/>:page==='scholars'?<Faculty db={db} scholars={scholars} onEdit={edit}/>:<React.Suspense fallback={<p role="status">Loading register…</p>}><Ledger key={page} db={db} page={page} onEdit={edit} change={change} busy={busy} error={error}/></React.Suspense>}</>}
 </div><Colophon/></main>{modal&&<RecordForm {...modal} db={db} scholars={scholars} busy={busy} error={error} close={()=>setModal(null)}
   save={record=>change(modal.kind,record,modal.row?.revision||0)}/> }</div>;
}
