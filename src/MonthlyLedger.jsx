import React,{useLayoutEffect,useMemo,useRef,useState} from 'react';
import {ChevronRight,Download,Search,X} from 'lucide-react';
import {monthlyAccounts,monthlyCsv,feeTotals,monthLabel,pendingCount} from './feeReport.mjs';
import './monthly-ledger.css';

const short=new Intl.DateTimeFormat('en-GB',{month:'short'});
const monthDate=key=>new Date(key+'-01T12:00:00');
const monthName=key=>short.format(monthDate(key));
const tests={
  'All':()=>true,'Pending':a=>a.due>0,'2+ months':a=>a.pending.length>=2,
  'Overdue':a=>a.overdue>0,'Paid':a=>a.total>0&&!a.due,'No fee':a=>!a.total
};
const yearMonths=year=>Array.from({length:12},(_,i)=>year+'-'+String(i+1).padStart(2,'0'));
const state=bill=>!bill?'No fee':!bill.due?'Paid':bill.paid?'Partial':bill.overdue?'Overdue':'Due';

function Register({accounts,months,today,open,focusMonth,money}){
  const grid=useRef(null);
  const current=today.slice(0,7);
  const last=months.at(-1);
  useLayoutEffect(()=>{
    const node=grid.current;
    const heading=node.querySelector('[aria-current="date"]');
    node.scrollLeft=heading?heading.offsetLeft+heading.offsetWidth-node.clientWidth+node.querySelector('.mf-balance').offsetWidth:node.scrollWidth;
  },[current,last,months.length]);
  const dueByMonth=months.map(month=>accounts.reduce((sum,a)=>sum+(a.months.get(month)?.due||0),0));
  return <>
    <div className="mf-grid" role="region" tabIndex="0" aria-label="Monthly fees by student" ref={grid}>
      <table>
        <thead><tr><th scope="col" className="mf-student">Student</th>
          {months.map(month=><th scope="col" key={month} aria-current={month===current?'date':undefined}>
            <button type="button" onClick={()=>focusMonth(month)} aria-label={'View '+monthLabel(month)}>{monthName(month)}<small>{month.slice(0,4)}</small></button>
          </th>)}
          <th scope="col" className="mf-balance">Balance</th>
        </tr></thead>
        <tbody>{accounts.map(account=>{
          const {student,course,due,pending}=account;
          return <tr key={student.id}>
            <th scope="row" className="mf-student"><button onClick={()=>open(account)}><strong>{student.name}</strong><small>{course}</small></button></th>
            {months.map(month=>{
              const bill=account.months.get(month);
              const label=state(bill);
              const detail=bill?money(bill.due||bill.paid)+(bill.due?' left':' paid'):'Add fee';
              const description=student.name+' · '+monthLabel(month)+' · '+detail;
              return <td key={month}><button type="button" data-bill={label} onClick={()=>open(account,month)}
                aria-label={description} title={description}>
                {bill?<><b>{money(bill.due||bill.paid)}{label==='Partial'?' left':''}</b><small>{label}</small></>:'—'}
              </button></td>;
            })}
            <td className="mf-balance"><button onClick={()=>open(account)}><b>{money(due)}</b><small>{due?pendingCount(pending.length):account.total?'Paid in full':'No fee'}</small></button></td>
          </tr>;
        })}</tbody>
        <tfoot><tr><th scope="row" className="mf-student">Outstanding</th>
          {months.map((month,i)=><td key={month}>{money(dueByMonth[i])}</td>)}
          <td className="mf-balance">{money(dueByMonth.reduce((a,b)=>a+b,0))}</td>
        </tr></tfoot>
      </table>
    </div>
    <div className="mf-cards">
      {accounts.map(account=><article key={account.student.id}>
        <button className="mf-card" onClick={()=>open(account)}>
          <span><strong>{account.student.name}</strong><small>{account.course}</small></span>
          <span><b>{money(account.due)}</b><small>{account.due?pendingCount(account.pending.length):account.total?'Paid in full':'No fee'}</small></span><ChevronRight size={15}/>
        </button>
        {account.due>0&&<div className="mf-chips">{account.pending.map(month=>{
          const bill=account.months.get(month);
          return <button key={month} data-bill={state(bill)} onClick={()=>open(account,month)}>
            {monthName(month)} ’{month.slice(2,4)} · {money(bill.due)}{bill.paid?' partial':''}
          </button>;
        })}</div>}
      </article>)}
    </div>
  </>;
}

