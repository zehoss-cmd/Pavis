import Link from '@/components/navigation-link';
import { LoadError } from '@/components/load-error';
import { WorkspacePageHeader } from '@/components/workspace-page-header';
import { patentAccess } from '@/lib/patents/access';
import { jurisdictions, statuses, trademarkFilters, trademarkHref, TRADEMARK_PAGE_SIZE, type TrademarkRow } from '@/domain/trademarks/registry';
import styles from './trademark.module.css';

export default async function TrademarkList({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const [{id},paramsObject]=await Promise.all([params,searchParams]);
  const {supabase,organization,canWrite}=await patentAccess(id);
  const base='/account/organizations/'+id+'/trademarks';
  const f=trademarkFilters(paramsObject),offset=(f.page-1)*TRADEMARK_PAGE_SIZE;
  let query=supabase.from('trademark_assets').select('id,mark_name,jurisdiction,status,management_number,application_number,registration_number,owner_name,nice_classes,renewal_date',{count:'exact'}).eq('organization_id',id);
  if(f.q) query=query.ilike('search_text','%'+f.q.replace(/\*/g,'').replace(/[\\%_]/g,'\\$&')+'%');
  if(f.status) query=query.eq('status',f.status);
  if(f.jurisdiction) query=query.eq('jurisdiction',f.jurisdiction);
  const {data,error,count}=await query.order('updated_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+TRADEMARK_PAGE_SIZE-1);
  const rows=(data??[]) as Pick<TrademarkRow,'id'|'mark_name'|'jurisdiction'|'status'|'management_number'|'application_number'|'registration_number'|'owner_name'|'nice_classes'|'renewal_date'>[];
  const lastPage=Math.max(1,Math.ceil((count??0)/TRADEMARK_PAGE_SIZE));
  return <main className={styles.shell}>
    <WorkspacePageHeader kind="trademark" context={organization.name+' / 상표'} title="상표 자산"
      description="상표의 출원·등록 정보와 갱신 예정일을 조직 안에서 관리합니다."
      actions={canWrite&&<Link className={styles.primary} href={base+'/new'}>상표 등록</Link>}/>
    <section className={styles.panel} aria-label="상표 검색 및 목록">
      <form action={base} className={styles.filters}>
        <label>검색<input name="q" type="search" defaultValue={f.q} maxLength={100} placeholder="표장명, 권리자, 번호"/></label>
        <label>관할<select aria-label="관할" name="jurisdiction" defaultValue={f.jurisdiction}><option value="">전체 관할</option>{Object.entries(jurisdictions).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
        <label>상태<select aria-label="상태" name="status" defaultValue={f.status}><option value="">전체 상태</option>{Object.entries(statuses).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
        <button className="ipf-button">검색</button><Link className="ipf-button" href={base}>초기화</Link>
      </form>
      {error?<LoadError message="상표를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."/>:<>
        <p className={styles.result}>상표 {count??0}건</p>
        {!rows.length?<p>{f.page>lastPage?'이 페이지에 표시할 상표가 없습니다.':f.q||f.status||f.jurisdiction?'조건에 맞는 상표가 없습니다.':'등록된 상표가 없습니다.'}</p>:
          <div className={styles.tableScroll} role="region" aria-label="상표 목록 표" tabIndex={0}>
            <table className={styles.table}><thead><tr>{['표장명','관리번호','관할','상태','출원인·권리자','출원번호','등록번호','지정상품류','갱신 예정일'].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead>
              <tbody>{rows.map(r=><tr key={r.id}>
                <th scope="row"><Link href={trademarkHref(base+'/'+r.id,f)}>{r.mark_name}</Link></th>
                <td>{r.management_number??'—'}</td><td>{jurisdictions[r.jurisdiction]}</td><td>{statuses[r.status]}</td><td>{r.owner_name??'—'}</td>
                <td>{r.application_number??'—'}</td><td>{r.registration_number??'—'}</td><td>{r.nice_classes.join(', ')||'—'}</td><td>{r.renewal_date??'—'}</td>
              </tr>)}</tbody>
            </table>
          </div>}
        {(lastPage>1||f.page>1)&&<nav aria-label="상표 목록 페이지" className={styles.pager}>
          {f.page>1&&<Link href={trademarkHref(base,f,Math.min(f.page-1,lastPage))}>이전</Link>}
          <span>{f.page} / {lastPage} 페이지</span>
          {f.page<lastPage&&<Link href={trademarkHref(base,f,f.page+1)}>다음</Link>}
        </nav>}
      </>}
    </section>
  </main>;
}
