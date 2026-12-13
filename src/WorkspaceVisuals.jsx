import {scholarDirectory} from './academy';
import React, {useEffect, useRef} from 'react';
import {steerSurface,releaseSurface} from './useSectionMotion';
import {BookOpen, CalendarDays, Clock3, GraduationCap, MapPin, Users, Wallet, ListChecks, Megaphone, ClipboardCheck} from 'lucide-react';

export function AnimatedValue({value,format=String}){
  const ref=useRef(null);
  useEffect(()=>{
    const node=ref.current;
    if(!window.requestAnimationFrame||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if(!window.IntersectionObserver)return;
    let start;
    let frame;
    function paint(now){
      if(document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches){node.textContent=format(value);return;}
      const progress=Math.min(1,(now-start)/650);
      node.textContent=format(progress===1?value:Math.round(value*(1-Math.pow(1-progress,3))));
      if(progress<1) frame=requestAnimationFrame(paint);
    }
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting && start===undefined){
        start=performance.now();
        frame=requestAnimationFrame(paint);
      } else if(!entry.isIntersecting && start!==undefined){
        cancelAnimationFrame(frame);
        node.textContent=format(value);
        observer.disconnect();
      }
    });
    observer.observe(node);
    return ()=>{observer.disconnect();cancelAnimationFrame(frame);};
  },[value,format]);
  return <><span aria-hidden="true" ref={ref}>{format(value)}</span><span className="sr-only">{format(value)}</span></>;
}

export function Masthead({title,group,page,db,children}){
  const count=page==='scholars'?scholarDirectory(db).length:page==='overview'||page==='attendance'?db.students.length:db[page].length;
  const units={overview:'students enrolled',students:'student records',classes:'weekly classes',scholars:'teaching scholars',attendance:'students enrolled',books:'catalogue entries',fees:'fee entries',tasks:'assigned tasks',notices:'notices'};
  const CoverIcon={scholars:GraduationCap,fees:Wallet,tasks:ListChecks,books:BookOpen,notices:Megaphone,attendance:ClipboardCheck}[page];
  if(page==='students'){
    const enrolledClasses=new Set(db.students.map(person=>person.classId).filter(Boolean)).size;
    return <section className="section-intro intro-students roster-cover">
      <div><span className="section-kicker">Enrollment</span><h1>Student <i>register</i></h1>{children}</div>
      <div className="roster-tally"><strong>{count}</strong><span>{count===1?'student enrolled':'students enrolled'}</span><small>{enrolledClasses} {enrolledClasses===1?'class represented':'classes represented'}</small></div>
    </section>;
  }
  const Heading=page==='overview'?'h2':'h1';
  return <section className={'section-intro intro-'+page}>{CoverIcon&&<span className="register-insignia" aria-hidden="true"><CoverIcon size={44} strokeWidth={1}/></span>}<div><span className="section-kicker">{group}</span><Heading>{title}</Heading><p>{count} {units[page]}</p></div>{children}</section>;
}

export function Catalogue({page,rows,db,onEdit}){
  const isBook=page==='books';
  return <div className={'catalogue '+(isBook?'bookcase':'class-grid')}>{rows.map((row,index)=>
    isBook?<article key={row.id} className="catalogue-card" style={{'--order':Math.min(index,5),'--tone':(index%4)*23+'deg'}}>
      <button className="book-edit" onClick={()=>onEdit(page,row)} aria-label={'Edit '+row.title}>
        <div className="book-jacket"><span className="book-border"/><BookOpen size={23}/><strong>{row.title}</strong><span>{row.author}</span></div>
        <div className="jacket-caption">
          <strong className="shelf-title">{row.title}</strong>
          <span className="shelf-meta"><span className="shelf-author">{row.author}</span>{row.subject}</span>
        </div>
      </button>
      <div className="loan-options" role="group" aria-label={'Availability of '+row.title}>
        {['Available','On loan'].map(status=><button key={status} type="button" aria-pressed={row.status===status}
          onClick={()=>onEdit(page,row,status)}>{status}</button>)}
      </div>
      {row.status==='On loan'&&<p className="loan-holder"><Users size={15} aria-hidden="true"/>{row.borrower||'Borrower not recorded'}</p>}
    </article>:
    <button className="catalogue-card" key={row.id} onClick={()=>onEdit(page,row)} onPointerMove={steerSurface} onPointerLeave={releaseSurface} style={{'--order':Math.min(index,5)}} aria-label={'Edit '+row.title}>
        <div className="class-top"><span><CalendarDays size={15}/>{row.day}</span><time><Clock3 size={14}/>{row.time}</time></div>
        <h2>{row.title}</h2><p><GraduationCap size={16}/>{row.teacher}</p>{row.description&&<small>{row.description}</small>}
        <div className="class-foot"><span><MapPin size={14}/>{row.room}</span><span><Users size={14}/>{db.students.filter(s=>s.classId===row.id).length} students</span></div>
    </button>)}</div>;
}
