import React,{useMemo,useState} from 'react';
import {ChevronLeft,ChevronRight,Download,Pencil,Plus,Search,X} from 'lucide-react';
import {localDate} from './academy';
import {paymentMethods,toPaise} from './recordSchema.mjs';
import {monthRange} from './attendance.mjs';
import {feeFilters,feeTotals,filterFees,ledgerCsv,ledgerRows,monthSummary,monthLabel,pendingCount} from './feeReport.mjs';
import {MonthlyLedger} from './MonthlyLedger';
import {useRecordSheet} from './useRecordSheet';
import './fee-ledger.css';

const currency=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2});
const money=paise=>currency.format(paise/100);
const calendar=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric'});
const prettyDate=date=>calendar.format(new Date(date+'T12:00:00'));
const periods=['All dates','This month','Last month','Custom range'];

function download(csv,today){
  const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;
  link.download='fee-ledger-'+today+'.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function FeeSummary({rows}){
  const {total,paid,due,overdue}=feeTotals(rows);
  const percent=total?Math.round(paid/total*100):0;
  const count=new Set(rows.map(r=>r.fee.studentId)).size;
  return <section className="account-summary fee-statement" aria-label="Filtered fee totals">
    <div className="fee-balance">
      <div className="collection-ring" style={{'--collected':percent+'%'}} aria-label={'Collection rate '+percent+'%'}><b aria-hidden="true">{percent}<em>%</em></b></div>
      <div><span>Total assessed</span><strong>{money(total)}</strong><small>{rows.length} {rows.length===1?'fee':'fees'} · {count} {count===1?'student':'students'}</small></div>
    </div>
    <div className="fee-collected"><span>Collected</span><strong>{money(paid)}</strong><small>{rows.filter(r=>!r.due).length} paid in full</small></div>
    <div className="fee-outstanding"><span>Outstanding</span><strong>{money(due)}</strong><small>{money(overdue)} overdue</small></div>
    <div className="statement-track" aria-hidden="true"><i style={{width:percent+'%'}}/></div>
  </section>;
}

function FeeStatus({row}){
  const status=!row.due?'Paid':row.paid?'Partial':'Due';
  return <span className="fee-tag" data-state={row.overdue?'Overdue':status}>{row.overdue?(row.paid?'Partial · overdue':'Overdue'):status}</span>;
}

function Balances({row}){
  return <div className="fee-balances">
    <span>Assessed<b>{money(row.total)}</b></span>
    <span>Received<b>{money(row.paid)}</b></span>
    <span>Balance<b>{money(row.due)}</b></span>
  </div>;
}

function StudentAccount({rows,select,scope,showAll}){
  const account=monthSummary(rows.filter(row=>row.month.startsWith(scope)));
  const [pendingOnly,setPendingOnly]=useState(false);
  const months=[...account.months.values()].filter(m=>!pendingOnly||m.due)
    .sort((a,b)=>Number(Boolean(b.due))-Number(Boolean(a.due))||b.month.localeCompare(a.month));
  return <>
    {scope&&<div className="mf-scope"><strong>{scope.length===7?monthLabel(scope):scope}</strong><button type="button" onClick={showAll}>All months</button></div>}
    <Balances row={account}/>
    <div className="mf-scope"><div><h3>{pendingCount(account.pending.length)}</h3>
      {account.overdue>0&&<small>{money(account.overdue)} overdue</small>}</div>
      {account.months.size>1&&<button type="button" aria-pressed={pendingOnly} onClick={()=>setPendingOnly(!pendingOnly)}>{pendingOnly?'Show all':'Pending only'}</button>}
    </div>
    {months.length===0&&<p>{pendingOnly?'No pending months.':'No charges for this period.'}</p>}
    {months.map(month=><section className="mf-detail" key={month.month}>
      <div><strong>{monthLabel(month.month)}</strong><b>{month.due?money(month.due)+' left':'Paid in full'}</b>
        <small>{money(month.total)} charged · {money(month.paid)} paid</small></div>
      {month.charges.map(row=><div className="mf-charge" key={row.fee.id}>
        <button type="button" className="account-fee" onClick={()=>select(row,'history')}>
          <span><strong>{row.fee.title}</strong><small>Due {prettyDate(row.fee.date)} · {money(row.total)}</small></span>
          <span>{row.due>0&&<strong>{money(row.due)} left</strong>}<FeeStatus row={row}/></span><ChevronRight size={16}/>
        </button>
        {row.due>0&&<button type="button" className="mf-collect" onClick={()=>select(row,'pay')}>Collect</button>}
      </div>)}
    </section>)}
  </>;
}

