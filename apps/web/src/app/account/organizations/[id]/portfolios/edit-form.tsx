'use client';
import {useActionState,useState} from 'react';
import {useUnsavedChanges} from '@/components/unsaved-changes';
import {SubmitButton} from '@/components/submit-button';
import type {DraftFormState} from '../valuations/draft-form-state';
import {savePortfolio} from './actions';

export function PortfolioEditForm({org,id,name,description,returnContext}: {
 org:string;id:string;name:string;description:string;returnContext:string;
}) {
 const [values,setValues]=useState({name,description});
 const [state,action,pending]=useActionState(savePortfolio,{error:null} as DraftFormState);
 const dirty=values.name!==name||values.description!==description;
 useUnsavedChanges(dirty&&!pending);
 return <form action={action} aria-busy={pending} onReset={event=>event.preventDefault()}>
  {state.error&&<p role="alert">저장하지 못했습니다. 입력 내용과 연결 상태를 확인해 주세요. 작성 중인 내용은 유지됩니다.</p>}
  <fieldset className="draft-form-fields" aria-label="포트폴리오 입력" disabled={pending}>
   <input type="hidden" name="organization" value={org}/><input type="hidden" name="portfolio" value={id}/>
   <input type="hidden" name="operation" value="update"/><input type="hidden" name="return_portfolios" value={returnContext}/>
   <label>이름<input name="name" maxLength={200} value={values.name} onChange={event=>setValues({...values,name:event.target.value})} required/></label>
   <label>설명<input name="description" maxLength={500} value={values.description} onChange={event=>setValues({...values,description:event.target.value})}/></label>
   {dirty&&<p role="status">저장하지 않은 변경사항이 있습니다.</p>}
   <SubmitButton>변경 저장</SubmitButton>
  </fieldset>
 </form>;
}
