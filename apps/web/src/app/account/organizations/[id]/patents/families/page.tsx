import { redirect } from 'next/navigation';
import { LoadError } from '@/components/load-error';
import { SubmitButton } from '@/components/submit-button';
import { assetListResultsAnchor } from '@/components/asset-list-results';
import Link from '@/components/navigation-link';
import { patentAccess } from '@/lib/patents/access';
import { parseFamilyListView, familyListAnchor, familyListPageQuery, familyListSizes, familyListSorts } from '@/lib/patents/family-list';
import { createFamily, manageFamily } from '../actions';
import { FamilyListResult,type FamilyRow } from './list-result';
import { FamilyBrowserTools } from './family-browser-tools';

export default async function Families({ params, searchParams }: {
 params: Promise<{id:string}>;
 searchParams: Promise<{error?:string;updated?:string;deleted?:string;created?:string;q?:string|string[];page?:string|string[];sort?:string|string[];size?:string|string[];mine?:string|string[];anchor?:string|string[]}>;
}) {
 const {id}=await params,flags=await searchParams;
 const view=parseFamilyListView(flags);
 const {q,page,sort,size,mine,anchor}=view;
 const {supabase,organization,canWrite,accountId}=await patentAccess(id);
 const patents=`/account/organizations/${id}/patents`,path=patents+'/families';
 const {data,error}=await supabase.rpc('family_workspace_list',{
  p_org:id,p_query:q,p_sort:sort,p_page:page,p_size:size,p_mine:mine,p_anchor:anchor||null,
 });
 const result=data as {count:number;page:number;anchor_found:boolean;rows:FamilyRow[]}|null;
 if(!error&&result&&(result.page!==page||(anchor&&!result.anchor_found))){
  const nextAnchor=result.anchor_found?anchor:'';
  const query=new URLSearchParams(familyListPageQuery(q,result.page,sort,{size,mine,anchor:nextAnchor}));
  for(const flag of ['updated','deleted','created'] as const)if(flags[flag]==='1')query.set(flag,'1');
  if(typeof flags.error==='string'&&['invalid','family','linked','save'].includes(flags.error))query.set('error',flags.error);
  redirect(path+(query.size?'?'+query:'')+(nextAnchor?'#'+familyListAnchor(nextAnchor):assetListResultsAnchor));
 }
 const mayRecall=flags.sort===undefined&&!q&&page===1&&!anchor&&!mine&&flags.size===undefined&&
  !flags.updated&&!flags.deleted&&!flags.created&&!flags.error;
 return <main className="auth-page"><Link href={patents} className="logo">◈ <span>PAVIS</span></Link><div className="auth-card patent-card">
  <p className="eyebrow">PATENT FAMILIES</p><h1>특허 패밀리 관리</h1><p>{organization.name} · 페이지당 {size}개</p>
  {(flags.updated||flags.deleted||flags.created)&&<p className="form-message" role="status">{flags.created?'패밀리를 만들었습니다.':flags.updated?'패밀리 이름을 수정했습니다.':'패밀리를 삭제했습니다.'}</p>}
  {flags.error&&<p className="form-message" role="alert">{flags.error==='linked'?'이 패밀리에 연결된 특허가 있습니다. 특허의 패밀리 연결을 먼저 해제해 주세요.':'패밀리를 처리하지 못했습니다. 입력 내용과 권한을 확인해 주세요.'}</p>}
  <nav className="patent-actions" aria-label="패밀리 보기">
   <Link href={familyListPageQuery(q,1,mine?'name':sort,{size})} aria-current={!mine?'page':undefined}>전체 패밀리</Link>
   <Link href={familyListPageQuery(q,1,'my_updated',{size,mine:true})} aria-current={mine?'page':undefined}>내 최근 수정 패밀리</Link>
  </nav>
  {mine&&<p>최근 30일 동안 내 계정으로 이름을 저장한 패밀리만 표시합니다.</p>}
  <form method="get" action={path+assetListResultsAnchor} key={JSON.stringify([q,sort,size,mine])} className="portfolio-asset-search" id="family-search">
   {mine&&<input type="hidden" name="mine" value="1"/>}
   <label>패밀리 이름 검색<input type="search" name="q" maxLength={100} defaultValue={q} placeholder="패밀리 이름 입력"/></label>
   <label>패밀리 정렬<select name="sort" defaultValue={sort}>{Object.entries(familyListSorts).filter(([value])=>value!=='my_updated'||mine).map(([value,label])=>
    <option key={value} value={value}>{label}</option>)}</select></label>
   <label>페이지당 표시<select name="size" defaultValue={size}>{familyListSizes.map(value=><option key={value} value={value}>{value}개</option>)}</select></label>
   <SubmitButton>검색</SubmitButton><Link href={path}>초기화</Link>
  </form>
  <p>정렬 값이 같으면 이름순으로, 이름까지 같으면 내부 패밀리 ID순으로 표시합니다. 관할 수는 연결 특허의 서로 다른 관할 코드 수입니다.</p>
  <FamilyBrowserTools account={accountId} org={id} path={path} q={q} sort={sort} size={size} mine={mine}
   mayRecall={mayRecall} remember={typeof flags.sort==='string'} anchor={!error&&result?.anchor_found&&anchor?familyListAnchor(anchor):''}/>
  {error||!result?<LoadError message="패밀리를 불러오지 못했습니다."/>:
   <FamilyListResult path={path} org={id} canWrite={canWrite} rows={result.rows} count={result.count} page={result.page} q={q} sort={sort} size={size} mine={mine} manage={manageFamily}/>}
  {canWrite&&<section aria-labelledby="create-family"><h2 id="create-family">패밀리 만들기</h2>
   <form action={createFamily}><input type="hidden" name="organization" value={id}/>
    <label>새 패밀리 이름<input name="name" maxLength={200} required/></label><SubmitButton>패밀리 생성</SubmitButton>
   </form>
  </section>}
  <Link href={patents}>특허 자산으로</Link>
 </div></main>;
}
