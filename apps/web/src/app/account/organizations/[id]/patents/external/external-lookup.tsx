'use client';

import {useActionState,useCallback,useEffect,useRef,useState} from 'react';
import {patentTestRecords} from '@/lib/patent-providers/test-records';
import {UnsavedChangesStatus} from '@/components/unsaved-changes-status';
import Link from '@/components/navigation-link';
import {lookupPatent} from './actions';
import {lookupNames,normalizeExternalNumber,type LookupProvider} from './lookup-input';
import {LookupReview} from './lookup-review';
import {AssetFormClient} from '../form-client';
import type {Family} from '../form-data';
import type {LookupState,PatentLookup} from '@/lib/patent-providers/types';
import './lookup-review.css';

type Props={org:string;families:Family[];configured:boolean;googleConfigured?:boolean;returnContext?:string;showSample?:boolean;lookup?:typeof lookupPatent};
const errors={
 invalid:'입력한 특허번호 형식을 확인해 주세요.',
 unconfigured:'선택한 제공처의 서버 인증 설정이 필요합니다.',
 provider:'검색 결과를 불러오지 못했습니다. 번호를 확인하거나 직접 등록해 주세요.',
 network:'제공기관에 연결하지 못했습니다. 잠시 후 다시 시도하거나 직접 등록해 주세요.',
 unsupported:'선택한 제공처를 사용할 수 없습니다.',
};

