import Link from '@/components/navigation-link';
import { AssetListPagination } from '@/components/asset-list-pagination';
import { AssetListResults } from '@/components/asset-list-results';
import { ConfirmSubmit } from '@/components/confirm-submit';
import { EmptyState } from '@/components/empty-state';
import { SubmitButton } from '@/components/submit-button';
import { familyListPageQuery, familyListPagination, type FamilyListSort } from '@/lib/patents/family-list';

type FamilyRow={id:string;name:string;updated_at:string};
const time=new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeZone:'Asia/Seoul'});

export function FamilyListResult({path,org,canWrite,rows,count,page,q,sort,manage}:{
 path:string;org:string;canWrite:boolean;rows:FamilyRow[];count:number;page:number;q:string;sort:FamilyListSort;
 manage:(form:FormData)=>void|Promise<void>;
}) {
 const pageInfo=familyListPagination(page,count,rows.length);
 const pageQuery=(number:number)=>familyListPageQuery(q,number,sort);
 const formContext=(family:string,operation:'update'|'delete')=><>
  <input type="hidden" name="organization" value={org}/><input type="hidden" name="family" value={family}/>
  <input type="hidden" name="operation" value={operation}/><input type="hidden" name="q" value={q}/>
  <input type="hidden" name="page" value={page}/><input type="hidden" name="sort" value={sort}/>
 </>;
 return <>
  <AssetListResults searchAnchor="#family-search">{q?'검색 결과':'등록 패밀리'} 전체 {count.toLocaleString('ko-KR')}개
   {rows.length>0&&` · ${pageInfo.first.toLocaleString('ko-KR')}–${pageInfo.lastItem.toLocaleString('ko-KR')}번째 표시`}</AssetListResults>
  {rows.length>0?<ul className="asset-list" aria-label="패밀리 검색 결과">{rows.map(family=><li key={family.id}>
   <Link href={`${path}/${family.id}`} aria-label={`${family.name} 패밀리 연결 특허 보기`}>
    <strong>{family.name}</strong>
    <span>최종 수정 <time dateTime={family.updated_at}>{time.format(new Date(family.updated_at))}</time> (한국 시간)</span>
   </Link>
   {canWrite&&<details name="family-manager">
    <summary>관리 <span className="ipf-visually-hidden">{family.name}</span></summary>
    <form action={manage}>{formContext(family.id,'update')}
     <label>패밀리 이름<input name="name" maxLength={200} defaultValue={family.name} required/></label>
     <SubmitButton>이름 수정</SubmitButton>
    </form>
    <form action={manage}>{formContext(family.id,'delete')}
     <ConfirmSubmit message={`패밀리 “${family.name}”을 삭제할까요? 30일 내에 복구할 수 있으며 연결된 특허가 있으면 삭제되지 않습니다.`}>패밀리 삭제</ConfirmSubmit>
    </form>
   </details>}
  </li>)}</ul>:<EmptyState title={q?'검색 결과가 없습니다':'아직 만든 패밀리가 없습니다'}
   description={q?'이름을 다시 확인하거나 검색 조건을 초기화해 주세요.':canWrite?'패밀리를 만들어 관련 특허를 묶어 보세요.':'패밀리 생성은 조직 관리자 또는 IP 관리자에게 문의해 주세요.'}
   action={q?{href:path,label:'검색 초기화'}:canWrite?{href:'#create-family',label:'패밀리 만들기'}:undefined}/>}
  {pageInfo.last>1&&<AssetListPagination path={path} label="패밀리 목록 페이지" page={page} last={pageInfo.last} pageQuery={pageQuery}/>}
  {pageInfo.capped&&<p>표시할 수 있는 페이지 한도에 도달했습니다. 패밀리 이름으로 검색 범위를 좁혀 주세요.</p>}
 </>;
}
