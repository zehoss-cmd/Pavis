'use client';

import { useActionState,useState } from 'react';
import { SubmitButton } from '@/components/submit-button';
import { categories,modes,type AssetListing,type ListingDraftFeedback,type ListingContent } from '@/domain/marketplace/listings';
import { ListingCard } from '@/app/account/marketplace/listing-card';

const errorText={
 invalid:'입력 길이와 공개 가능한 내용인지 확인하세요. 특허번호, 회사명, 발명자명과 연락처는 제거해 주세요.',
 stale:'다른 변경이 먼저 저장됐습니다. 입력은 남아 있습니다. 필요한 내용을 복사한 뒤 새로고침해 저장본과 비교하세요.',
 write:'초안을 저장하지 못했습니다. 입력은 남아 있으니 잠시 후 다시 시도해 주세요.',
} as const;

export function ListingDraftEditor({listing,save,children}:{
 listing:AssetListing;save:(state:ListingDraftFeedback,form:FormData)=>Promise<ListingDraftFeedback>;children?:React.ReactNode;
}){
 const [feedback,submit]=useActionState(save,{error:null});
 const [fields,setFields]=useState({category:listing.category??'',mode:listing.mode??'',headline:listing.headline??'',summary:listing.summary??''});
 const [preview,setPreview]=useState(false);
 const dirty=fields.category!==(listing.category??'')||fields.mode!==(listing.mode??'')||fields.headline!==(listing.headline??'')||fields.summary!==(listing.summary??'');
 const headline=fields.headline.trim(),summary=fields.summary.trim();
 const fieldsReady=!!fields.category&&!!fields.mode&&headline.length>=4&&summary.length>=16;
 const publicStatus=listing.eligible&&(listing.rights_status==='granted'||listing.rights_status==='pending')?listing.rights_status:null;
 return <>
  <form className="market-draft" action={submit} aria-label="거래 게시물 초안">
   <input type="hidden" name="revision" value={listing.revision}/>
   <div className="market-draft-grid">
    <label>기술 분야<select name="category" required value={fields.category} onChange={e=>setFields({...fields,category:e.currentTarget.value})}><option value="" disabled>선택</option>{Object.entries(categories).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
    <label>거래 형태<select name="mode" required value={fields.mode} onChange={e=>setFields({...fields,mode:e.currentTarget.value})}><option value="" disabled>선택</option>{Object.entries(modes).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
   </div>
   <label htmlFor="market-headline">익명 제목</label>
   <input id="market-headline" name="headline" required minLength={4} maxLength={80} value={fields.headline} onChange={e=>setFields({...fields,headline:e.currentTarget.value})} aria-describedby="market-headline-count listing-privacy"/>
   <small id="market-headline-count">{headline.length}/80자 · 최소 4자</small>
   <label htmlFor="market-summary">거래용 요약</label>
   <textarea id="market-summary" name="summary" required minLength={16} maxLength={500} rows={4} value={fields.summary} onChange={e=>setFields({...fields,summary:e.currentTarget.value})} aria-describedby="market-summary-count listing-privacy"/>
   <small id="market-summary-count">{summary.length}/500자 · 최소 16자</small>
   <p id="listing-privacy">해결하는 문제와 적용 분야만 적으세요. 정확한 발명 명칭, 특허번호, 회사명·발명자명, 연락처, 내부 자료는 넣지 마세요.</p>
   {feedback.error&&<p role="alert" className="form-message">{errorText[feedback.error]}</p>}
   <div className="market-editor-actions"><SubmitButton pendingLabel="저장 중…" disabled={feedback.error==='stale'}>비공개 초안 저장</SubmitButton>
    <button type="button" aria-expanded={preview} aria-controls="market-local-preview" onClick={()=>setPreview(old=>!old)}>{preview?'입력 미리보기 닫기':'입력 미리보기'}</button></div>
  </form>
  <div id="market-local-preview">
   {preview&&<section className="market-review-panel" aria-label="저장 전 미리보기">
    <h2>저장 전 미리보기</h2>
    <p>아직 저장되거나 공개되지 않았습니다. 식별 정보와 게시 요건은 서버에서 별도로 확인합니다.</p>
    {!fieldsReady?<p>두 선택 항목과 제목·요약을 채우면 표시됩니다.</p>:<ListingCard listing={{headline,summary,category:fields.category as ListingContent['category'],mode:fields.mode as ListingContent['mode'],rights_status:publicStatus}}/>}
   </section>}
  </div>
  {dirty&&children&&<p role="status">저장하지 않은 변경이 있어 게시할 수 없습니다. 초안을 저장한 뒤 저장본을 검토하세요.</p>}
  {!dirty&&feedback.error!=='stale'&&children}
 </>;
}
