import React, {useEffect,useRef,useState} from 'react';
import {ArrowDown, BookOpen, ChevronLeft, ChevronRight, LogOut, Menu, MoreHorizontal, User, X} from 'lucide-react';
import {days,scholarDirectory} from './academy';

const lenses=[
 {key:'classes',label:'Programs',description:'Qur’an recitation, Arabic and Islamic studies.',action:'Explore programs'},
 {key:'scholars',label:'Faculty',description:'The scholars behind the weekly teaching circles.',action:'Meet the scholars'},
 {key:'books',label:'Library',description:'The texts in the academy’s reading collection.',action:'Browse the library'}
];
const unit={overview:'students enrolled',classes:'weekly classes',students:'students enrolled',scholars:'teaching scholars',books:'catalogue entries',fees:'fee entries',notices:'published notices',tasks:'assigned tasks',attendance:'students on the register'};
function quantity(db,id){
 if(!db)return null;
 if(id==='scholars')return scholarDirectory(db).length;
 return (['overview','attendance'].includes(id)?db.students:db[id]).length;
}
function Mark(){return <span className="atlas-mark" aria-hidden="true"><BookOpen size={20} strokeWidth={1.5}/></span>}

const shortcuts=new Set(['overview','students','attendance','fees']);

export function AtlasNavigation({nav,page,db,leave,guest}){
 const dialog=useRef(null);
 const [expanded,setExpanded]=useState(false);
 const [preview,setPreview]=useState(page);
 const current=nav.find(([id])=>id===preview);
 const amount=quantity(db,preview);
 function openIndex(){
   setPreview(page);
   dialog.current.showModal();
   setExpanded(true);
 }
 function closeIndex(){
   dialog.current.close();
 }
 function dismissBackdrop(event){
   if(event.target!==dialog.current)return;
   const bounds=dialog.current.getBoundingClientRect();
   if(event.clientY<bounds.top || event.clientX<bounds.left || event.clientX>bounds.right) closeIndex();
 }
 function visit(id){
   closeIndex();
   if(page===id) window.scrollTo({top:0,behavior:'instant'});
 }
 useEffect(()=>{
   const node=dialog.current;
   const breakpoint=window.matchMedia('(max-width:760px), (max-width:960px) and (max-height:480px) and (pointer:coarse)');
   const dismiss=()=>node.close();
   breakpoint.addEventListener('change',dismiss);
   window.addEventListener('hashchange',dismiss);
   return ()=>{
     breakpoint.removeEventListener('change',dismiss);
     window.removeEventListener('hashchange',dismiss);
   };
 },[]);
 return <>
   <a className="skip-link" href="#main-content" onClick={e=>{e.preventDefault();document.getElementById('main-content')?.focus()}}>Skip to content</a>
   <div className="atlas-bar">
     <a href="#overview" className="atlas-brand"><Mark/>Al-Hikmah <em>Darasgah</em></a>
     <div className="atlas-shortcuts">{lenses.map(l=><a href={'#'+l.key} key={l.key} aria-current={l.key===page?'page':undefined}>{l.label}</a>)}</div>
     <button className="index-toggle" onClick={openIndex} aria-haspopup="dialog" aria-controls="academy-index" aria-expanded={expanded}><Menu size={17}/> Menu</button>
     <span className="phone-session"><User size={14} aria-hidden="true"/>{guest?'Guest':'Staff'}</span>
   </div>
   <nav className="phone-nav" aria-label="Workspace shortcuts">
     {nav.filter(([id])=>shortcuts.has(id)).map(([id,label,Icon])=>
       <a key={id} href={'#'+id} aria-current={page===id?'page':undefined} onClick={()=>visit(id)}>
         <span><Icon size={20} aria-hidden="true"/></span>{label}
       </a>)}
     <button type="button" aria-haspopup="dialog" aria-controls="academy-index" aria-expanded={expanded}
       data-active={!shortcuts.has(page)} onClick={openIndex}>
       <span><MoreHorizontal size={22} aria-hidden="true"/></span>More
     </button>
   </nav>
   <dialog className="site-index atlas-index" id="academy-index" ref={dialog} aria-labelledby="atlas-index-heading"
     onClose={()=>setExpanded(false)} onClick={dismissBackdrop}>
     <div className="index-heading">
       <h2 id="atlas-index-heading"><span className="desktop-index-title">Academy index</span><span className="phone-index-title">More</span></h2>
       <button aria-label="Close menu" onClick={closeIndex}><X/></button>
     </div>
     <div className="index-layout">
       <div className="index-proof" aria-hidden="true"><Mark/><div key={preview}><strong>{amount??'—'}</strong><span>{unit[preview]}</span></div><p>{current?.[1]}</p></div>
       <nav aria-label="Academy pages">{nav.map(([id,label,Icon])=>
         <a href={'#'+id} key={id} data-shortcut={shortcuts.has(id)}
           onFocus={()=>setPreview(id)} onMouseEnter={()=>setPreview(id)} onClick={()=>visit(id)} aria-current={id===page?'page':undefined}>
           <span className="phone-index-icon" aria-hidden="true"><Icon size={19}/></span>{label}
           <ChevronRight className="phone-chevron" size={17} aria-hidden="true"/>
         </a>)}
       </nav>
     </div>
     <button className="exit-session" onClick={leave}><LogOut className="phone-exit-icon" size={17} aria-hidden="true"/>{guest?'Leave guest workspace':'Sign out'}</button>
   </dialog>
 </>;
}

