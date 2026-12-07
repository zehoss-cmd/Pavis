'use client';
import {useActionState} from 'react';
import {saveTrademarkFamily} from '../family-actions';
import type {TrademarkFamily} from '@/domain/trademarks/workspace';
import styles from '../trademark.module.css';

export function FamilyEditor({org,family}:{org:string;family?:TrademarkFamily}){
 const [state,action,pending]=useActionState(saveTrademarkFamily.bind(null,org,family?.id??null,family?.updated_at??null),{});
 return <form action={action} className={styles.form}>
  {state.error&&<p role="alert" className={styles.error}>{state.error}</p>}
  <fieldset key={state.attempt??0} disabled={pending} className={styles.fieldset}>
   <label>패밀리명<input name="name" required maxLength={120} defaultValue={state.name??family?.name??''}/></label>
   <label className={styles.full}>내부 설명<textarea name="description" rows={3} maxLength={2000} defaultValue={state.description??family?.description??''}/></label>
  </fieldset>
  <button className={styles.primary} disabled={pending}>{pending?'저장 중…':family?'패밀리 변경 저장':'패밀리 저장'}</button>
 </form>;
}
