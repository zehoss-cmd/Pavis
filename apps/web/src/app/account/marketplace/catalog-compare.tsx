'use client';

import { useState } from 'react';
import { categories,modes,publicRights,type CatalogListing } from '@/domain/marketplace/listings';
import { ListingCard } from './listing-card';

export function CatalogCompare({listings}:{listings:CatalogListing[]}){
 const [chosen,setChosen]=useState<string[]>([]);
 const [open,setOpen]=useState(false);
 const selected=listings.filter(listing=>chosen.includes(listing.listing_id));
 return <>
  {listings.length>=2&&<div className="market-compare-toolbar">
   <p role="status">현재 페이지에서 {selected.length}/3건 선택</p>
   <div><button type="button" disabled={selected.length<2} onClick={()=>setOpen(old=>!old)} aria-expanded={open} aria-controls="market-comparison">{open?'비교 닫기':'선택한 거래 비교'}</button>
   {selected.length>0&&<button type="button" onClick={()=>{setChosen([]);setOpen(false);}}>선택 해제</button>}</div>
  </div>}
  <div id="market-comparison">
   {open&&selected.length>=2&&<section className="market-compare" aria-label="거래 제안 비교">
    {selected.map(item=><article key={item.listing_id}><h3>{item.headline}</h3><dl>
     <div><dt>기술 분야</dt><dd>{categories[item.category]}</dd></div><div><dt>거래 형태</dt><dd>{modes[item.mode]}</dd></div>
     <div><dt>권리 상태</dt><dd>{publicRights[item.rights_status]}</dd></div>
    </dl><p className="market-description">{item.summary}</p></article>)}
   </section>}
  </div>
  <div className="market-listings">
   {listings.map(item=><div key={item.listing_id} className="market-entry"><ListingCard listing={item}/>
    {listings.length>=2&&<label><input type="checkbox" aria-label={item.headline+' 비교에 추가'}
     disabled={!chosen.includes(item.listing_id)&&selected.length>=3} checked={chosen.includes(item.listing_id)}
     onChange={event=>{const checked=event.currentTarget.checked;setChosen(old=>{
      const visible=old.filter(id=>listings.some(listing=>listing.listing_id===id));
      return checked&&visible.length<3?[...visible,item.listing_id]:visible.filter(id=>checked||id!==item.listing_id);
     });if(!checked&&selected.length<=2)setOpen(false);}}/>
     비교에 추가</label>}
   </div>)}
  </div>
 </>;
}
