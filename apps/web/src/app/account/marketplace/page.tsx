import './marketplace.css';
import Link from '@/components/navigation-link';
import { LoadError } from '@/components/load-error';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { catalogHref,readCatalogFilters,type CatalogListing } from '@/domain/marketplace/listings';
import { CatalogFiltersView,CatalogPagination } from './catalog-tools';
import { CatalogCompare } from './catalog-compare';

export default async function Marketplace({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
 const filters=readCatalogFilters(await searchParams);
 const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)redirect('/login');
 const {data,error}=await supabase.rpc('marketplace_catalog_filtered',{p_offset:(filters.page-1)*25,p_category:filters.category,p_mode:filters.mode,p_rights:filters.rights});
 const listings=(data??[]) as CatalogListing[];
 const filtered=Boolean(filters.category||filters.mode||filters.rights);
 return <main className="auth-page">
  <Link href="/account" className="logo">◈ <span>PAVIS</span></Link>
  <div className="auth-card patent-card market-workspace">
   <p className="eyebrow">MARKETPLACE · PILOT</p><h1>IP 거래 목록</h1>
   <p>승인된 익명 거래 제안만 표시합니다. 특허번호, 회사명 등 상세 권리 정보는 포함되지 않습니다.</p>
   {error ? error.code==='42501'?<div role="alert"><p>활성 조직에 소속된 회원만 거래 목록을 볼 수 있습니다.</p><Link href="/account">내 조직 확인</Link></div>
    :<LoadError message="거래 목록을 불러오지 못했습니다."/> :
    <>
     <CatalogFiltersView key={catalogHref(filters,1)} filters={filters}/>
     <section aria-labelledby="marketplace-results">
      <h2 id="marketplace-results">거래 제안</h2>
      {listings.length>0 ? <CatalogCompare key={catalogHref(filters)} listings={listings.slice(0,25)}/> :
       <div className="market-empty"><p>{filters.page>1?'이 페이지에 거래 제안이 없습니다.':filtered?'선택한 조건과 일치하는 거래 제안이 없습니다.':'아직 게시된 거래 제안이 없습니다.'}</p>
        {filters.page>1?<Link href={catalogHref(filters,1)}>같은 조건의 첫 페이지로</Link>:filtered&&<Link href="/account/marketplace">모든 거래 제안 보기</Link>}</div>}
      <CatalogPagination filters={filters} hasNext={filters.page<100&&listings.length>25}/>
     </section>
    </>}
  </div>
 </main>;
}
