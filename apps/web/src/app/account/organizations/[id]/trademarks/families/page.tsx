import Link from '@/components/navigation-link';
import {LoadError} from '@/components/load-error';
import {WorkspacePageHeader} from '@/components/workspace-page-header';
import {patentAccess} from '@/lib/patents/access';
import {uuid} from '@/domain/trademarks/registry';
import {familyColumns,trademarkSearchPattern,type TrademarkFamily} from '@/domain/trademarks/workspace';
import {FamilyEditor} from './family-editor';
import styles from '../trademark.module.css';

export default async function Families({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const [{id},flags]=await Promise.all([params,searchParams]);
 const {supabase,organization,canWrite}=await patentAccess(id);
 const base='/account/organizations/'+id+'/trademarks', familyBase=base+'/families';
 const search=typeof flags.q==='string'?flags.q.trim().slice(0,100):'';
 const selected=typeof flags.selected==='string'&&uuid.test(flags.selected)?flags.selected:null;
 const adding=canWrite&&flags.new==='1';
 const page=typeof flags.page==='string'&&/^\d{1,5}$/.test(flags.page)?Math.max(1,Number(flags.page)):1;
 const size=30;
 let query=supabase.from('trademark_families').select(familyColumns,{count:'exact'}).eq('organization_id',id);
 const pattern=trademarkSearchPattern(search);
 if(pattern) query=query.ilike('name',pattern);
 const [result,current]=await Promise.all([
  query.order('name').order('id').range((page-1)*size,page*size-1),
  selected?supabase.from('trademark_families').select(familyColumns+',record_number').eq('organization_id',id).eq('id',selected).maybeSingle():null,
 ]);
 const rows=(result.data??[]) as TrademarkFamily[], family=current?.data as TrademarkFamily|null;
 const lastPage=Math.max(1,Math.ceil((result.count??0)/size));
 const href=(change:Record<string,string>)=>{
  const qs=new URLSearchParams({...(search?{q:search}:{}),...(page>1?{page:String(page)}:{}),...change});
  return familyBase+(qs.size?'?'+qs.toString():'');
 };
 return <main className={styles.shell}>
  <WorkspacePageHeader kind="trademark" context={organization.name+' / 상표'} title="상표패밀리"
   description="같은 브랜드의 관할별 상표 레코드를 하나의 패밀리로 묶어 봅니다."
   actions={<><Link className="ipf-button" href={base}>상표 목록</Link>{canWrite&&<Link className={styles.primary} href={href({new:'1'})}>패밀리 추가</Link>}</>}/>
  <section className={styles.panel} aria-label="상표패밀리 목록">
   <form action={familyBase} className={styles.filters}><label>패밀리 검색<input type="search" name="q" maxLength={100} defaultValue={search}/></label><button className="ipf-button">검색</button></form>
   {result.error?<LoadError message="패밀리 목록을 불러오지 못했습니다."/>:<>
    <p className={styles.result}>상표패밀리 {result.count??0}건</p>
    {rows.length?<ul className={styles.familyList}>{rows.map(row=><li key={row.id}><Link href={href({selected:row.id})} aria-current={selected===row.id?'page':undefined}>{row.name}</Link></li>)}</ul>:<p>{search?'조건에 맞는 패밀리가 없습니다.':'표시할 패밀리가 없습니다.'}</p>}
    {(page>1||page<lastPage)&&<nav className={styles.pager} aria-label="상표패밀리 페이지">
     {page>1&&<Link href={href({page:String(Math.min(page-1,lastPage))})}>이전</Link>}<span>{page} / {lastPage}</span>{page<lastPage&&<Link href={href({page:String(page+1)})}>다음</Link>}
    </nav>}
   </>}
  </section>
  {adding?<section className={styles.panel} aria-label="새 상표패밀리"><h2>패밀리 추가</h2><FamilyEditor org={id}/></section>:
    current?.error?<section className={styles.panel}><LoadError message="패밀리 정보를 불러오지 못했습니다."/></section>:
    family?<section className={styles.panel} aria-label="선택한 상표패밀리">
      <h2>{family.name}</h2>
      <p>레코드 식별번호: <span data-testid="family-record-number">{family.record_number}</span></p>
      {flags.saved==='1'&&<p role="status">패밀리를 저장했습니다.</p>}
      <p className={styles.preLine}>{family.description??'내부 설명 없음'}</p>
      <nav className={styles.pager} aria-label="패밀리 관련 상표"><Link href={base+'?family='+family.id}>연결 상표 보기</Link>{canWrite&&<Link href={base+'/new?family='+family.id}>이 패밀리에 상표 등록</Link>}</nav>
      {canWrite&&<details><summary>패밀리 정보 수정</summary><FamilyEditor key={family.id+':'+family.updated_at} org={id} family={family}/></details>}
    </section>:selected?<section className={styles.panel}><p>선택한 패밀리를 찾을 수 없습니다.</p></section>:null}
 </main>;
}
