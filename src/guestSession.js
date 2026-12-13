const activeKey='darasgah-active-guest';
const snapshotKey='darasgah-guest-snapshot';

export function restoreGuest(){
  try{
    if(sessionStorage.getItem(activeKey)!=='yes')return null;
    const token=localStorage.getItem('darasgah-guest');
    if(!/^[0-9a-f]{64}$/.test(token))return null;
    const authorization='Guest '+token;
    let initialData=null;
    try{
      const cached=JSON.parse(sessionStorage.getItem(snapshotKey));
      if(cached?.authorization===authorization && cached.data && ['classes','students','fees','tasks','books','notices'].every(k=>Array.isArray(cached.data[k])) && cached.data.attendance){
        initialData=cached.data;
      }
    }catch{}
    return {authorization,initialData};
  }catch{return null;}
}

export function rememberGuest(){
  sessionStorage.setItem(activeKey,'yes');
}

export function cacheGuest(authorization,data){
  if(!authorization.startsWith('Guest '))return;
  try{
    if(sessionStorage.getItem(activeKey)==='yes'){
      sessionStorage.setItem(snapshotKey,JSON.stringify({authorization,data}));
    }
  }catch{/* Storage limits do not interrupt the live workspace. */}
}

export function leaveGuest(){
  sessionStorage.removeItem(activeKey);
  sessionStorage.removeItem(snapshotKey);
}
