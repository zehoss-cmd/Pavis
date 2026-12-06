import Link from '@/components/navigation-link';
import {LoadError} from '@/components/load-error';
import type {patentAccess} from '@/lib/patents/access';
import {linkedPortfolioPage,linkedPortfolioSize,linkedPortfolioMaxPage,linkedPortfolioPageHref} from '@/domain/patents/record-review';
import styles from './record-review.module.css';

export async function LinkedPortfolios({organization,asset,supabase,requested,productPage,context}:{
 organization:string;asset:string;supabase:Awaited<ReturnType<typeof patentAccess>>['supabase'];
 requested:unknown;productPage:unknown;context:string;
}){
 const page=linkedPortfolioPage(requested);
 const buildHref=(target:number)=>linkedPortfolioPageHref(context,productPage,target);
 const buildQuery=(head=false)=>supabase.from('patent_portfolio_assets').select('portfolio_id,patent_portfolios(id,name)',{count:'exact',head})
  .eq('organization_id',organization).eq('asset_id',asset);
 const result=await buildQuery().order('created_at',{ascending:false}).order('id',{ascending:false}).range((page-1)*linkedPortfolioSize,page*linkedPortfolioSize-1);
 const recovery=result.status===416&&page>1?await buildQuery(true):null;
 const {error,count}=recovery??result;
 if(error||count===null)return <section id="linked-portfolios" className={styles.portfolio}><h2>관련 포트폴리오</h2><LoadError message="연결된 포트폴리오를 불러오지 못했습니다."/></section>;
 const rows=result.data??[];
 const last=Math.min(linkedPortfolioMaxPage,Math.max(1,Math.ceil(count/linkedPortfolioSize)));
 return <section id="linked-portfolios" className={styles.portfolio}>
  <h2>관련 포트폴리오</h2>
  <p>이 특허가 포함된 포트폴리오 {count.toLocaleString('ko-KR')}개</p>
  {rows.length?<ul className="asset-list" aria-label="이 특허가 포함된 포트폴리오">{rows.map(row=>{
   const portfolio=Array.isArray(row.patent_portfolios)?row.patent_portfolios[0]:row.patent_portfolios;
   return portfolio?<li key={row.portfolio_id}><Link href={`/account/organizations/${organization}/portfolios/${row.portfolio_id}`} prefetch={false}>
     <strong>{portfolio.name}</strong></Link></li>:null;
  })}</ul>:page>1?<p>이 페이지에 포트폴리오가 없습니다. <Link href={buildHref(last)}>마지막 페이지로</Link></p>
   :<p>이 특허가 포함된 포트폴리오가 없습니다.</p>}
  {rows.length>0&&(page>1||page<last)&&<nav className="patent-pagination" aria-label="관련 포트폴리오 페이지">
   {page>1&&<Link href={buildHref(page-1)}>이전</Link>}<span>{page}페이지</span>{page<last&&<Link href={buildHref(page+1)}>다음</Link>}
  </nav>}
  {page===linkedPortfolioMaxPage&&count>linkedPortfolioMaxPage*linkedPortfolioSize&&<p>표시 가능한 페이지 한도입니다.</p>}
 </section>;
}