export function ExternalLookup({configured,googleConfigured=false,...props}:Props){
 const [provider,setProvider]=useState<LookupProvider>(!configured&&googleConfigured?'google':'kipris');
 const [drafts,setDrafts]=useState({kipris:false,google:false});
 const reportKipris=useCallback((dirty:boolean)=>setDrafts(current=>current.kipris===dirty?current:{...current,kipris:dirty}),[]);
 const reportGoogle=useCallback((dirty:boolean)=>setDrafts(current=>current.google===dirty?current:{...current,google:dirty}),[]);
 return <>
  <label className="reg-provider" htmlFor="patent-provider">데이터 제공처
   <select id="patent-provider" value={provider} onChange={event=>setProvider(event.target.value==='google'?'google':'kipris')}>
    <option value="kipris">{lookupNames.kipris}</option><option value="google">{lookupNames.google}</option>
   </select>
  </label>
  <p className="pavis-external-provider-note">이 화면에 머무는 동안 제공처별 조회와 작성 내용을 보관합니다. 제공처를 바꿔도 추가 조회하지 않습니다.</p>
  <div role="region" aria-label={lookupNames.kipris+' 조회'} hidden={provider!=='kipris'} inert={provider!=='kipris'}>
   <ProviderLookup {...props} provider="kipris" configured={configured} reportDirty={reportKipris}/>
  </div>
  <div role="region" aria-label={lookupNames.google+' 조회'} hidden={provider!=='google'} inert={provider!=='google'}>
   <ProviderLookup {...props} provider="google" configured={googleConfigured} reportDirty={reportGoogle}/>
  </div>
  <UnsavedChangesStatus active={drafts.kipris||drafts.google}/>
 </>;
}
function ProviderLookup({org,families,returnContext,provider,configured,showSample=false,lookup=lookupPatent,reportDirty}:Props&{
 provider:LookupProvider;reportDirty:(dirty:boolean)=>void;
}){
 const korean=provider==='kipris';
 const [number,setNumber]=useState('');
 const [mode,setMode]=useState<'lookup'|'sample'|'manual'|null>(null);
 const [applied,setApplied]=useState(false);
 const [state,action,pending]=useActionState(lookup,{error:null,result:null} as LookupState);
 const normalized=normalizeExternalNumber(provider,number),valid=Boolean(normalized);
 const manual:PatentLookup={title:'',jurisdiction:korean?'KR':normalized.slice(0,2),
  application_number:korean?normalized:'',publication_number:korean?'':normalized,registration_number:'',
  rights_holder:'',filing_date:'',source:''};
 const result=mode==='lookup'&&!pending?state.result:null;
 const initial=mode==='manual'?manual:mode==='sample'?patentTestRecords[provider]:applied?result:null;
 const editing=Boolean(initial);
 const registrationHeading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{if(applied)registrationHeading.current?.focus();},[applied]);
 const reset=()=>{
  if(window.confirm('이 제공처의 작성 중인 특허 정보가 지워집니다. 새 조회를 준비할까요?')){setMode(null);setApplied(false);}
 };
 return <><form action={action} onSubmit={event=>{
  if(editing||!configured||!valid||pending){event.preventDefault();return;}
  setApplied(false);setMode('lookup');
 }} className="patent-form">
  <input type="hidden" name="organization" value={org}/><input type="hidden" name="provider" value={provider}/>
  <input type="hidden" name="number" value={normalized}/>
  <p>{korean?(configured?'KIPRIS API 키 설정됨':'KIPRIS API 키 설정 필요'):(configured?'Google Cloud 인증 설정됨':'Google Cloud 프로젝트와 서비스 계정 설정 필요')}</p>
  {!korean&&<p>BigQuery 조회당 처리량은 최대 1 GiB이며 사용량에 따라 비용이 발생할 수 있습니다.</p>}
  <label>{korean?'한국 출원번호':'공개번호'}<input value={number} readOnly={pending||editing}
   onChange={event=>{setNumber(event.target.value);setMode(null);setApplied(false);}} inputMode={korean?'numeric':'text'}
   placeholder={korean?'예: KR 10-2005-0050026':'예: US-7650331-B1'} maxLength={72} required/></label>
  {normalized&&<p className="pavis-external-exact" aria-live="polite">조회에 사용할 번호: <strong>{normalized}</strong></p>}
  <button disabled={pending||!configured||!valid||editing}>{pending?'조회 중...':'특허 조회'}</button>
  {number&&!valid&&<p>번호 부분만 붙여넣거나 예시 형식으로 입력해 주세요.</p>}
  {mode==='lookup'&&!pending&&state.error&&<p role="alert">{errors[state.error]}</p>}
  {!korean&&<p>출처: Google Patents Public Data, IFI CLAIMS Patent Services / Google, CC BY 4.0.</p>}
 </form>
 {valid&&<Link prefetch={false} className="asset-overview-link"
   href={`/account/organizations/${org}/patents?${new URLSearchParams({field:korean?'application_number':'publication_number',q:normalized,country:manual.jurisdiction})}`}>
   조직에 등록된 특허 찾기
 </Link>}
 {!editing&&<>
  <p>{!configured?'이 제공처는 아직 연결되지 않았습니다. 번호를 입력해 직접 등록하거나 다른 제공처를 선택할 수 있습니다.':'조회하지 않고 입력한 번호로 직접 등록할 수도 있습니다.'}</p>
  <button type="button" disabled={pending||!valid} onClick={()=>setMode('manual')}>입력한 번호로 직접 등록</button>
  {showSample&&<button type="button" disabled={pending} onClick={()=>setMode('sample')}>[TEST] 예시 레코드 열기</button>}
 </>}
 {editing&&<button type="button" onClick={reset}>새 조회 준비</button>}
 {result&&<LookupReview result={result} provider={provider} applied={applied} onApply={()=>setApplied(true)}/>}
 {initial&&<section><h2 ref={registrationHeading} tabIndex={-1}>{mode==='manual'?'특허 정보 직접 입력':mode==='sample'?'[TEST] 등록 미리보기':'가져온 정보 수정'}</h2>
  <p>{mode==='sample'?'연습용 합성 데이터입니다. 특허 등록을 누르면 현재 조직에 저장됩니다.':'명칭과 정보 출처를 확인하고 등록해 주세요.'}</p>
  <AssetFormClient key={mode+initial.application_number+initial.publication_number} org={org} families={families} initial={initial}
   returnContext={returnContext} reportDirty={reportDirty}/>
 </section>}
 </>;
}
