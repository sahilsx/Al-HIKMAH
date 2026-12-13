import {useEffect,useRef} from 'react';

const canAnimate=()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// The CSS breakpoint owns the choice between the desktop dialog and phone sheet.
function isSheet(node){
  return getComputedStyle(node).getPropertyValue('--mobile-sheet').trim()==='1';
}

export function useRecordSheet(onClose,busy){
  const ref=useRef(null);
  const drag=useRef(null);
  const dirty=useRef(false);

  useEffect(()=>{
    const node=ref.current;
    node.showModal();
    const viewport=window.visualViewport;
    if(!viewport) return;
    let frame;
    // On some phones the keyboard shrinks only the visual viewport.
    function fit(){
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>{
        if(!isSheet(node) || viewport.scale!==1) return;
        node.style.setProperty('--sheet-height',viewport.height+'px');
        node.style.setProperty('--sheet-bottom',Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop)+'px');
        const field=document.activeElement;
        if(node.contains(field) && field.matches('input,select,textarea')){
          field.scrollIntoView({block:'nearest',behavior:'instant'});
        }
      });
    }
    fit();
    viewport.addEventListener('resize',fit);
    viewport.addEventListener('scroll',fit);
    return ()=>{
      cancelAnimationFrame(frame);
      viewport.removeEventListener('resize',fit);
      viewport.removeEventListener('scroll',fit);
    };
  },[]);

  function close(){
    const node=ref.current;
    if(!node || busy || node.dataset.leaving) return;
    function finish(){
      if(!node.isConnected) return;
      node.close();
      onClose();
    }
    if(!isSheet(node) || !canAnimate() || !node.animate) return finish();
    node.dataset.leaving='true';
    const exit=node.animate([{transform:getComputedStyle(node).transform},{transform:'translateY(105%)'}],
      {duration:190,easing:'cubic-bezier(.4,0,.85,.55)',fill:'forwards'});
    exit.finished.then(finish,finish);
  }

  const handle={
    onPointerDown(e){
      if(busy || !e.isPrimary || e.button!==0 || e.target.closest('button') || !isSheet(ref.current)) return;
      drag.current={id:e.pointerId,start:e.clientY,offset:0};
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e){
      const state=drag.current;
      if(state?.id!==e.pointerId) return;
      state.offset=Math.max(0,e.clientY-state.start);
      ref.current.style.transform='translateY('+state.offset+'px)';
    },
    onLostPointerCapture(e){
      const state=drag.current;
      if(state?.id!==e.pointerId) return;
      drag.current=null;
      const node=ref.current;
      if(!busy && state.offset>Math.min(100,node.offsetHeight*.27)) return close();
      const from=node.style.transform;
      node.style.removeProperty('transform');
      if(state.offset && canAnimate() && node.animate){
        node.animate([{transform:from},{transform:'none'}],{duration:180,easing:'ease-out'});
      }
    },
    onPointerCancel(){
      drag.current=null;
      ref.current.style.removeProperty('transform');
    }
  };

  function backdrop(e){
    const node=ref.current;
    if(e.target!==node || !isSheet(node) || dirty.current) return;
    const rect=node.getBoundingClientRect();
    if(e.clientY<rect.top || e.clientX<rect.left || e.clientX>rect.right) close();
  }

  return {ref,close,handle,backdrop,markChanged:()=>{dirty.current=true;}};
}
