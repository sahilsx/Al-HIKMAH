import {useEffect} from 'react';

export function useSectionMotion(selector,className,enabled=true){
  useEffect(()=>{
    if(!enabled || !window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(entry.isIntersecting){
          entry.target.classList.add(className);
          observer.unobserve(entry.target);
        }
      }
    },{threshold:.12});
    document.querySelectorAll(selector).forEach(node=>observer.observe(node));
    return ()=>observer.disconnect();
  },[selector,className,enabled]);
}

// Only track a fine pointer over an interactive surface. CSS owns all rendering.
export function steerSurface(event){
  if(event.pointerType!=='mouse'||!matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches)return;
  const node=event.currentTarget,r=node.getBoundingClientRect();
  node.style.setProperty('--aim-x',((event.clientX-r.left)/r.width-.5).toFixed(2));
  node.style.setProperty('--aim-y',((event.clientY-r.top)/r.height-.5).toFixed(2));
}
export function releaseSurface(event){
  event.currentTarget.style.removeProperty('--aim-x');
  event.currentTarget.style.removeProperty('--aim-y');
}
