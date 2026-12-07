'use client';
import { useActionState } from 'react';
import { jurisdictions, markTypes, statuses, type trademarkFilters, type TrademarkRow } from '@/domain/trademarks/registry';
import { saveTrademark } from './actions';
import {TrademarkFamilyPicker,type FamilyChoice} from './family-picker';
import styles from './trademark.module.css';

export function TrademarkForm({org,record,filters,choices,initialFamily}:{org:string;record?:TrademarkRow;filters?:ReturnType<typeof trademarkFilters>;choices:FamilyChoice[];initialFamily?:string}) {
  const [state,action,pending]=useActionState(saveTrademark.bind(null,org,record?.id??null,record?.updated_at??null,filters??null),{});
  const value=(key:keyof TrademarkRow,fallback='')=>{
    if(state.values?.[key]!==undefined) return state.values[key];
    const item=record?.[key];
    return Array.isArray(item)?item.join(', '):item??fallback;
  };
  return <form action={action} className={styles.form}>
    {state.error&&<p className={styles.error} role="alert">{state.error}</p>}
    <fieldset key={state.attempt??0} disabled={pending} className={styles.fieldset}>
      <label>표장명 (필수)<input name="mark_name" required maxLength={200} defaultValue={value('mark_name')}/></label>
      <label>표장 유형<select aria-label="표장 유형" name="mark_type" defaultValue={value('mark_type','word')}>{Object.entries(markTypes).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <label>관할<select aria-label="관할" name="jurisdiction" defaultValue={value('jurisdiction','KR')}>{Object.entries(jurisdictions).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <label>상태<select aria-label="상태" name="status" defaultValue={value('status','draft')}>{Object.entries(statuses).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <TrademarkFamilyPicker org={org} selected={value('family_id',initialFamily??'')} choices={choices}/>
      <label>관리번호<input name="management_number" maxLength={80} defaultValue={value('management_number')}/></label>
      <label>출원인·권리자<input name="owner_name" maxLength={200} defaultValue={value('owner_name')}/></label>
      <label>출원번호<input name="application_number" maxLength={80} defaultValue={value('application_number')}/></label>
      <label>등록번호<input name="registration_number" maxLength={80} defaultValue={value('registration_number')}/></label>
      <label>출원일<input type="date" name="filing_date" defaultValue={value('filing_date')}/></label>
      <label>등록일<input type="date" name="registration_date" defaultValue={value('registration_date')}/></label>
      <label>갱신 예정일<input type="date" name="renewal_date" defaultValue={value('renewal_date')}/></label>
      <div><label>지정상품류<input name="nice_classes" maxLength={180} defaultValue={value('nice_classes')} placeholder="예: 29, 30, 35" aria-describedby="trademark-class-help"/></label><small id="trademark-class-help">1~45류를 쉼표로 구분합니다.</small></div>
      <label className={styles.full}>지정상품·서비스<textarea name="goods_services" maxLength={6000} rows={3} defaultValue={value('goods_services')}/></label>
      <label className={styles.full}>내부 메모<textarea name="notes" maxLength={4000} rows={2} defaultValue={value('notes')}/></label>
    </fieldset>
    <button className={styles.primary} disabled={pending}>{pending?'저장 중…':record?'변경 저장':'상표 등록'}</button>
  </form>;
}
