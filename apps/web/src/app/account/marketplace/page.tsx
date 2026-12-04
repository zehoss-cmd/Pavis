import Link from '@/components/navigation-link';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { type CatalogListing } from '@/domain/marketplace/listings';
import { ListingCard } from './listing-card';

export default async function Marketplace({searchParams}:{searchParams:Promise<{page?:string}>}) {
 const {page:requested}=await searchParams;
 const page=typeof requested==='string' && /^\d{1,3}$/.test(requested)?Math.min(100,Math.max(1,Number(requested))):1;
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)redirect('/login');
 const {data,error}=await supabase.rpc('marketplace_catalog',{p_offset:(page-1)*25});
 const listings=(data??[]) as CatalogListing[];
 return <main className="auth-page">
  <Link href="/account" className="logo">◈ <span>PAVIS</span></Link>
  <div className="auth-card patent-card">
   <p className="eyebrow">MARKETPLACE · PILOT</p><h1>IP 거래 목록</h1>
   <p>권리자 측에서 승인한 거래용 정보만 표시합니다. 상세 권리 정보는 표시하지 않습니다.</p>
   {error ? <p role="alert" className="form-message">{error.code==='42501'?'활성 조직에 소속된 회원만 거래 목록을 볼 수 있습니다.':'거래 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'}</p> :
     <section aria-labelledby="marketplace-results">
      <h2 id="marketplace-results">거래 제안</h2>
      {listings.length===0?<p>이 페이지에 게시된 거래 제안이 없습니다.</p>:listings.slice(0,25).map(listing=><ListingCard key={listing.listing_id} listing={listing}/>)}
      {(page>1||(page<100&&listings.length>25))&&<nav className="patent-actions" aria-label="거래 목록 페이지">
       {page>1&&<Link href={`/account/marketplace?page=${page-1}`}>이전 페이지</Link>}
       {page<100&&listings.length>25&&<Link href={`/account/marketplace?page=${page+1}`}>다음 페이지</Link>}
      </nav>}
     </section>}
  </div>
 </main>;
}
