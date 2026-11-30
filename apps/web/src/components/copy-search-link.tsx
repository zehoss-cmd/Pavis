'use client';

import { useState } from 'react';

export function CopySearchLink({href}:{href:string}) {
 const [status,setStatus]=useState<'idle'|'copied'|'manual'>('idle');

 async function copy() {
  try {
   await navigator.clipboard.writeText(new URL(href,window.location.origin).href);
   setStatus('copied');
  } catch {
   setStatus('manual');
  }
 }

 return <div>
  <button type="button" className="asset-overview-link" onClick={copy}>검색 링크 복사</button>
  <span role="status">{status==='copied' ? ' 검색 링크를 복사했습니다.' : status==='manual' ? ' 아래 주소를 직접 복사해 주세요.' : ''}</span>
  {status==='manual' && <input type="url" aria-label="검색 링크" readOnly
    value={new URL(href,window.location.origin).href} onFocus={event=>event.currentTarget.select()}/>}
 </div>;
}
