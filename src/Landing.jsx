import React,{useEffect,useRef,useState} from 'react';
import {ArrowRight, BookOpen, CalendarDays, ClipboardList, GraduationCap, Library, Wallet} from 'lucide-react';
import {useSectionMotion,steerSurface,releaseSurface} from './useSectionMotion';
import './landing.css';
import './binding.css';

const volumes=[
  {title:'Teaching', label:'Class directory', type:'Academic register', Icon:CalendarDays, detail:'Plan weekly classes and keep scholars, rooms and reading lists together.'},
  {title:'Students', label:'Student register', type:'Enrollment register', Icon:GraduationCap, detail:'Keep enrollment, guardian details and attendance connected to each student.'},
  {title:'Finance', label:'Fee ledger', type:'Accounts register', Icon:Wallet, detail:'Record payments, follow outstanding fees and review your collection totals.'}
];

function BookScene(){
  const [index,setIndex]=useState(0);

  const stage=useRef(null);
  useEffect(()=>{
    const desktop=matchMedia('(min-width:900px) and (prefers-reduced-motion:no-preference)');
    const node=stage.current;
    let frame=0;
    function update(){
      frame=0;
      const bounds=node.getBoundingClientRect();
      const progress=Math.min(1,Math.max(0,-bounds.top/(bounds.height*.72)));
      node.style.setProperty('--travel',String(progress));
    }
    function schedule(){
      if(!frame) frame=requestAnimationFrame(update);
    }
    function configure(){
      window.removeEventListener('scroll',schedule);
      window.removeEventListener('resize',schedule);
      cancelAnimationFrame(frame);
      frame=0;
      if(desktop.matches){
        window.addEventListener('scroll',schedule,{passive:true});
        window.addEventListener('resize',schedule);
        schedule();
      }
    }
    configure();
    desktop.addEventListener('change',configure);
    return ()=>{
      cancelAnimationFrame(frame);
      desktop.removeEventListener('change',configure);
      window.removeEventListener('scroll',schedule);
      window.removeEventListener('resize',schedule);
    };
  },[]);
  const item=volumes[index],Icon=item.Icon;
  return <section ref={stage} className="book-stage" aria-label="Explore workspace registers">
    <div className="book-scene" onPointerMove={steerSurface} onPointerLeave={releaseSurface}>
      <div className="binding-arch" aria-hidden="true"><i/><i/></div>
      <div className="book-shadow"/>
      <div className="camera-rig">
      <div className={'book-model volume-'+index} aria-hidden="true">
        <div className="book-depth"/>
        <div className="paper-edge"/><div className="paper-foot"/>
        <div className="ruled-leaf"><Icon size={24}/><b>{item.label}</b><div/></div>
        <div className="silk-marker"/>
        <div className="book-cover" key={item.title}><div className="book-frame">
        <div className="cover-imprint">Al-Hikmah Darasgah</div>
        <div className="cover-seal"><div/><BookOpen size={32} strokeWidth={1.1}/></div>
        <strong>{item.label}</strong><span>{item.type}</span></div></div>
      </div></div>
    </div>
    <div className="volume-controls" aria-label="Choose a register">{volumes.map((v,i)=><button type="button" key={v.title} aria-pressed={i===index} onClick={()=>setIndex(i)}>{v.title}</button>)}</div>
    <p className="volume-caption" aria-live="polite"><Icon size={16}/>{item.detail}</p>
  </section>;
}

const routines=[
  {name:'Before class',title:'Prepare the timetable',items:['Review the weekly timetable','Confirm the teaching room','Gather the reading materials']},
  {name:'During class',title:'Take attendance',items:['Choose the class and date','Mark the attendance register','Review unmarked students']},
  {name:'After class',title:'Follow up',items:['Review outstanding tasks','Set the next due date','Share a notice with staff']}
];

function RegisterPreview(){
  const [selected,setSelected]=useState(0);
  const [checked,setChecked]=useState({});
  const current=routines[selected];
  const done=current.items.filter(item=>checked[item]).length;
  return <section className="register-preview" aria-labelledby="preview-title">
    <div className="preview-copy"><h2 id="preview-title">At the<br/><i>teacher’s desk.</i></h2>
    <p>Walk through a class day. Choose a stage and try the checklist.</p>
    <div className="day-options" style={{'--stage':selected}} role="group" aria-label="Class stage">{routines.map((r,i)=><button key={r.name} aria-pressed={selected===i} onClick={()=>setSelected(i)}>{r.name}</button>)}</div></div>
    <div className="folio-mat"><div className="desk-folio"><div className="folio-heading"><BookOpen size={18}/><span>Practice register</span></div>
    <div className="folio-page" key={current.name}><h3>{current.title}</h3>
    {current.items.map(item=><label key={item}><input type="checkbox" checked={!!checked[item]} onChange={()=>setChecked(previous=>({...previous,[item]:!previous[item]}))}/><span>{item}</span></label>)}</div>
    <div className="folio-progress"><div className="progress-ruler" aria-hidden="true">{current.items.map(item=><i key={item} data-done={!!checked[item]}/>)}</div><progress className="sr-only" value={done} max={current.items.length} aria-label="Checklist progress"/><small aria-live="polite">{done} of {current.items.length} complete</small></div></div></div>
  </section>;
}

