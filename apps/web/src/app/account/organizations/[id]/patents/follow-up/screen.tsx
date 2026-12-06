import './follow-up.css';
import Link from '@/components/navigation-link';
import { LoadError } from '@/components/load-error';
import { patentAccess } from '@/lib/patents/access';
import { followupToday,readFollowupQuery,type Followup } from '@/domain/patents/follow-up';
import { notFound } from 'next/navigation';
import { changeFollowup,createFollowup } from './actions';
import { FollowupWorkspace } from './workspace';

type Query=Record<string,string|string[]|undefined>;
const take=25;
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const notices={created:'후속 업무를 추가했습니다.',done:'업무를 완료했습니다. 완료 목록에서 확인할 수 있습니다.',open:'업무를 다시 열었습니다.',edit:'업무를 수정했습니다.',remove:'업무를 삭제했습니다.'};
export async function FollowupScreen({org,asset,query}:{org:string;asset?:string;query:Query}){
 if(asset&&!uuid.test(asset))notFound();
 const {supabase,organization,canWrite}=await patentAccess(org);
 const patent=asset?await supabase.from('patent_assets').select('title').eq('organization_id',org).eq('id',asset).maybeSingle():null;
 if(asset&&(!patent?.data||patent.error))notFound();
 const view=readFollowupQuery(query),today=followupToday(new Date());
 const base=`/account/organizations/${org}/patents`,recordHref=asset?base+'/'+asset:null,href=(recordHref??base)+'/follow-up';
 const count=(done:boolean)=>{
  const rows=supabase.from('patent_followups').select('id',{count:'exact',head:true}).eq('organization_id',org).eq('status',done?'done':'open');
  return asset?rows.eq('asset_id',asset):rows;
 };
 let listing=supabase.from('patent_followups').select('id,asset_id,title,kind,due_date,status,updated_at,patent_assets(title)')
  .eq('organization_id',org).eq('status',view.bucket==='done'?'done':'open');
 if(asset)listing=listing.eq('asset_id',asset);
 if(view.kind)listing=listing.eq('kind',view.kind);
 if(view.bucket==='overdue')listing=listing.lt('due_date',today);
 if(view.bucket==='today')listing=listing.eq('due_date',today);
 const from=(view.page-1)*take;
 const [result,open,overdue,todayCount,done]=await Promise.all([
  listing.order('due_date',{ascending:view.bucket!=='done'}).order('id').range(from,from+take),
  count(false),count(false).lt('due_date',today),count(false).eq('due_date',today),count(true),
 ]);
 const rows:Followup[]=(result.data??[]).slice(0,take).map(item=>{
  const joined=item.patent_assets as unknown as {title:string}|{title:string}[]|null;
  const assetTitle=Array.isArray(joined)?joined[0]?.title:joined?.title;
  return {...item,assetTitle} as Followup;
 });
 const key=typeof query.result==='string'&&Object.hasOwn(notices,query.result)?query.result as keyof typeof notices:null;
 return <main className="auth-page"><div className="auth-card patent-card follow-workspace">
  <nav className="follow-pagination" aria-label="이전 업무 화면">
   <Link href={recordHref??base}>{recordHref?'특허 상세로':'특허 목록으로'}</Link>
   {asset&&<Link href={base+'/follow-up'}>조직 전체 후속 업무</Link>}
  </nav>
  <p className="eyebrow">{organization.name}</p><h1>{asset?'특허 후속 업무':'조직 후속 업무'}</h1>
  {patent?.data&&<p>{patent.data.title}</p>}
  {key&&<p role="status" className="form-message">{notices[key]}</p>}
  {query.issue&&<p role="alert" className="form-message">{query.issue==='stale'?'다른 변경이 먼저 저장됐습니다. 현재 내용을 확인한 뒤 다시 시도하세요.':query.issue==='invalid'?'업무 이름, 유형 또는 확인 예정일을 확인하세요.':'저장하지 못했습니다. 권한과 연결된 특허를 확인해 주세요.'}</p>}
  {result.error&&result.status!==416?<LoadError message="후속 업무를 불러오지 못했습니다."/>:
   <FollowupWorkspace base={base} record={!!asset} href={href} today={today} view={view} counts={{open:open.count,overdue:overdue.count,today:todayCount.count,done:done.count}}
    rows={rows} canWrite={canWrite} create={asset?createFollowup.bind(null,org,asset):undefined} change={changeFollowup.bind(null,org,asset??null)} hasNext={view.page<100&&(result.data?.length??0)>take}/>}
 </div></main>;
}