export function MonthlyLedger({db,rows,today,money,onOpen,onEdit,download}){
  const [query,setQuery]=useState('');
  const [group,setGroup]=useState('');
  const [scope,setScope]=useState('');
  const [status,setStatus]=useState('All');
  const accounts=useMemo(()=>monthlyAccounts(db,rows,scope),[db,rows,scope]);
  const current=today.slice(0,7);
  const activeMonths=[...new Set([current,...rows.map(r=>r.month)])].sort();
  const years=[...new Set(activeMonths.map(m=>m.slice(0,4)))].reverse();
  const months=!scope?activeMonths:scope.length===4?yearMonths(scope):[scope];
  const search=query.trim().toLowerCase();
  const matched=accounts.filter(({student,course})=>(!group||student.classId===group)&&(!search||
    [student.name,course,student.guardian].some(text=>text?.toLowerCase().includes(search))));
  const visible=matched.filter(tests[status]);
  const totals=feeTotals(visible.flatMap(a=>a.rows));
  const debtors=visible.filter(a=>a.due).length;
  const period=scope.length===7?monthLabel(scope):scope||'All months';
  function open(account,month){
    const key=month||(scope.length===7?scope:'');
    const first=key?account.months.get(key)?.charges[0]:account.rows[0];
    if(!first){
      const billingMonth=key||(scope && !current.startsWith(scope)?scope+'-01':current);
      onEdit('fees',{studentId:account.student.id,billingMonth,date:billingMonth===current?today:billingMonth+'-01'});
      return;
    }
    onOpen({row:first,view:'account',scope:key||scope});
  }
  function focusMonth(key){setScope(key);setStatus('All');}
  function reset(){setQuery('');setGroup('');focusMonth('');}
  return <div className="monthly-fees">
    <div className="fee-tools">
      <label className="register-search"><Search size={16}/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} aria-label="Search students" placeholder="Student or guardian"/>
        {query&&<button type="button" aria-label="Clear search" onClick={()=>setQuery('')}><X size={14}/></button>}
      </label>
      <select aria-label="Filter by class" value={group} onChange={e=>setGroup(e.target.value)}><option value="">All classes</option>
        {[...db.classes].sort((a,b)=>a.title.localeCompare(b.title)).map(c=><option key={c.id} value={c.id}>{c.title}</option>)}
      </select>
      <select aria-label="Billing period" value={scope} onChange={e=>focusMonth(e.target.value)}>
        <option value="">All months</option>
        {years.map(year=><optgroup label={year} key={year}><option value={year}>Full year {year}</option>
          {yearMonths(year).reverse().map(month=><option key={month} value={month}>{monthLabel(month)}</option>)}
        </optgroup>)}
      </select>
      <button className="fee-export" type="button" disabled={!visible.length} aria-label="Export monthly balances as CSV"
        onClick={()=>download(monthlyCsv(visible),today)}><Download size={16}/> CSV</button>
    </div>
    <div className="mf-totals" aria-label="Monthly ledger totals">
      <div><span>Balance due</span><strong>{money(totals.due)}</strong><small>{debtors} {debtors===1?'student':'students'} pending</small></div>
      <div><span>Overdue</span><strong>{money(totals.overdue)}</strong></div>
      <div><span>Collected</span><strong>{money(totals.paid)}</strong></div>
      <div><span>Assessed</span><strong>{money(totals.total)}</strong></div>
    </div>
    <div className="fee-filters" role="group" aria-label="Filter students by balance">
      {Object.entries(tests).map(([label,test])=><button key={label} aria-pressed={status===label} onClick={()=>setStatus(label)}>{label}<b>{matched.filter(test).length}</b></button>)}
    </div>
    <div className="mf-caption"><strong>{period} · {visible.length} {visible.length===1?'student':'students'}</strong>
      <span className="mf-grid-note">Select a student for details or a dash to add a fee.</span>
      <span className="mf-phone-note">Tap a name for details.</span>
    </div>
    {visible.length?<Register {...{accounts:visible,months,today,open,focusMonth,money}}/>:
      <div className="empty">{db.students.length?<><p>No students match these filters.</p><button onClick={reset}>Clear filters</button></>:'Enroll a student before recording a fee.'}</div>}
  </div>;
}