function ToolIllustration({name}){
  return <div className={'tool-illustration art-'+name} aria-hidden="true"><div className="art-object">{[0,1,2,3,4].map(n=><i key={n}/>)}</div></div>;
}

export default function Landing({login,busy,error,enter,switchMode}){
  const form=useRef(null);
  useSectionMotion('.landing :is(.land-tools article,.register-preview,.access-pass,.landing-footer)','in-view');
  function openLogin(){switchMode(true);requestAnimationFrame(()=>{form.current?.scrollIntoView({block:'center'});form.current?.elements.username?.focus({preventScroll:true});});}
  return <div className="landing">
    <div className="land-bar"><span className="land-wordmark"><BookOpen size={24}/> Darasgah</span><button disabled={busy} onClick={openLogin}>Staff login <ArrowRight size={16}/></button></div>
    <main>
    <div className="land-hero"><section className="land-intro"><span className="land-context">Al-Hikmah academy workspace</span>
      <h1>{login?'Welcome back.':<>The academy,<br/><i>in good order.</i></>}</h1>
      <p>{login?'Sign in to your academy’s shared workspace.':'From the first class to the final fee entry, manage the school day in one place.'}</p>
      <form ref={form} onSubmit={enter}>
        {login&&<div className="land-fields"><label>Username<input autoComplete="username" name="username" defaultValue="admin" required/></label><label>Password<input type="password" autoComplete="current-password" name="password" required/></label></div>}
        {error&&<p role="alert">{error}</p>}
        <div className="land-actions"><button className="land-primary" disabled={busy}>{busy?'Opening…':login?'Sign in':'Continue as guest'}<ArrowRight size={18}/></button>
        <button className="land-secondary" type="button" disabled={busy} onClick={()=>login?switchMode(false):openLogin()}>{login?'Back to guest access':'Staff login'}</button></div>
        {!login&&<small>Explore editable demo records in your own guest workspace.</small>}
      </form></section><BookScene/></div>
    <section className="land-tools"><h2>Inside the workspace</h2><div>{[[Library,'Library','Catalogue books by author and subject, and track which titles are on loan.','library'],[ClipboardList,'Attendance','Review a class register by date and record who attended.','attendance'],[CalendarDays,'Academy desk','Publish notices and keep track of tasks that still need attention.','desk']].map(([Icon,title,copy,name])=><article key={title} onPointerMove={steerSurface} onPointerLeave={releaseSurface}><ToolIllustration name={name}/><div className="tool-description"><Icon size={20} strokeWidth={1.4}/><div><h3>{title}</h3><p>{copy}</p></div></div></article>)}</div></section>
    <RegisterPreview/>
    <section className="access-shelf" aria-labelledby="access-heading"><h2 id="access-heading">Choose your <i>workspace.</i></h2><div className="access-passes">
      <form className="access-pass guest-pass" onPointerMove={steerSurface} onPointerLeave={releaseSurface} onSubmit={event=>enter(event,true)}><BookOpen size={26}/><h3>Guest workspace</h3><p>Try classes, attendance and fees with fictional records. Your edits are saved for your next visit from this browser.</p>
      <button disabled={busy}>Continue as guest <ArrowRight size={17}/></button></form>
      <article className="access-pass staff-pass" onPointerMove={steerSurface} onPointerLeave={releaseSurface}><GraduationCap size={28}/><h3>Staff workspace</h3><p>Open the academy’s shared classes, student records and fee ledger.</p>
      <button disabled={busy} onClick={openLogin}>Staff login <ArrowRight size={17}/></button></article></div>
      {error&&<p role="status">{error}</p>}</section>
    </main><footer className="landing-footer"><span className="land-wordmark"><BookOpen size={21}/>Darasgah</span><button onClick={()=>{window.scrollTo({top:0,behavior:'instant'});form.current?.querySelector('input,button')?.focus({preventScroll:true});}}>Back to workspace access ↑</button></footer></div>;
}
