import '../../../../../src/app/workspace-lightning.css';
import '../../../../../src/app/account/marketplace/marketplace.css';
import { CatalogCompare } from '../../../../../src/app/account/marketplace/catalog-compare';
import { CatalogFiltersView,CatalogPagination } from '../../../../../src/app/account/marketplace/catalog-tools';
import { ListingDraftEditor } from '../../../../../src/app/account/organizations/[id]/patents/[assetId]/marketplace/draft-editor';
import { ListingReviewPath } from '../../../../../src/app/account/organizations/[id]/patents/[assetId]/marketplace/review-path';
import { readCatalogFilters,type CatalogListing,type AssetListing,type ListingDraftFeedback } from '../../../../../src/domain/marketplace/listings';

async function save(_state:ListingDraftFeedback,form:FormData):Promise<ListingDraftFeedback>{
 'use server';
 return {error:String(form.get('headline')).includes('충돌')?'stale':'invalid'};
}
const listings:CatalogListing[]=['제품 보관 개선','필름 코팅 기술','공정 효율 개선','식품 품질 유지'].map((headline,i)=>({
 listing_id:'example-'+i,headline,summary:'적용 분야 검토에 사용할 예시입니다.',category:i===1?'materials':'food',mode:i===1?'assignment':'either',rights_status:i===2?'pending':'granted',
}));
const draft:AssetListing={...listings[0],stage:'draft',revision:1,can_approve:true,eligible:true};
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
 const query=await searchParams,filters=readCatalogFilters(query);
 return <div className="workspace"><div className="workspace-content"><main className="auth-page"><div className="auth-card patent-card market-workspace">
  <h1>IP 거래 미리보기</h1>
  {query.view==='draft' ? <><ListingReviewPath listing={{...draft,can_approve:query.role!=='editor'}}/>
   <ListingDraftEditor listing={draft} save={save}>{query.role!=='editor'&&<button type="button">저장본 승인 후 게시</button>}</ListingDraftEditor></>:
   <><CatalogFiltersView filters={filters}/><CatalogCompare listings={listings}/><CatalogPagination filters={filters} hasNext/></>}
 </div></main></div></div>;
}
