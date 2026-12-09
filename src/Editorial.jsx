import React from 'react';
import {Plus} from 'lucide-react';

export function Faculty({db,scholars,onEdit}){
 return <section className="faculty-list">{!scholars.length&&<p className="empty">Add a class with its scholar to start the directory.</p>}
 {scholars.map(name=>{const classes=db.classes.filter(r=>r.teacher===name);return <details key={name}><summary><span>{name}</span><small>{classes.length} {classes.length===1?'class':'classes'}</small><Plus size={19}/></summary><div className="faculty-schedule">{classes.map(c=><button key={c.id} onClick={()=>onEdit('classes',c)}><strong>{c.title}</strong><span>{c.day} · {c.time} · {c.room}</span></button>)}</div></details>})}</section>;
}

export function Colophon(){
 return <footer className="colophon"><a href="#overview">Al-Hikmah <i>Darasgah</i></a><div><a href="#classes">Programs</a><a href="#notices">Noticeboard</a><a href="#students">Enrollment</a></div><small>Photograph of Jamia Masjid by <a href="https://commons.wikimedia.org/wiki/File:Wooden_pillars_inside_Jamia_Masjid_in_Srinagar.jpg">Tamjeed Ahmed</a>. Cropped and resized under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</small></footer>;
}
