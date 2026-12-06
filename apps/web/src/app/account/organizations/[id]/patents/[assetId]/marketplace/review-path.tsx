import { listingReviewStep,type AssetListing } from '@/domain/marketplace/listings';

export function ListingReviewPath({listing}:{listing:AssetListing}){
 const current=listingReviewStep(listing);
 return <section className="market-review-panel" aria-labelledby="market-review-stage">
  <h2 id="market-review-stage">게시 진행 상태</h2>
  <ol className="market-path">{['비공개 초안','관리자 검토','거래 목록 게시'].map((label,index)=><li key={label} aria-current={index+1===current.step?'step':undefined}>{index+1}. {label}</li>)}</ol>
  <p><strong>{current.label}</strong> · {current.hint}</p>
 </section>;
}
