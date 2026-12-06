'use client';
import { useActionState, useEffect, useState, useId, useTransition, type ChangeEvent } from 'react';
import { UnsavedChangesStatus } from '@/components/unsaved-changes-status';
import { AssetConflictReview } from '@/components/asset-conflict-review';
import { patentEditGroups,patentEditLabels } from '@/domain/workspace/asset-edit-fields';
import { SubmitButton } from '@/components/submit-button';
import Link from '@/components/navigation-link';
import { PatentJurisdictionOptions } from '@/components/patent-jurisdiction-options';
import { saveAsset, checkApplicationNumber } from './actions';
import type { PatentLookup } from '@/lib/patent-providers/types';
import { suggestedKoreanApplicationNumber } from '@/lib/patents/registration-input';
import { statusLabels, type Asset, type Family, type AssetFormState } from './form-data';
export function AssetFormClient({org,families,asset,initial,returnContext,compactRegistration=false,cancelHref,action=saveAsset,reportDirty}:{org:string;families:Family[];asset?:Asset;initial?:PatentLookup;returnContext?:string;compactRegistration?:boolean;cancelHref?:string;action?:typeof saveAsset;reportDirty?:(dirty:boolean)=>void}) {
 const [state,formAction,pending]=useActionState(action,{error:null} as AssetFormState);
 const [baseline,setBaseline]=useState(()=>({
  title:asset?.title || initial?.title || '',jurisdiction:asset?.jurisdiction || initial?.jurisdiction || '',family:asset?.family_id || '',
  application_number:asset?.application_number || initial?.application_number || '',publication_number:asset?.publication_number || initial?.publication_number || '',registration_number:asset?.registration_number || initial?.registration_number || '',
  rights_holder:asset?.rights_holder || initial?.rights_holder || '',inventors:asset?.inventors || '',priority_date:asset?.priority_date || '',filing_date:asset?.filing_date || initial?.filing_date || '',
  legal_status:asset?.legal_status || 'unknown',verified_date:asset?.verified_date || '',source:asset?.source || initial?.source || '',
 }));
 const [values,setValues]=useState(baseline);
 const [version,setVersion]=useState(asset?.updated_at??'');
 const conflict=state.conflict&&state.conflict.version!==version?state.conflict:null;
 const [revised,setRevised]=useState(false);
 const [familyQuery,setFamilyQuery]=useState('');
 const [formattedNotice,setFormattedNotice]=useState(false);
 const familyHintId=useId();
 const familyKeyword=familyQuery.normalize('NFKC').trim().toLowerCase();
 const matchingFamilies=families.filter(family=>family.name.normalize('NFKC').toLowerCase().includes(familyKeyword));
 const visibleFamilies=matchingFamilies.some(family=>family.id===values.family) ? matchingFamilies :
  [...families.filter(family=>family.id===values.family),...matchingFamilies];
 const hasEdits=Object.entries(baseline).some(([key,value])=>values[key as keyof typeof values]!==value);
 // Lookup results are a draft until the first save.
 const shouldWarn=!pending && (hasEdits || Boolean(!asset && initial));
 useEffect(()=>{if(!reportDirty)return;reportDirty(shouldWarn);return ()=>reportDirty(false);},[reportDirty,shouldWarn]);
 const hintId=useId();
 const [checking,startCheck]=useTransition();
 const [check,setCheck]=useState<{key:string; result:Awaited<ReturnType<typeof checkApplicationNumber>>}>();
 const country=values.jurisdiction.trim().toUpperCase();
 const number=values.application_number.trim();
 const suggestedNumber=compactRegistration ? suggestedKoreanApplicationNumber(country,values.application_number) : null;
 const checkKey=JSON.stringify([country,number]);
 const result=check?.key===checkKey?check.result:undefined;
 function checkNumber() {
  setCheck(undefined);
  startCheck(async ()=>{
   try {
    setCheck({key:checkKey,result:await checkApplicationNumber(org,country,number,asset?.id)});
   } catch {
    setCheck({key:checkKey,result:{status:'unavailable'}});
   }
  });
 }
 const change=(event:ChangeEvent<HTMLInputElement|HTMLSelectElement>)=>{const {name,value}=event.currentTarget;if(name==='application_number'||name==='jurisdiction')setFormattedNotice(false);setValues(current=>({...current,[name]:value}));};
 const messages={missing:'레코드가 삭제되었거나 현재 접근할 수 없습니다. 내 입력은 이 화면에 남아 있습니다.',conflict:'다른 계정이 먼저 저장했습니다. 최신값과 입력한 값을 확인해 주세요.',invalid:'입력 내용을 확인해 주세요. 작성한 내용은 유지됩니다.',duplicate:'같은 국가에 동일한 출원번호가 이미 등록되어 있습니다. 작성한 내용을 수정해 주세요.',save:'저장하지 못했습니다. 입력 내용과 권한을 확인해 주세요.',network:'연결 오류가 발생했습니다. 특허 목록에서 저장 여부를 확인한 뒤 다시 시도해 주세요.',session:'로그인 상태를 확인할 수 없습니다. 다른 탭에서 로그인 상태를 확인한 뒤 다시 시도해 주세요.'};
 // React may reset form controls after an action returns an error; keep the entered values.
 const application=<div>
    <label>출원번호<input name="application_number" maxLength={100} value={values.application_number} onChange={change} aria-describedby={hintId} placeholder="출원번호가 있다면 입력"/></label>
    <p id={hintId}>{country==='KR'
      ? '한국 특허 출원번호는 일반적으로 13자리입니다. 예: 1020050050026'
      : '해당 관할의 출원번호를 입력하세요. 공개번호와 등록번호는 별도 항목입니다.'}
     {compactRegistration && (!number || !/^[A-Z]{2}$/.test(country)) && ' 국가 코드와 출원번호를 모두 입력하면 중복 확인을 사용할 수 있습니다.'}</p>
    <div className={compactRegistration ? "reg-number-actions" : undefined}>
    {suggestedNumber && <button className="reg-secondary" type="button" onClick={()=>{
     setValues(current=>({...current,application_number:suggestedNumber}));setFormattedNotice(true);
    }}>숫자만 남기기: {suggestedNumber}</button>}
    <button type="button" onClick={checkNumber} disabled={checking || !number || !/^[A-Z]{2}$/.test(country)}>
     {checking?'확인 중…':'중복 확인'}
    </button>
    </div>
    {formattedNotice && country==='KR' && <p role="status">출원번호를 숫자 13자리로 정리했습니다.</p>}
    <div role="status">
     {result?.status==='clear' && <p>이 조직에서 같은 관할과 출원번호로 등록된 특허를 찾지 못했습니다.</p>}
     {result?.status==='duplicate' && <p>이미 등록된 특허가 있습니다. <Link href={`/account/organizations/${org}/patents/${result.match.id}`}>{result.match.title}</Link></p>}
     {result?.status==='invalid' && <p>관할과 출원번호를 확인해 주세요.</p>}
     {result?.status==='unavailable' && <p>중복 여부를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.</p>}
    </div>
   </div>;
 const rightsFields=<><label>공개번호<input name="publication_number" maxLength={100} value={values.publication_number} onChange={change} placeholder="공개번호가 있다면 입력"/></label>
   <label>등록번호<input name="registration_number" maxLength={100} value={values.registration_number} onChange={change} placeholder="등록번호가 있다면 입력"/></label>
   <label>권리자<input name="rights_holder" maxLength={500} value={values.rights_holder} onChange={change} placeholder="여러 명이면 쉼표로 구분"/></label>
   <label className="dcf-field-wide">발명자<input name="inventors" maxLength={500} value={values.inventors} onChange={change} placeholder="여러 명이면 쉼표로 구분"/></label>
 </>;
 const dates=<fieldset className="valuation-fieldset" disabled={pending||!!conflict}><legend>날짜와 법적 상태</legend><div className="dcf-field-grid">
   <label>우선일<input name="priority_date" type="date" value={values.priority_date} onChange={change}/></label>
   <label>출원일<input name="filing_date" type="date" value={values.filing_date} onChange={change}/></label>
   <label>법적 상태<select name="legal_status" value={values.legal_status} onChange={change}>{Object.entries(statusLabels).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
   <label>상태 확인일<input name="verified_date" type="date" value={values.verified_date} onChange={change}/></label>
   <label className="dcf-field-wide">정보 출처<input name="source" maxLength={500} value={values.source} onChange={change} placeholder="예: 특허공보, 내부 검토"/></label>
  </div><p>법적 상태는 입력한 정보이며, 공식 확인 결과를 뜻하지 않습니다.</p></fieldset>;
 return <form action={formAction} className="patent-form" aria-busy={pending} onReset={event=>event.preventDefault()}>
  {state.error && (state.error!=='conflict'||conflict) && <p className="form-message" role="alert">{messages[state.error]}</p>}
  {conflict&&<AssetConflictReview key={conflict.version} base={baseline} mine={values} latest={conflict} groups={patentEditGroups} labels={patentEditLabels}
   display={(key,value)=>key==='family'?(families.find(f=>f.id===value)?.name??(value?'현재 목록 밖의 패밀리':'연결하지 않음')):key==='legal_status'?(statusLabels[value]??value):(value||'미입력')}
   onApply={merged=>{setBaseline(conflict.values as typeof baseline);setValues(merged as typeof values);setVersion(conflict.version);setRevised(true);}}/>}
  {revised&&!conflict&&<p role="status">비교 결과를 편집 화면에 반영했습니다. 아직 저장되지 않았습니다.</p>}
  {asset&&<input type="hidden" name="edit_version" value={version}/>}
  <input type="hidden" name="organization" value={org}/>{returnContext && <input type="hidden" name="return_context" value={returnContext}/>}{asset && <input type="hidden" name="asset" value={asset.id}/>}
  <fieldset className="valuation-fieldset" disabled={pending||!!conflict}><legend>특허 기본 정보</legend><div className="dcf-field-grid">
   <label className="dcf-field-wide">발명의 명칭<input name="title" maxLength={300} value={values.title} onChange={change} required/></label>
   <div className="reg-field">
    <label>관할 국가 코드<select name="jurisdiction" value={values.jurisdiction} onChange={change} required>
     <PatentJurisdictionOptions placeholder="관할을 선택하세요" current={values.jurisdiction||baseline.jurisdiction}/>
    </select></label>
   </div>
   <div className="reg-field">
    {compactRegistration && families.length>0 && <label>패밀리 이름으로 검색
     <input type="search" value={familyQuery} onChange={event=>setFamilyQuery(event.target.value)} aria-describedby={familyHintId} placeholder="패밀리명 일부 입력" maxLength={200}/>
    </label>}
    <label>특허 패밀리<select name="family" value={values.family} onChange={change}><option value="">연결하지 않음</option>{values.family&&!families.some(f=>f.id===values.family)&&<option value={values.family}>현재 연결된 패밀리</option>}{(compactRegistration?visibleFamilies:families).map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
    {compactRegistration && families.length>0 && <p id={familyHintId} className="reg-field-hint" role="status">{familyKeyword ? (matchingFamilies.length ? `검색 결과 ${matchingFamilies.length}개` : '일치하는 패밀리 없음') : `불러온 패밀리 ${families.length}개`}</p>}
   </div>
  </div></fieldset>
  <fieldset className="valuation-fieldset" disabled={pending||!!conflict}><legend>{compactRegistration ? "출원번호 (선택)" : "특허 번호와 권리 관계"}</legend><div className="dcf-field-grid">
   {application}
   {!compactRegistration && rightsFields}
  </div></fieldset>
  {compactRegistration ? <details className="reg-disclosure"><summary>추가 정보 입력 (선택)</summary>
    <fieldset className="valuation-fieldset" disabled={pending||!!conflict}><legend>공개·등록번호와 권리 관계</legend><div className="dcf-field-grid">{rightsFields}</div></fieldset>
    {dates}
   </details> : dates}
  {!reportDirty&&<UnsavedChangesStatus active={shouldWarn}/>}
  <div className={compactRegistration ? 'reg-form-actions' : undefined}>
   <SubmitButton disabled={!!conflict}>{asset ? '변경 저장' : '특허 등록'}</SubmitButton>
   {compactRegistration && !asset && <button className="reg-secondary" type="submit" name="save_intent" value="next" disabled={pending}>등록 후 계속 입력</button>}
   {cancelHref && <Link href={cancelHref}>취소</Link>}
  </div>
 </form>;
}
