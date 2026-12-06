'use client';

import {createContext,useContext,useId,useMemo,useState,type ReactNode} from 'react';
import type {Product} from '@/domain/products/validation';
import {productCompareCells,productComparisonLimit,toggleProductComparison} from '@/domain/products/list-comparison';
import Link from '@/components/navigation-link';

type Selection={selected:string[];toggle:(id:string)=>void};
const comparison= createContext<Selection|null>(null);
export function ProductComparisonCheck({product}:{product:Product}) {
 const state=useContext(comparison);
 const selected=state?.selected.includes(product.id)??false;
 return <label className="pavis-product-pick">
  <input type="checkbox" aria-label={`${product.name} 비교 선택`} checked={selected} disabled={!state||(!selected&&state.selected.length>=productComparisonLimit)}
    onChange={()=>state?.toggle(product.id)}/>
  <span aria-hidden="true">비교</span>
 </label>;
}
type ComparedProduct={product:Product;href:string};
export function ProductListWorkspace({products,children}:{products:ComparedProduct[];children:ReactNode}) {
 const [selected,setSelected]=useState<string[]>([]);
 const [expanded,setExpanded]=useState(false);
 const sectionId=useId();
 const authorized=useMemo(()=>new Set(products.map(({product})=>product.id)),[products]);
 const selectedRows=selected.map(id=>products.find(({product})=>product.id===id)).filter((row):row is ComparedProduct=>Boolean(row));
 return <comparison.Provider value={{selected,toggle:id=>setSelected(previous=>toggleProductComparison(previous,id,authorized))}}>
  <section aria-label="제품 비교" className="pavis-product-compare">
   <div className="pavis-product-compare-controls">
    <button type="button" disabled={selectedRows.length<2} aria-expanded={expanded&&selectedRows.length>=2} aria-controls={sectionId}
      className="asset-overview-link" onClick={()=>setExpanded(!expanded)}>{expanded&&selectedRows.length>=2?'비교 접기':'비교 보기'}</button>
    {selected.length>0&&<button type="button" className="asset-overview-link" onClick={()=>{setSelected([]);setExpanded(false);}}>선택 지우기</button>}
    <span aria-live="polite">{selectedRows.length}개 선택 · 최대 {productComparisonLimit}개</span>
   </div>
   <p>현재 페이지에서 제품 2~3개를 선택해 나란히 확인할 수 있습니다.</p>
   <div id={sectionId} hidden={!expanded||selectedRows.length<2}>
    <div className="pavis-product-table-scroll" role="region" aria-label="제품 비교표 가로 스크롤" tabIndex={0}>
     <table className="pavis-product-data-table" aria-label="선택한 제품 비교표">
      <thead><tr><th scope="col">비교 항목</th>{selectedRows.map(({product,href})=><th scope="col" key={product.id}><Link href={href}>{product.name}</Link></th>)}</tr></thead>
      <tbody>{([['launch','출시연도'],['year','매출 기준연도'],['amount','매출액'],['currency','매출 통화']] as const).map(([field,label])=>
       <tr key={field}><th scope="row">{label}</th>{selectedRows.map(({product})=><td key={product.id}>{productCompareCells(product)[field]}</td>)}</tr>)}</tbody>
     </table>
    </div>
    <p>매출은 각 제품의 기준연도와 원 통화로 표시합니다. 다른 통화나 연도의 금액은 환산·합산하지 않습니다.</p>
   </div>
  </section>
  {children}
 </comparison.Provider>;
}

export function CompactProductTable({children}:{children:ReactNode}) {
 return <div className="pavis-product-table-scroll" role="region" aria-label="제품 목록 표 가로 스크롤" tabIndex={0}>
  <table className="pavis-product-data-table pavis-product-compact-table" aria-label="제품 목록 표">
   <thead><tr><th scope="col">비교 선택</th><th scope="col">제품명</th><th scope="col">출시연도</th><th scope="col">매출 기준연도</th><th scope="col">매출액</th><th scope="col">통화</th><th scope="col">작업</th></tr></thead>
   <tbody>{children}</tbody>
  </table>
 </div>;
}
