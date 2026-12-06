import { redirect } from 'next/navigation';
import { LoadError } from '@/components/load-error';
import { SubmitButton } from '@/components/submit-button';
import { assetListResultsAnchor } from '@/components/asset-list-results';
import Link from '@/components/navigation-link';
import { patentAccess } from '@/lib/patents/access';
import { literalSearchPattern } from '@/lib/patents/search';
import { familyPageSize } from '@/lib/patents/family-search';
import { parseFamilyListView, familyListPageQuery, familyListPagination, familyListSorts } from '@/lib/patents/family-list';
import { createFamily, manageFamily } from '../actions';
import { FamilyListResult } from './list-result';

export default async function Families({ params, searchParams }: {
 params: Promise<{id:string}>;
 searchParams: Promise<{error?:string;updated?:string;deleted?:string;created?:string;q?:string|string[];page?:string|string[];sort?:string|string[]}>;
}) {
 const {id}=await params,flags=await searchParams;
 const {q,page,sort}=parseFamilyListView(flags),offset=(page-1)*familyPageSize;
 const {supabase,organization,canWrite}=await patentAccess(id);
 const patents=`/account/organizations/${id}/patents`,path=patents+'/families';
 function filteredRequest(head=false) {
  const query=supabase.from('patent_families').select('id,name,updated_at',{count:'exact',head}).eq('organization_id',id);
  return q?query.ilike('name',literalSearchPattern(q)):query;
 }
 const column=sort==='updated'?'updated_at':'name';
 const result=await filteredRequest().order(column,{ascending:sort==='name'}).order('id')
  .range(offset,offset+familyPageSize-1);
 const recovery=page>1&&result.status===416?await filteredRequest(true):null;
 const {error,count}=recovery??result;
 const families=result.data??[];
 if(!error&&count!==null){
  const info=familyListPagination(page,count,families.length);
  if(info.current!==page){
   const query=new URLSearchParams(familyListPageQuery(q,info.current,sort));
   for(const flag of ['updated','deleted','created'] as const)if(flags[flag]==='1')query.set(flag,'1');
   if(typeof flags.error==='string'&&['invalid','family','linked','save'].includes(flags.error))query.set('error',flags.error);
   redirect(path+(query.size?'?'+query:'')+assetListResultsAnchor);
  }
 }
 return <main className="auth-page"><Link href={patents} className="logo">◈ <span>PAVIS</span></Link><div className="auth-card patent-card">
  <p className="eyebrow">PATENT FAMILIES</p><h1>특허 패밀리 관리</h1><p>{organization.name} · 페이지당 {familyPageSize}개</p>
  {(flags.updated||flags.deleted||flags.created)&&<p className="form-message" role="status">{flags.created?'패밀리를 만들었습니다.':flags.updated?'패밀리 이름을 수정했습니다.':'패밀리를 삭제했습니다.'}</p>}
  {flags.error&&<p className="form-message" role="alert">{flags.error==='linked'?'이 패밀리에 연결된 특허가 있습니다. 특허의 패밀리 연결을 먼저 해제해 주세요.':'패밀리를 처리하지 못했습니다. 입력 내용과 권한을 확인해 주세요.'}</p>}
  <form method="get" action={path+assetListResultsAnchor} key={q+':'+sort} className="portfolio-asset-search" id="family-search">
   <label>패밀리 이름 검색<input type="search" name="q" maxLength={100} defaultValue={q} placeholder="패밀리 이름 입력"/></label>
   <label>패밀리 정렬<select name="sort" defaultValue={sort}>{Object.entries(familyListSorts).map(([value,label])=>
    <option key={value} value={value}>{label}</option>)}</select></label>
   <SubmitButton>검색</SubmitButton><Link href={path}>초기화</Link>
  </form>
  {error||count===null?<LoadError message="패밀리를 불러오지 못했습니다."/>:
   <FamilyListResult path={path} org={id} canWrite={canWrite} rows={families} count={count} page={page} q={q} sort={sort} manage={manageFamily}/>}
  {canWrite&&<section aria-labelledby="create-family"><h2 id="create-family">패밀리 만들기</h2>
   <form action={createFamily}><input type="hidden" name="organization" value={id}/>
    <label>새 패밀리 이름<input name="name" maxLength={200} required/></label><SubmitButton>패밀리 생성</SubmitButton>
   </form>
  </section>}
  <Link href={patents}>특허 자산으로</Link>
 </div></main>;
}
