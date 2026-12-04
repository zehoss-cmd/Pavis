import Link from '@/components/navigation-link';
import { SubmitButton } from '@/components/submit-button';
import { ConfirmSubmit } from '@/components/confirm-submit';
import { patentAccess } from '@/lib/patents/access';
import { categories, modes, stages, type AssetListing } from '@/domain/marketplace/listings';
import { ListingCard } from '@/app/account/marketplace/listing-card';
import { notFound } from 'next/navigation';
import { moveListing, saveListing } from './actions';

export default async function ManageListing({params,searchParams}:{
 params:Promise<{id:string;assetId:string}>;
 searchParams:Promise<{error?:string;status?:string}>;
}) {
 const {id,assetId}=await params;
 if(!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(assetId))notFound();
 const {supabase,canWrite}=await patentAccess(id);
 if(!canWrite)notFound();
 const [flags,result]=await Promise.all([searchParams,supabase.rpc('marketplace_listing_for_asset',{p_org:id,p_asset:assetId}).maybeSingle()]);
 if(!result.error&&!result.data)notFound();
 const listing=result.data as AssetListing|null;
 return <main className="auth-page">
  <Link href={`/account/organizations/${id}/patents/${assetId}`} className="logo">◈ <span>PAVIS</span></Link>
  <div className="auth-card patent-card">
   <p className="eyebrow">MARKETPLACE · INTERNAL</p><h1>거래 게시물 관리</h1>
   <p>특허대장은 비공개로 유지됩니다. 아래에 별도로 작성하고 관리자가 승인한 정보만 거래 목록에 표시됩니다.</p>
   {flags.error&&<p role="alert" className="form-message">{flags.error==='stale'?'게시물이 바뀌었습니다. 현재 내용을 확인한 후 다시 진행하세요.':flags.error==='invalid'?'공개 요건, 입력 길이 및 식별 정보 포함 여부를 확인하세요.':'저장하지 못했습니다. 조직 권한과 게시 상태를 확인하세요.'}</p>}
   {flags.status&&<p role="status" className="form-message">{flags.status==='publish'?'거래 목록에 게시했습니다.':flags.status==='withdraw'?'게시를 중단했습니다.':'비공개 초안을 저장했습니다.'}</p>}
   {result.error&&<p role="alert" className="form-message">거래 게시물 정보를 불러올 수 없습니다.</p>}
   {listing&&<>
    <p><strong>상태:</strong> {listing.stage?stages[listing.stage]:'미작성'}</p>
    {!listing.eligible&&<p>게시하려면 공개번호가 기록된 공개 출원 또는 공개번호·등록번호 중 하나가 기록된 등록 특허여야 합니다. 초안은 저장할 수 있습니다.</p>}
    {listing.stage!=='published'&&<form action={saveListing.bind(null,id,assetId)}>
     <input type="hidden" name="revision" value={listing.revision}/>
     <label>기술 분야<select name="category" required defaultValue={listing.category??''}><option value="" disabled>선택</option>{Object.entries(categories).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
     <label>거래 형태<select name="mode" required defaultValue={listing.mode??''}><option value="" disabled>선택</option>{Object.entries(modes).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
     <label>익명 제목<input name="headline" required minLength={4} maxLength={80} defaultValue={listing.headline??''}/></label>
     <label>거래용 요약<textarea name="summary" required minLength={16} maxLength={500} rows={5} defaultValue={listing.summary??''} aria-describedby="listing-privacy"/></label>
     <p id="listing-privacy">해결하는 문제와 적용 분야만 적으세요. 정확한 발명 명칭, 특허번호, 회사명·발명자명, 연락처, 내부 자료는 넣지 마세요.</p>
     <SubmitButton>비공개 초안 저장</SubmitButton>
    </form>}
    {listing.category&&listing.mode&&listing.headline&&listing.summary&&(listing.rights_status==='pending'||listing.rights_status==='granted')&&<section aria-labelledby="listing-preview">
     <h2 id="listing-preview">저장된 게시물 미리보기</h2>
     <ListingCard listing={{category:listing.category,mode:listing.mode,headline:listing.headline,summary:listing.summary,rights_status:listing.rights_status}}/>
    </section>}
    {listing.stage==='draft'&&!listing.can_approve&&<p>이 초안을 거래 목록에 게시하려면 조직 관리자의 승인이 필요합니다.</p>}
    {listing.stage==='draft'&&listing.eligible&&listing.can_approve&&<form action={moveListing.bind(null,id,assetId,'publish')}>
     <input type="hidden" name="revision" value={listing.revision}/>
     <label><input type="checkbox" name="confirmed" value="yes" required/> 공개된 특허인지와 게시 권한을 확인했습니다. 위 미리보기에는 상대방에게 숨겨야 할 정보가 없습니다.</label>
     <SubmitButton>승인 후 게시</SubmitButton>
    </form>}
    {listing.stage==='published'&&listing.can_approve&&<form action={moveListing.bind(null,id,assetId,'withdraw')}>
     <input type="hidden" name="revision" value={listing.revision}/>
     <ConfirmSubmit message="거래 목록에서 이 게시물을 내릴까요? 다시 게시하려면 초안을 저장하고 승인해야 합니다.">게시 중단</ConfirmSubmit>
    </form>}
   </>}
   <Link href="/account/marketplace" prefetch={false}>거래 목록으로</Link>
  </div>
 </main>;
}
