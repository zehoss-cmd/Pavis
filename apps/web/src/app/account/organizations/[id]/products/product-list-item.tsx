import { ProductMissingLabel } from './product-list-workspace';
import { productListSummary } from '@/domain/products/list-summary';
import Link from '@/components/navigation-link';
import { ConfirmSubmit } from '@/components/confirm-submit';
import type { Product } from '@/domain/products/validation';
import { previousRevenueYear, productDetailContext, type RevenueFilter } from '@/domain/products/revenue-filter';
import { deleteProduct } from './actions';

type ProductItemProps={org:string;product:Product;canWrite:boolean;q:string;filter:RevenueFilter;page:number;options?:string;previousYear?:number;action?:(form:FormData)=>Promise<void>};

export function ProductListActions({detail,org,product,canWrite,q,filter,page,options,previousYear=previousRevenueYear(new Date()),action=deleteProduct}:ProductItemProps&{detail:string}) {
 const {needsRevenue}=productListSummary(product,previousYear);
 return <div className="product-list-actions"><Link className="product-edit-button" href={`${detail}#valuation-readiness`} aria-label={`${product.name} 평가 준비 현황`}>평가 준비</Link>{canWrite&&<><Link className="product-edit-button" href={`${detail}#edit-product`}>{needsRevenue?'매출 보완':'수정'}</Link><form action={action} aria-label={`${product.name} 삭제`}><input type="hidden" name="organization" value={org}/><input type="hidden" name="product" value={product.id}/><input type="hidden" name="return_to_list" value="1"/><input type="hidden" name="return_query" value={q}/><input type="hidden" name="return_revenue" value={filter}/><input type="hidden" name="return_options" value={options}/><input type="hidden" name="return_page" value={page}/><ConfirmSubmit message={`제품 “${product.name}”을 삭제할까요? 삭제 후 30일 동안 휴지통에서 복구할 수 있습니다. 연결된 특허가 있으면 먼저 연결을 해제해 주세요.`}>삭제</ConfirmSubmit></form></>}</div>;
}
export function ProductListItem({selection,...props}:ProductItemProps&{selection?:React.ReactNode}) {
 const {org,product,q,filter,page,options,previousYear=previousRevenueYear(new Date())}=props;
 const context=productDetailContext(q,filter,String(page),options).toString();
 const detail=`/account/organizations/${org}/products/${product.id}${context?`?${context}`:''}`;
 const {launch,revenue,outdated}=productListSummary(product,previousYear);
 return <li className="product-list-item">{selection}<Link className="product-list-summary" href={detail}><strong>{product.name}</strong><ProductMissingLabel product={product}/><span>{launch} · {revenue}{outdated&&' · 기준연도 확인'}</span></Link><ProductListActions {...props} detail={detail}/></li>;
}
