'use client';

import {useState} from 'react';
import styles from './record-review.module.css';

export function RecordTabLink({path,label}:{path:string;label:string}){
 const [feedback,setFeedback]=useState<{manual:boolean;value:string}|null>(null);
 async function copy(){
  const value=new URL(path,window.location.origin).href;
  try{
   await navigator.clipboard.writeText(value);
   setFeedback({manual:false,value});
  }catch{setFeedback({manual:true,value});}
 }
 return <div className={styles.permalink} style={{display:'grid',gap:'.25rem',margin:'.4rem .75rem'}} aria-label="현재 탭 공유">
  <button className="ipf-button" style={{justifySelf:'start'}} type="button" onClick={()=>void copy()}>현재 탭 링크 복사</button>
  <div aria-live="polite">{feedback&&(feedback.manual?<label style={{display:'grid',gap:'.2rem'}}>{label} 탭 링크 직접 복사
   <textarea style={{width:'100%',minWidth:0,boxSizing:'border-box'}} readOnly rows={2} value={feedback.value} onFocus={event=>event.currentTarget.select()}/>
  </label>:<span>{label} 탭 링크를 복사했습니다.</span>)}</div>
 </div>;
}
