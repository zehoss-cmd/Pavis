'use client';

import {useRef,type ReactNode} from 'react';
export function FamilyManageDisclosure({name,children}:{name:string;children:ReactNode}) {
 const details=useRef<HTMLDetailsElement>(null),summary=useRef<HTMLElement>(null);
 function close(){
  if(details.current)details.current.open=false;
  summary.current?.focus();
 }
 return <details name="family-manager" ref={details} onKeyDown={event=>{
  // Do not intercept Escape used by the existing destructive-action confirmation.
  if(event.key==='Escape'&&details.current?.open&&!(event.target instanceof Element&&event.target.closest('dialog'))){
   event.preventDefault();close();
  }
 }}>
  <summary ref={summary}>관리 <span className="ipf-visually-hidden">{name}</span></summary>
  {children}
  <button type="button" onClick={close}>관리 닫기</button>
 </details>;
}
