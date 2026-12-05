'use client';

import { useState } from 'react';

type CopyKind='link'|'summary';
const labels={link:'특허 링크',summary:'특허 서지정보'} as const;

export function PatentRecordClipboard({recordHref,summary}:{recordHref:string;summary:string}) {
 const [feedback,setFeedback]=useState<{kind:CopyKind;manual:boolean;value:string}|null>(null);
 async function copy(kind:CopyKind) {
  // The server supplies a canonical internal route, without search terms or session tokens.
  const value=kind==='link'?new URL(recordHref,window.location.origin).href:summary;
  try{
   await navigator.clipboard.writeText(value);
   setFeedback({kind,value,manual:false});
  }catch{setFeedback({kind,value,manual:true});}
 }
 return <>
  <div className="ipf-utility-copy">
   <button className="ipf-button" type="button" onClick={()=>void copy('link')}>특허 링크 복사</button>
   <button className="ipf-button" type="button" onClick={()=>void copy('summary')}>특허 서지정보 복사</button>
  </div>
  <div className="ipf-copy-feedback" aria-live="polite">
   {feedback && (feedback.manual ? <label>{labels[feedback.kind]} 직접 복사
    <textarea readOnly rows={feedback.kind==='link'?2:5} value={feedback.value} onFocus={event=>event.currentTarget.select()}/>
   </label> : <span>{labels[feedback.kind]}를 복사했습니다.</span>)}
  </div>
 </>;
}