export function Viewfinder({db}){
 const ref=useRef(null),touch=useRef(null);
 const [index,setIndex]=useState(0);
 const lens=lenses[index],count=quantity(db,lens.key);
 const turn=delta=>setIndex(i=>(i+delta+lenses.length)%lenses.length);
 useEffect(()=>{
   const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
   let frame=0;
   const update=()=>{frame=0;const el=ref.current;if(el)el.style.setProperty('--scrub',motion.matches?0:Math.min(window.scrollY/el.offsetHeight,1));};
   const schedule=()=>{if(!frame)frame=requestAnimationFrame(update)};
   update();window.addEventListener('scroll',schedule,{passive:true});motion.addEventListener('change',schedule);
   return ()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',schedule);motion.removeEventListener('change',schedule)};
 },[]);
 function swipe(e){if(!touch.current)return;const point=e.changedTouches[0],dx=point.clientX-touch.current.x,dy=point.clientY-touch.current.y;touch.current=null;if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.5)turn(dx<0?1:-1)}
 return <section ref={ref} className={'viewfinder lens-'+index} aria-label="Al-Hikmah Darasgah">
 <div className="view-title"><p lang="ar" dir="rtl">الحكمة</p><h1><span>Darasgah</span></h1></div>
 <div className="aperture" onTouchStart={e=>{touch.current={x:e.touches[0].clientX,y:e.touches[0].clientY}}} onTouchEnd={swipe} onTouchCancel={()=>touch.current=null}>
 <img alt="Timber colonnade inside Jamia Masjid, Srinagar" src="/photography/jamia-pillars.webp" srcSet="/photography/jamia-pillars-small.webp 540w, /photography/jamia-pillars.webp 900w" sizes="(max-width:640px) 100vw, 75vw" fetchpriority="high"/>
 <div className="aperture-slats" aria-hidden="true"><i/><i/></div>
 <div className="aperture-controls"><button aria-label="Previous study area" onClick={()=>turn(-1)}><ChevronLeft/></button><button aria-label="Next study area" onClick={()=>turn(1)}><ChevronRight/></button></div>
 </div>
 <div className="lens-notes"><div className="lens-switch" aria-label="Study area">{lenses.map((l,i)=><button key={l.key} onClick={()=>setIndex(i)} aria-pressed={index===i}>{l.label}</button>)}</div>
 <div className="lens-copy" key={index}><p>{lens.description}</p>{count!==null&&<small>{count} {unit[lens.key]}</small>}<a href={'#'+lens.key}>{lens.action}</a></div></div>
 <div className="view-foot"><button onClick={()=>{const next=document.getElementById('academy-day');next?.focus({preventScroll:true});next?.scrollIntoView()}}><ArrowDown size={16}/> Academy overview</button><span>Jamia Masjid, Srinagar</span></div>
 </section>;
}

export function WeekInstrument({db,onEdit}){
 const [position,setPosition]=useState(()=>(new Date().getDay()+6)%7);
 const index=position%days.length;
 function selectDay(dayIndex){
   setPosition(previous=>previous+(dayIndex-previous%days.length+days.length)%days.length);
 }
 const rows=db.classes.filter(r=>r.day===days[index]).sort((a,b)=>a.time.localeCompare(b.time));
 return <section className="week-instrument"><div className="dial-face"><div className="dial-ring" aria-hidden="true" style={{'--angle':position*360/days.length+'deg'}}/>
 <div className="dial-center"><strong>{String(rows.length).padStart(2,'0')}</strong><span>{rows.length===1?'class':'classes'}</span></div>
 {days.map((day,i)=><button key={day} title={day} aria-pressed={i===index} style={{'--x':50+39*Math.sin(i*2*Math.PI/7)+'%','--y':50-39*Math.cos(i*2*Math.PI/7)+'%'}} onClick={()=>selectDay(i)}>{day.slice(0,3)}<span className="sr-only">{day.slice(3)}</span></button>)}</div>
 <div className="day-sheet"><p>Weekly timetable</p><h2>{days[index]}</h2><div key={index}>{rows.map(r=><button className="dial-lesson" key={r.id} onClick={()=>onEdit('classes',r)}><time>{r.time}</time><span><strong>{r.title}</strong><small>{r.teacher} · {r.room}</small></span></button>)}{!rows.length&&<p className="empty">No classes scheduled.</p>}</div></div></section>;
}
