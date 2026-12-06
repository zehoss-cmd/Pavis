import {SubmitButton} from '@/components/submit-button';
import Link from '@/components/navigation-link';
import {ConfirmSubmit} from '@/components/confirm-submit';
import {linkedPortfolioPageInfo} from '@/domain/portfolios/detail';
import {portfolioChoiceFields,type PortfolioChoiceField} from '@/lib/portfolios/pagination';

export type PortfolioDetailContext={page:number;choicePage:number;assetQuery:string;choiceField:PortfolioChoiceField;returnContext:string};
export function PortfolioDetailContextFields({context,includeChoicePage=true}:{context:PortfolioDetailContext;includeChoicePage?:boolean}) {
 return <>{context.returnContext&&<input type="hidden" name="return_portfolios" value={context.returnContext}/>}
  {context.page>1&&<input type="hidden" name="page" value={context.page}/>}
  {includeChoicePage&&<>
   {context.choicePage>1&&<input type="hidden" name="choice_page" value={context.choicePage}/>}
   {context.assetQuery&&<input type="hidden" name="asset_query" value={context.assetQuery}/>}
   {context.choiceField!=='title'&&<input type="hidden" name="asset_field" value={context.choiceField}/>}
  </>}
 </>;
}
export function PortfolioChoiceSearch({context,resetHref}:{context:PortfolioDetailContext;resetHref:string}) {
 return <form key={context.choiceField+':'+context.assetQuery} method="get" className="pavis-portfolio-choice-search portfolio-asset-search" aria-label="연결할 특허 검색 조건">
  <PortfolioDetailContextFields context={context} includeChoicePage={false}/>
  <label>검색 기준<select name="asset_field" defaultValue={context.choiceField}>{Object.entries(portfolioChoiceFields).map(([field,label])=><option key={field} value={field}>{label}</option>)}</select></label>
  <label>연결할 특허 검색<input type="search" name="asset_query" maxLength={100} defaultValue={context.assetQuery} placeholder="특허명 또는 출원번호"/></label>
  <SubmitButton>특허 검색</SubmitButton><Link href={resetHref}>검색 초기화</Link>
 </form>;
}
export function PortfolioLinkedSummary({total,page,shown}:{total:number;page:number;shown:number}) {
 const info=linkedPortfolioPageInfo(total,page,shown);
 const korean=new Intl.NumberFormat('ko-KR');
 return <p aria-label="연결된 특허 집계">연결된 특허 총 {korean.format(total)}건{shown>0&&` · ${korean.format(info.from)}–${korean.format(info.to)}번째 표시`}
  {info.capped&&' · 최대 1,000페이지까지 표시'}</p>;
}
export function PortfolioDetachButton({label}:{label:string}) {
 return <ConfirmSubmit message={`‘${label}’ 특허를 포트폴리오에서 연결 해제할까요? 특허 레코드는 삭제되지 않습니다.`}>연결 해제</ConfirmSubmit>;
}
