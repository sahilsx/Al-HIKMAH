import React from 'react';
import {ArrowUpRight, BookOpen, GraduationCap, Plus} from 'lucide-react';

export function Faculty({db,scholars,onEdit}){
 return <section className="faculty-list">{!scholars.length&&<p className="empty">Add a scholar to start the directory.</p>}
 {scholars.map(({name,classes,profile})=>{return <details key={name}><summary><i className="scholar-seal" aria-hidden="true"><GraduationCap size={20}/></i><span>{name}</span><small>{classes.length} {classes.length===1?'class':'classes'}</small><Plus size={19}/></summary><div className="faculty-schedule">
    <button onClick={()=>onEdit('scholars',profile||{name,originalName:name,sourceClassId:classes[0].id})}><strong>Edit scholar</strong><span>{profile?.subject}</span></button>
    {!classes.length&&<p>No classes assigned yet.</p>}
    {classes.map(c=><button key={c.id} onClick={()=>onEdit('classes',c)}><strong>{c.title}</strong><span>{c.day} · {c.time} · {c.room}</span></button>)}</div></details>})}</section>;
}

export function Colophon(){
 return <footer className="academy-footer">
   <a className="footer-signature" href="#overview"><span className="footer-seal" aria-hidden="true"><BookOpen size={26} strokeWidth={1.3}/></span><span>Al-Hikmah <i>Darasgah</i></span></a>
   <nav className="footer-directory" aria-label="Academy footer">
     {[['classes','Programs'],['notices','Noticeboard'],['students','Enrollment']].map(([id,label])=><a key={id} href={'#'+id}>{label}<ArrowUpRight size={16} aria-hidden="true"/></a>)}
   </nav>
   <small className="footer-credit">Photograph of Jamia Masjid by <a href="https://commons.wikimedia.org/wiki/File:Wooden_pillars_inside_Jamia_Masjid_in_Srinagar.jpg">Tamjeed Ahmed</a>. Cropped and resized under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</small>
 </footer>;
}
