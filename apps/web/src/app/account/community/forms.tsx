'use client';
import {useActionState,useId,useState} from 'react';
import type { BoardAction } from './model';

export function PostForm({action,canShowCompany,showSettingsLink}:{action:BoardAction;canShowCompany:boolean;showSettingsLink?:string}) {
 const [result,submit,pending]=useActionState(action,{});
 const [title,setTitle]=useState(''),[body,setBody]=useState('');
 const [showCompany,setShowCompany]=useState(false),[understood,setUnderstood]=useState(false);
 return <details className="community-compose" open={result.error?true:undefined}>
  <summary>새 글 작성</summary>
  <form action={submit} className="community-form" aria-label="새 글 작성">
   <label>제목<input name="title" value={title} onChange={e=>setTitle(e.currentTarget.value)} maxLength={120} required/></label>
   <label>내용<textarea name="body" value={body} onChange={e=>setBody(e.currentTarget.value)} maxLength={5000} rows={5} required/></label>
   <p>회사명·사람 이름·연락처·미공개 특허 정보나 내부 자료를 제목과 본문에 적지 마세요.</p>
   <label className="community-check"><input name="showCompany" value="yes" type="checkbox" disabled={!canShowCompany} checked={canShowCompany&&showCompany} onChange={e=>setShowCompany(e.currentTarget.checked)}/>글에 회사명 표시</label>
   <p>{canShowCompany?'선택하면 PAVIS에 등록한 조직명이 표시됩니다. 별도로 인증된 회사명이 아닙니다.':'현재 조직 설정에서는 회사명을 표시할 수 없습니다.'}{showSettingsLink&&<> <a href={showSettingsLink}>조직 설정</a></>}</p>
   <label className="community-check"><input name="understood" value="yes" type="checkbox" checked={understood} onChange={e=>setUnderstood(e.currentTarget.checked)} required/>다른 회사의 PAVIS 회원도 이 글을 볼 수 있음을 확인했습니다.</label>
   {result.error&&<p role="alert" className="community-error">{result.error}</p>}
   <button className="community-primary" type="submit" disabled={pending}>{pending?'게시 중…':'게시하기'}</button>
  </form>
 </details>;
}

export function CommentForm({action}:{action:BoardAction}) {
 const [result,submit,pending]=useActionState(action,{});
 const [body,setBody]=useState('');
 return <form action={submit} aria-label="댓글 작성" className="community-form">
  <label>댓글 작성<textarea name="body" value={body} onChange={e=>setBody(e.currentTarget.value)} required maxLength={2000} rows={3}/></label>
  <p>댓글은 다른 회사의 회원에게도 보입니다. 회사명은 자동 표시되지 않으니 개인정보나 내부 자료는 적지 마세요.</p>
  {result.error&&<p role="alert" className="community-error">{result.error}</p>}
  <button className="community-primary" type="submit" disabled={pending}>{pending?'등록 중…':'댓글 등록'}</button>
 </form>;
}

export function RemoveForm({action,label}:{action:BoardAction;label:string}) {
 const [result,submit,pending]=useActionState(action,{});
 const [open,setOpen]=useState(false);
 const id=useId();
 return <div className="community-remove">
  <button type="button" className="community-subtle" aria-expanded={open} aria-controls={open?id:undefined} onClick={()=>setOpen(x=>!x)}>{open?'취소':label+' 삭제'}</button>
  {open&&<form id={id} action={submit} aria-label={label+' 삭제 확인'}>
   <p>{label==='게시글'?'게시글과 댓글이 게시판에서 숨겨집니다.':'댓글이 게시판에서 숨겨집니다.'}</p>
   <button type="submit" name="confirm" value="yes" disabled={pending}>{pending?'삭제 중…':'삭제 확인'}</button>
   {result.error&&<p role="alert" className="community-error">{result.error}</p>}
  </form>}
 </div>;
}
