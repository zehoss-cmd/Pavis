import Link from '@/components/navigation-link';
import { LoadError } from '@/components/load-error';
import { WorkspacePageHeader } from '@/components/workspace-page-header';
import { patentAccess } from '@/lib/patents/access';
import { isOption, jurisdictions, statuses, trademarkFilters, trademarkHref, TRADEMARK_PAGE_SIZE, type TrademarkRow } from '@/domain/trademarks/registry';
import {renewalModes,renewalWindow,trademarkSearchPattern,type RenewalMode} from '@/domain/trademarks/workspace';
import {trademarkQualityConditions,trademarkQualityKeys,trademarkQualityModes,type TrademarkQualityMode} from '@/domain/trademarks/quality';
import styles from './trademark.module.css';

export default async function TrademarkList({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const [{id},paramsObject]=await Promise.all([params,searchParams]);
  const {supabase,organization,canWrite}=await patentAccess(id);
  const base='/account/organizations/'+id+'/trademarks';
  const f=trademarkFilters(paramsObject),offset=(f.page-1)*TRADEMARK_PAGE_SIZE;
  const pattern=trademarkSearchPattern(f.q);
  const window=isOption(renewalModes,f.renewal)?renewalWindow(f.renewal,new Date()):null;
  // Start each query independently: the PostgREST builders mutate filter state.
  function scopedQuery<Columns extends string>(columns:Columns,head=false,quality:TrademarkQualityMode|''=f.quality) {
    let query=supabase.from('trademark_assets').select(columns,{count:'exact',head}).eq('organization_id',id);
    if(pattern) query=query.ilike('search_text',pattern);
    if(f.status&&!window) query=query.eq('status',f.status);
    if(f.jurisdiction) query=query.eq('jurisdiction',f.jurisdiction);
    if(f.family) query=query.eq('family_id',f.family);
    if(window) {
      query=query.eq('status','registered');
      query=window.missing?query.is('renewal_date',null):window.until
        ?query.gte('renewal_date',window.today).lte('renewal_date',window.until)
        :query.lt('renewal_date',window.today);
    }
    if(quality) for(const [operator,column,value] of trademarkQualityConditions[quality]) {
      query=operator==='eq'?query.eq(column,value):query.is(column,value);
    }
    return query;
  }
  const query=scopedQuery('id,mark_name,jurisdiction,status,management_number,application_number,registration_number,owner_name,nice_classes,renewal_date,family_id');
  const sorted=f.renewal&&f.renewal!=='missing'?query.order('renewal_date').order('id'):query.order('updated_at',{ascending:false}).order('id',{ascending:false});
  const [{data,error,count},qualityCounts]=await Promise.all([
    sorted.range(offset,offset+TRADEMARK_PAGE_SIZE-1),
    Promise.all(trademarkQualityKeys.map(async mode=>{
      const result=await scopedQuery('id',true,mode);
      return result.error?null:result.count;
    })),
  ]);
  const rows=(data??[]) as Pick<TrademarkRow,'id'|'mark_name'|'jurisdiction'|'status'|'management_number'|'application_number'|'registration_number'|'owner_name'|'nice_classes'|'renewal_date'|'family_id'>[];
  const familyIds=[...new Set([f.family,...rows.map(r=>r.family_id)].filter((x):x is string=>!!x))];
  const familyResult=familyIds.length?await supabase.from('trademark_families').select('id,name').eq('organization_id',id).in('id',familyIds):null;
  const names=new Map(familyResult?.data?.map(row=>[row.id,row.name])??[]);
  const lastPage=Math.max(1,Math.ceil((count??0)/TRADEMARK_PAGE_SIZE));
  return <main className={styles.shell}>
    <WorkspacePageHeader kind="trademark" context={organization.name+' / 상표'} title="상표 자산"
      description="상표의 출원·등록 정보와 갱신 예정일을 조직 안에서 관리합니다."
      actions={<><Link className="ipf-button" href={base+'/families'}>상표패밀리</Link>{canWrite&&<Link className={styles.primary} href={base+'/new'+(f.family?'?family='+f.family:'')}>상표 등록</Link>}</>}/>
    <section className={styles.panel} aria-label="상표 검색 및 목록">
      <form action={base} className={styles.filters}>
        {f.quality&&<input type="hidden" name="quality" value={f.quality}/>}
        {f.family&&<input type="hidden" name="family" value={f.family}/>}
        {f.renewal&&<input type="hidden" name="renewal" value={f.renewal}/>}
        <label>검색<input name="q" type="search" defaultValue={f.q} maxLength={100} placeholder="표장명, 권리자, 번호"/></label>
        <label>관할<select aria-label="관할" name="jurisdiction" defaultValue={f.jurisdiction}><option value="">전체 관할</option>{Object.entries(jurisdictions).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
        <label>상태<select aria-label="상태" name="status" disabled={!!f.renewal} defaultValue={f.renewal?'registered':f.status}><option value="">전체 상태</option>{Object.entries(statuses).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
        <button className="ipf-button">검색</button><Link className="ipf-button" href={base}>초기화</Link>
      </form>
      {f.family&&<p>패밀리: <Link href={base+'/families?selected='+f.family}>{names.get(f.family)??'선택한 패밀리'}</Link>{' · '}<Link href={trademarkHref(base,{...f,family:''},1)}>패밀리 조건 해제</Link></p>}
      <nav className={styles.renewalNav} aria-label="갱신 예정일 바로가기">
        <Link aria-current={!f.renewal?'page':undefined} href={trademarkHref(base,{...f,status:'',renewal:''},1)}>전체 상표</Link>
        {Object.entries(renewalModes).map(([key,label])=><Link key={key} aria-current={f.renewal===key?'page':undefined} href={trademarkHref(base,{...f,status:'',renewal:key as RenewalMode},1)}>{label}</Link>)}
      </nav>
      <p className={styles.result}>갱신 필터는 등록 상표의 입력 예정일을 한국시간 기준으로 분류합니다. 법정기한은 자동 계산하지 않습니다.</p>
      <section className={styles.quality} aria-labelledby="trademark-quality">
        <h2 id="trademark-quality">상표 정보 점검</h2>
        <p>현재 검색 조건에 해당하는 건수입니다. 등록번호와 등록일은 등록 상태만 점검합니다. 같은 상표가 여러 항목에 포함될 수 있습니다.</p>
        <nav className={styles.renewalNav} aria-label="상표 정보 점검 필터">
          <Link aria-current={!f.quality?'page':undefined} href={trademarkHref(base,{...f,quality:''},1)}>점검 필터 없음</Link>
          {trademarkQualityKeys.map((mode,index)=><Link key={mode} aria-current={f.quality===mode?'page':undefined} href={trademarkHref(base,{...f,quality:mode},1)}>{trademarkQualityModes[mode]} · {qualityCounts[index]===null?'집계 불가':qualityCounts[index]+'건'}</Link>)}
        </nav>
      </section>
      {familyResult?.error&&<p role="alert">패밀리 이름을 불러오지 못했습니다.</p>}
      {error?<LoadError message="상표를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."/>:<>
        <p className={styles.result}>상표 {count??0}건</p>
        {!rows.length?<p>{f.page>lastPage?'이 페이지에 표시할 상표가 없습니다.':f.q||f.status||f.jurisdiction||f.family||f.renewal||f.quality?'조건에 맞는 상표가 없습니다.':'등록된 상표가 없습니다.'}</p>:
          <div className={styles.tableScroll} role="region" aria-label="상표 목록 표" tabIndex={0}>
            <table className={styles.table}><thead><tr>{['표장명','상표패밀리','관리번호','관할','상태','출원인·권리자','출원번호','등록번호','지정상품류','갱신 예정일'].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead>
              <tbody>{rows.map(r=><tr key={r.id}>
                <th scope="row"><Link href={trademarkHref(base+'/'+r.id,f)}>{r.mark_name}</Link>
                  {f.quality&&canWrite&&<Link className={styles.quickEdit} aria-label={r.mark_name+' 정보 보완'} href={trademarkHref(base+'/'+r.id,f)+'&tab=edit'}>정보 보완</Link>}
                </th>
                <td>{r.family_id&&names.has(r.family_id)?<Link href={base+'/families?selected='+r.family_id}>{names.get(r.family_id)}</Link>:r.family_id?'불러오지 못함':'—'}</td>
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