function PaymentHistory({row,begin}){
  const {fee}=row;
  return <>
    <Balances row={row}/>
    <h3>Payment history</h3>
    {fee.payments?.length?[...fee.payments].reverse().map(p=>
      <div className="payment-line" key={p.id}>
        <div><strong>{money(toPaise(p.amount))} · {p.method}</strong><small>{prettyDate(p.date)}{p.reference?' · '+p.reference:''}</small>
          {p.voidReason&&<small className="void-note">Voided · {p.voidReason}</small>}
        </div>
        {!p.voidReason&&<button type="button" onClick={()=>begin(p)}>Void</button>}
      </div>):<p>{row.due?'No payments recorded.':'Marked paid. No transaction details were saved.'}</p>}
  </>;
}

function FeeSheet({rows,initial,onClose,onEdit,change,busy,error}){
  const {ref,close,handle,backdrop,markChanged}=useRecordSheet(onClose,busy);
  const [id,setId]=useState(initial.row.fee.id);
  const [view,setView]=useState(initial.view);
  const [scope,setScope]=useState(initial.scope||'');
  const [draft,setDraft]=useState(()=>({id:crypto.randomUUID(),revision:initial.row.fee.revision}));
  const [amount,setAmount]=useState((initial.row.due/100).toFixed(2));
  const [failed,setFailed]=useState(false);
  const row=rows.find(r=>r.fee.id===id);
  const {fee,student,name,course}=row;
  const account=view==='account',pay=view==='pay',voiding=view==='void';
  const writing=pay||voiding;
  const stale=writing && draft.revision!==fee.revision;
  const left=row.due-toPaise(amount);
  function navigate(next){
    setFailed(false);
    setView(next);
  }
  function begin(payment){
    setDraft({id:crypto.randomUUID(),revision:fee.revision,payment});
    setAmount((row.due/100).toFixed(2));
    navigate(payment?'void':'pay');
  }
  function choose(item,next){
    setId(item.fee.id);
    setDraft({id:crypto.randomUUID(),revision:item.fee.revision});
    setAmount((item.due/100).toFixed(2));
    navigate(next);
  }
  async function submit(e){
    e.preventDefault();
    if(!writing||busy||stale||ref.current.dataset.leaving)return;
    const values=Object.fromEntries(new FormData(e.currentTarget));
    const paymentId=voiding?draft.payment.id:draft.id;
    if(await change(voiding?'voidPayment':'recordPayment',{id,paymentId,...values},draft.revision))navigate('history');
    else setFailed(true);
  }
  const heading=account?'Student balance':pay?'Record payment':voiding?'Void payment':'Fee details';
  return <dialog ref={ref} className="record-dialog fee-sheet" aria-labelledby="fee-sheet-heading"
    onClick={backdrop} onCancel={e=>{e.preventDefault();close();}}>
    <form className="record-form" onSubmit={submit} onChange={markChanged}>
      <div className="record-heading" {...handle}>
        <div><p>Fee ledger</p><h2 id="fee-sheet-heading">{heading}</h2></div>
        <button className="record-close" type="button" aria-label="Close" disabled={busy} onClick={close}><X size={18}/></button>
      </div>
      <div className="record-fields" key={view}>
        <div className="record-wide fee-identity">
          <strong>{name}</strong><small>{course}{student?.guardian?' · Guardian '+student.guardian:''}</small>
          {!account&&<div><span>{fee.title} · {monthLabel(row.month)}<small>Due {prettyDate(fee.date)}</small></span><FeeStatus row={row}/></div>}
        </div>
        {account?<div className="record-wide"><StudentAccount rows={rows.filter(r=>r.fee.studentId===fee.studentId)} select={choose} scope={scope} showAll={()=>setScope('')}/></div>:
          pay?<>
            <div className="record-wide fee-remains"><span>Outstanding <b>{money(row.due)}</b></span>
              <span>After payment <b>{left>=0?money(left):'—'}</b></span></div>
            <label className="record-wide"><span>Amount received (INR)</span>
              <input name="amount" required type="number" inputMode="decimal" min="0.01" max={(row.due/100).toFixed(2)} step="0.01" value={amount} onChange={e=>setAmount(e.target.value)}/>
            </label>
            <label><span>Received on</span><input type="date" name="date" required defaultValue={localDate()} max={localDate()}/></label>
            <label><span>Method</span><select name="method" required defaultValue=""><option value="" disabled>Choose</option>{paymentMethods.map(v=><option key={v}>{v}</option>)}</select></label>
            <label className="record-wide"><span>Reference <small>Optional</small></span><input name="reference" placeholder="Receipt or transaction number" maxLength={100}/></label>
          </>:voiding?<>
            <p className="record-wide">Voiding the {money(toPaise(draft.payment.amount))} {draft.payment.method} payment from {prettyDate(draft.payment.date)} restores that amount to the balance. No money will be transferred.</p>
            <label className="record-wide"><span>Reason for correction</span><input name="reason" required pattern=".*\S.*" maxLength={160}/></label>
          </>:<div className="record-wide"><PaymentHistory row={row} begin={begin}/></div>}
      </div>
      {(stale||failed)&&<p className="record-error" role="alert">{stale?'The fee changed. Go back to review the updated balance.':error}</p>}
      <div className="actions record-actions">
        {writing?<><button type="button" disabled={busy} onClick={()=>navigate('history')}>Back</button>
          <button className="primary" disabled={busy||stale}>{busy?'Saving…':voiding?'Confirm void':'Save payment'}</button></>:
          account?<button type="button" className="primary" onClick={()=>onEdit('fees',{studentId:fee.studentId,billingMonth:scope.length===7?scope:undefined})}><Plus size={15}/> Add fee</button>:
          <><button type="button" onClick={()=>navigate('account')}><ChevronLeft size={15}/> {scope?'Back':'All fees'}</button>
            <button type="button" onClick={()=>onEdit('fees',fee)}>Edit fee</button>
            {row.due>0&&<button type="button" className="primary" onClick={()=>begin()}>Collect</button>}</>}
      </div>
    </form>
  </dialog>;
}

