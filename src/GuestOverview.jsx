import React from 'react';
import {ArrowRight,BookOpen,ClipboardList,Wallet,Sun} from 'lucide-react';
import {steerSurface,releaseSurface} from './useSectionMotion';
import './guest-overview.css';

export default function GuestOverview({db}){
  const today=new Date();
  const registers=[
    ['fees','Unpaid fees','Due',Wallet],
    ['tasks','Open tasks','Open',ClipboardList],
    ['books','Books on loan','On loan',BookOpen]
  ];
  return <section className="guest-opening" aria-labelledby="guest-heading">
    <div className="guest-orrery" aria-hidden="true"><i/><i/><i/></div>
    <div className="guest-welcome"><span className="guest-date"><Sun size={16}/>{today.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</span>
      <h1 id="guest-heading">Your academy,<br/><em>at a glance.</em></h1>
      <p>{db?<>Your guest register brings together <b>{db.students.length} students</b> and <b>{db.classes.length} weekly classes.</b></>:'Opening your guest register…'}</p>
      <div className="guest-links"><a href="#students">Student register <ArrowRight size={17}/></a><a href="#attendance">Take attendance</a></div>
    </div>
    <div className="desk-stage" onPointerMove={steerSurface} onPointerLeave={releaseSurface}>
    <div className="desk-binding">
    <div className="desk-board" aria-hidden="true"><i/><i/><i/></div>
    <div className="desk-leaves" aria-hidden="true"/>
    <section className="agenda-sheet" aria-labelledby="guest-attention">
      <div className="agenda-imprint"><ClipboardList size={18}/> Academy desk</div>
      <h2 id="guest-attention">Needs attention</h2>
      <div className="attention-links">{registers.map(([page,label,status,Icon])=>
        <a key={page} href={'#'+page}><Icon size={18}/><span>{label}</span>
          <strong>{db?db[page].filter(row=>row.status===status).length:'—'}</strong><ArrowRight size={15}/></a>
      )}</div>
    </section></div></div></section>;
}
