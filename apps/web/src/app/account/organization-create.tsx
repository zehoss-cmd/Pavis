'use client';

import { useActionState, useId, useState } from 'react';
import { SubmitButton } from '@/components/submit-button';

export type OrganizationCreateResponse={error:string};
const initial:OrganizationCreateResponse={error:''};

export function OrganizationCreate({action,initiallyOpen=false}:{
 action:(state:OrganizationCreateResponse,form:FormData)=>Promise<OrganizationCreateResponse>;
 initiallyOpen?:boolean;
}) {
 const [state,submit]=useActionState(action,initial);
 const [name,setName]=useState('');
 const messageId=useId();
 return <details className="organization-create" open={initiallyOpen||!!state.error||undefined}>
  <summary>새 조직 만들기</summary>
  <p>회사나 특허법인의 업무 공간을 만듭니다. 이미 초대를 받았다면 새 조직 대신 초대를 수락하세요.</p>
  <form action={submit}>
   <label>조직 이름<input name="name" value={name} onChange={e=>setName(e.currentTarget.value)} minLength={1} maxLength={120} placeholder="예: PAVIS 연구소" required aria-describedby={state.error?messageId:undefined}/></label>
   {state.error&&<p id={messageId} className="form-message" role="alert">{state.error}</p>}
   <SubmitButton pendingLabel="조직을 만드는 중…">조직 만들기</SubmitButton>
  </form>
 </details>;
}
