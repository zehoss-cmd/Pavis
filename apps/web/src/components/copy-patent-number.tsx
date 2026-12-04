'use client';

import { useState } from 'react';

export function CopyPatentNumber({label,value,compact=false}:{label:string;value:string;compact?:boolean}) {
 const [result,setResult]=useState<'copied'|'manual'|null>(null);
 async function copy() {
  try {
   await navigator.clipboard.writeText(value);
   setResult('copied');
  } catch {
   setResult('manual');
  }
 }
 return <>
  <button type="button" className="asset-overview-link" onClick={copy} aria-label={compact?`${label} 복사`:undefined}>{compact?'복사':`${label} 복사`}</button>
  {result==='copied' && <span role="status">복사했습니다.</span>}
  {result==='manual' && <label>{label} 직접 복사
   <input readOnly value={value} onFocus={event=>event.currentTarget.select()}/>
  </label>}
 </>;
}