export function FeeLedger({db,onEdit,change,busy,error}){
  const today=localDate();
  const [monthly,setMonthly]=useState(true);
  const [group,setGroup]=useState('');
  const [query,setQuery]=useState('');
  const [status,setStatus]=useState('All');
  const [period,setPeriod]=useState('All dates');
  const [custom,setCustom]=useState(()=>monthRange(today));
  const [sheet,setSheet]=useState(null);
  const rows=useMemo(()=>ledgerRows(db,today),[db,today]);
  const range=period==='Custom range'?custom:period==='All dates'?{}:monthRange(today,period==='Last month'?-1:0);
  const invalid=period==='Custom range'&&(!range.start||!range.end||range.start>range.end);
  const matched=invalid?[]:filterFees(rows,{query,group,...range});
  const visible=matched.filter(feeFilters[status]);
  function reset(){setQuery('');setGroup('');setStatus('All');setPeriod('All dates');}
  return <section className="fee-ledger" aria-label="Student fees">
    <div className="fee-mode" role="group" aria-label="Ledger view">
      <button aria-pressed={monthly} onClick={()=>setMonthly(true)}>Monthly register</button>
      <button aria-pressed={!monthly} onClick={()=>setMonthly(false)}>Fee entries</button>
    </div>
    {monthly?<MonthlyLedger {...{db,rows,today,money,onEdit,download}} onOpen={setSheet}/>:<>
    <div className="fee-tools">
      <label className="register-search"><Search size={16}/><input type="search" aria-label="Search fees" placeholder="Student, fee or reference" value={query} onChange={e=>setQuery(e.target.value)}/>
        {query&&<button type="button" aria-label="Clear search" onClick={()=>setQuery('')}><X size={15}/></button>}
      </label>
      <select aria-label="Filter by class" value={group} onChange={e=>setGroup(e.target.value)}>
        <option value="">All classes</option>
        {[...db.classes].sort((a,b)=>a.title.localeCompare(b.title)).map(c=><option value={c.id} key={c.id}>{c.title}</option>)}
      </select>
      <label className="fee-period">Due date<select value={period} onChange={e=>setPeriod(e.target.value)}>{periods.map(p=><option key={p}>{p}</option>)}</select></label>
      <button type="button" className="fee-export" disabled={!visible.length} onClick={()=>download(ledgerCsv(visible),today)} aria-label="Export filtered fees as CSV"><Download size={16}/> CSV</button>
    </div>
    {period==='Custom range'&&<div className="fee-dates">
      <label>From<input type="date" value={custom.start} onChange={e=>setCustom({...custom,start:e.target.value})}/></label>
      <label>To<input type="date" value={custom.end} onChange={e=>setCustom({...custom,end:e.target.value})}/></label>
    </div>}
    <FeeSummary rows={visible}/>
    <div className="fee-filters" role="group" aria-label="Fee status">
      {Object.entries(feeFilters).map(([label,test])=><button key={label} aria-pressed={status===label} onClick={()=>setStatus(label)}>{label}<b>{matched.filter(test).length}</b></button>)}
    </div>
    {invalid?<p className="empty" role="alert">Choose both dates with the end date on or after the start date.</p>:
      !visible.length?<div className="empty">{rows.length?<><p>No fees match these filters.</p><button onClick={reset}>Clear filters</button></>:db.students.length?'Add a fee to start the ledger.':'Enroll a student before recording a fee.'}</div>:
      <div className="fee-lines">
        <div className="fee-labels" aria-hidden="true"><span>Student</span><span>Fee / due date</span><span>Assessed</span><span>Balance</span><span>Status</span></div>
        {visible.map(row=>{
          const {fee,name,course,total,paid,due}=row;
          const open=view=>setSheet({view,row});
          return <article key={fee.id} className="fee-line">
            <button className="fee-name" onClick={()=>open('account')} aria-label={'All fees for '+name}><strong>{name}</strong><small>{course}</small></button>
            <button className="fee-title" onClick={()=>open('history')} aria-label={'View '+fee.title+' for '+name}><span>{fee.title} · {monthLabel(row.month)}</span><small>Due {prettyDate(fee.date)}</small></button>
            <span className="fee-assessed">{money(total)}</span>
            <div className="fee-amount"><strong>{money(due)}<span> left</span></strong>{paid>0&&<small>{money(paid)} paid</small>}</div>
            <FeeStatus row={row}/>
            <div className="fee-buttons">
              <button className="fee-action" data-collect={due>0} aria-label={(due?'Collect payment from ':'View payments for ')+name} onClick={()=>open(due?'pay':'history')}>{due?'Collect':'Details'}</button>
              <button className="fee-edit" aria-label={'Edit '+fee.title+' for '+name} onClick={()=>onEdit('fees',fee)}><Pencil size={15}/></button>
            </div>
          </article>;
        })}
      </div>}</>}
    {sheet&&<FeeSheet {...{rows,onEdit,change,busy,error}} initial={sheet} onClose={()=>setSheet(null)}/>}
  </section>;
}
