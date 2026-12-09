import React, {useEffect, useRef} from 'react';
import {BookOpen, CalendarDays, Clock3, GraduationCap, MapPin, Users} from 'lucide-react';

export function AnimatedValue({value,format=String}){
  const ref=useRef(null);
  useEffect(()=>{
    const node=ref.current;
    if(!window.requestAnimationFrame||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const start=performance.now();
    let frame;
    function paint(now){
      const progress=Math.min(1,(now-start)/650);
      node.textContent=format(progress===1?value:Math.round(value*(1-Math.pow(1-progress,3))));
      if(progress<1) frame=requestAnimationFrame(paint);
    }
    frame=requestAnimationFrame(paint);
    return ()=>cancelAnimationFrame(frame);
  },[value,format]);
  return <><span aria-hidden="true" ref={ref}>{format(value)}</span><span className="sr-only">{format(value)}</span></>;
}

export function Masthead({title,group,page,db,children}){
  const count=page==='scholars'?new Set(db.classes.map(c=>c.teacher)).size:page==='overview'||page==='attendance'?db.students.length:db[page].length;
  const units={overview:'students enrolled',students:'student records',classes:'weekly classes',scholars:'teaching scholars',attendance:'students enrolled',books:'catalogue entries',fees:'fee entries',tasks:'assigned tasks',notices:'notices'};
  const Heading=page==='overview'?'h2':'h1';
  return <section className={'section-intro intro-'+page}><div><span className="section-kicker">{group}</span><Heading>{title}</Heading><p>{count} {units[page]}</p></div>{children}</section>;
}

export function Catalogue({page,rows,db,onEdit}){
  const isBook=page==='books';
  return <div className={'catalogue '+(isBook?'bookcase':'class-grid')}>{rows.map((row,index)=>
    <button className="catalogue-card" key={row.id} onClick={()=>onEdit(page,row)} style={{'--order':Math.min(index,5),'--tone':(index%4)*23+'deg'}} aria-label={'Edit '+row.title}>
      {isBook?<><div className="book-jacket"><span className="book-border"/><BookOpen size={23}/><strong>{row.title}</strong><span>{row.author}</span></div><div className="jacket-caption"><span>{row.subject}</span><small>{row.status}</small></div></>
      :<><div className="class-top"><span><CalendarDays size={15}/>{row.day}</span><time><Clock3 size={14}/>{row.time}</time></div>
        <h2>{row.title}</h2><p><GraduationCap size={16}/>{row.teacher}</p>{row.description&&<small>{row.description}</small>}
        <div className="class-foot"><span><MapPin size={14}/>{row.room}</span><span><Users size={14}/>{db.students.filter(s=>s.classId===row.id).length} students</span></div></>}
    </button>)}</div>;
}
