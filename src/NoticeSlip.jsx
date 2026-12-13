import React from 'react';
import {CalendarDays, Feather, Mic, Pencil} from 'lucide-react';
import './notices.css';

const categoryIcons={event:CalendarDays,lecture:Mic,notice:Feather};
const monthName=new Intl.DateTimeFormat('en-GB',{month:'short',timeZone:'UTC'});

function DateStub({value}){
  const date=new Date(value+'T12:00:00Z');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(+date))
    return <span className="slip-date slip-date-text">{value}</span>;
  return <time className="slip-date" dateTime={value}><span>{monthName.format(date)}</span><b>{date.getUTCDate()}</b><small>{date.getUTCFullYear()}</small></time>;
}

export function NoticeSlip({row,compact=false,onEdit}){
  const Icon=categoryIcons[row.type]||Feather;
  const Body=compact?'span':'div';
  const details=<><DateStub value={row.date}/><Body className="slip-body">
    <span className="slip-type"><Icon size={14} aria-hidden="true"/>{row.type}</span>
    {compact?<strong>{row.title}</strong>:<><h2>{row.title}</h2><p>{row.desc}</p></>}
  </Body></>;
  return compact?<button className="notice-slip compact-slip" data-kind={row.type} aria-label={'Edit '+row.title} onClick={()=>onEdit('notices',row)}>{details}<Pencil className="slip-pen" size={15}/></button>
    :<article className="notice-slip full-slip" data-kind={row.type}>{details}<button className="slip-edit" aria-label={'Edit '+row.title} onClick={()=>onEdit('notices',row)}><Pencil size={16}/></button></article>;
}
