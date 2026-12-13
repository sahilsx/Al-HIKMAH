import React,{useState} from 'react';
import App from './App';
import Landing from './Landing';
import {restoreGuest,rememberGuest,leaveGuest} from './guestSession';
import {loadAcademy} from './backend';

export default function Entry(){
  const [session,setSession]=useState(restoreGuest),[login,setLogin]=useState(false);
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  async function enter(event,guest=false){
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    setBusy(true);setError('');
    try {
      let authorization;
      if(login&&!guest){
        const credentials=new TextEncoder().encode(form.get('username')+':'+form.get('password'));
        authorization='Basic '+btoa(String.fromCharCode(...credentials));
      } else {
        let token=localStorage.getItem('darasgah-guest');
        if(!/^[0-9a-f]{64}$/.test(token)){
          token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
          localStorage.setItem('darasgah-guest',token);
        }
        rememberGuest();
        authorization='Guest '+token;
      }
      // Staff credentials must be checked before showing the shared workspace.
      const initialData=authorization.startsWith('Basic ')?await loadAcademy(authorization):null;
      setSession({authorization,initialData});
    } catch(err){setError(err.message || 'Unable to open the workspace. Please retry.');}
    finally {setBusy(false);}
  }
  if(session)return <App authorization={session.authorization} initialData={session.initialData} leave={()=>{if(session.authorization.startsWith('Guest '))leaveGuest();setSession(null);setLogin(false);}}/>;
  return <Landing login={login} busy={busy} error={error} enter={enter} switchMode={mode=>{setLogin(mode);setError('');}}/>;
}
