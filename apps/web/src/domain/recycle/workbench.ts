export const recycleKinds={
 product:'제품',asset:'특허',family:'패밀리',portfolio:'포트폴리오',legal_event:'법적 상태 이력',valuation:'정성평가 초안',royalty_dcf:'금액평가 초안',
} as const;
export type RecycleKind=keyof typeof recycleKinds;
type Raw=Record<string,string|string[]|undefined>;
export type RecycleEntry={id:string;kind:string;record_id:string;name:string|null;deleted_at:string;expires_at:string;application_number?:string|null;jurisdiction?:string|null};
export type RecyclePreview=RecycleEntry&{duplicate_application:boolean;already_exists:boolean;dependency_kind:'family'|'asset'|null;
 dependency_id:string|null;dependency_archive_id:string|null;model_missing:boolean};
export const recyclePageSize=40;
export const maximumRecycleBatch=12;
export type RecycleWorkspace={total:number;urgentCount:number;page:number;rows:RecycleEntry[]};
function parseDay(value:unknown){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<'1900-01-01'||value>'9998-12-31')return '';
 const parsed=Date.parse(value+'T00:00:00Z');
 return Number.isFinite(parsed)&&new Date(parsed).toISOString().slice(0,10)===value?value:'';
}
const dayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'});
export function recycleSeoulDay(value:string){
 const parts=dayFormat.formatToParts(new Date(value));
 return ['year','month','day'].map(kind=>parts.find(item=>item.type===kind)?.value??'').join('-');
}
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const validRecycleId=(v:unknown):v is string=>typeof v==='string'&&uuid.test(v);
export const isRecycleKind=(v:unknown):v is RecycleKind=>typeof v==='string'&&Object.hasOwn(recycleKinds,v);
export function recycleView(raw:Raw){
 const kind=isRecycleKind(raw.kind)?raw.kind:'';
 const query=typeof raw.q==='string'?raw.q.trim().slice(0,100):'';
 const sort=raw.sort==='expiring'?'expiring':'';
 const from=parseDay(raw.from),to=parseDay(raw.to);
 const invalidDates=Boolean((raw.from&&!from)||(raw.to&&!to)||(from&&to&&from>to));
 const urgent=raw.urgent==='1';
 const candidate=typeof raw.page==='string'&&/^\d{1,7}$/.test(raw.page)?Number(raw.page):1;
 const page=candidate>=1&&candidate<=1_000_000?candidate:1;
 return {kind,query,sort,from,to,invalidDates,urgent,page} as const;
}
export function recycleQuery(view:ReturnType<typeof recycleView>){
 const params=new URLSearchParams();
 if(view.kind)params.set('kind',view.kind);
 if(view.query)params.set('q',view.query);
 if(view.sort)params.set('sort',view.sort);
 if(view.from)params.set('from',view.from);
 if(view.to)params.set('to',view.to);
 if(view.urgent)params.set('urgent','1');
 if(view.page>1)params.set('page',String(view.page));
 return params;
}
export function recycleContext(raw:unknown){
 if(typeof raw!=='string'||raw.length>1200)return recycleQuery(recycleView({}));
 const params=new URLSearchParams(raw);
 const parsed=recycleView(Object.fromEntries(params.entries()));
 return recycleQuery(parsed.invalidDates?{...parsed,from:'',to:''}:parsed);
}
export function recycleEntryName(entry:RecycleEntry){
 return entry.name?.trim()||(isRecycleKind(entry.kind)?recycleKinds[entry.kind]+' (이름 없음)':'이름 없는 레코드');
}
export function recycleResults(entries:readonly RecycleEntry[],view:ReturnType<typeof recycleView>){
 const key=(value:string)=>value.normalize('NFC').toLocaleLowerCase('ko-KR');
 const q=key(view.query);
 const results=entries.filter(entry=>(!view.kind||entry.kind===view.kind)&&(!q||key(recycleEntryName(entry)).includes(q)));
 if(view.sort==='expiring')results.sort((a,b)=>Date.parse(a.expires_at)-Date.parse(b.expires_at)||a.id.localeCompare(b.id));
 return results;
}
export function recycleTimeLeft(expiresAt:string,now:number){
 const milliseconds=Date.parse(expiresAt)-now;
 if(!Number.isFinite(milliseconds))return {label:'기한 확인 필요',urgent:false};
 if(milliseconds<=0)return {label:'기한 만료 · 새로고침해 주세요',urgent:true};
 const hours=milliseconds/3_600_000;
 return {label:hours<1?'1시간 미만 남음':hours<24?`약 ${Math.floor(hours)}시간 남음`:`약 ${Math.floor(hours/24)}일 남음`,urgent:hours<72};
}
const targets={
 product:{table:'product_assets',path:'products'},asset:{table:'patent_assets',path:'patents'},
 family:{table:'patent_families',path:'patents/families'},portfolio:{table:'patent_portfolios',path:'portfolios'},
} as const;
export function restoredRecycleTarget(org:unknown,kind:unknown,id:unknown){
 if(!validRecycleId(org)||!validRecycleId(id)||typeof kind!=='string'||!Object.hasOwn(targets,kind))return null;
 const {table,path}=targets[kind as keyof typeof targets];
 return {table,id,href:`/account/organizations/${org}/${path}/${id}`};
}
export function recycleConfirmText(entry:RecycleEntry){
 const name=recycleEntryName(entry);
 const info=entry.kind==='asset'
  ?'삭제 전에 해제된 포트폴리오나 제품 연결은 자동 복구되지 않습니다. 연결이 필요한 경우 다시 연결해 주세요.'
  :entry.kind==='legal_event'||entry.kind==='valuation'||entry.kind==='royalty_dcf'
   ?'연결된 특허가 목록에 있어야 복구할 수 있습니다.'
   :'삭제 전에 해제한 연결은 자동으로 다시 연결되지 않습니다.';
 return `“${name}” 레코드를 복구할까요? ${info}`;
}

export function recycleSelection(input:readonly unknown[]){
 if(input.length>maximumRecycleBatch||input.some(id=>!validRecycleId(id)))return null;
 return [...new Set((input as readonly string[]).map(id=>id.toLowerCase()))];
}
export function recycleReviewQuery(raw:URLSearchParams,ids:string[]){
 const query=new URLSearchParams(raw);
 query.set('review','1');
 ids.forEach(id=>query.append('selected',id));
 return query;
}
type Block='gone'|'duplicate'|'model'|'dependency'|'existing';
type Reason={id:string;reason:Block;row?:RecyclePreview};
function applicationKey(row:RecyclePreview){
 return row.kind==='asset'&&row.application_number&&row.jurisdiction
  ?row.jurisdiction+':'+row.application_number.replace(/\s/g,'').toUpperCase():null;
}
export function recycleRestorePlan(ids:string[],rows:RecyclePreview[]){
 const selected=new Map(rows.filter(row=>ids.includes(row.id)).map(row=>[row.id,row]));
 const chosen=new Map([...selected.values()].map(row=>[row.kind+':'+row.record_id,row]));
 const appCounts=new Map<string,number>();
 const recordCounts=new Map<string,number>();
 for(const row of selected.values()){
  const app=applicationKey(row);
  if(app)appCounts.set(app,(appCounts.get(app)??0)+1);
  const record=row.kind+':'+row.record_id;
  recordCounts.set(record,(recordCounts.get(record)??0)+1);
 }
 const completed=new Set<string>(), visiting=new Set<string>(),ordered:RecyclePreview[]=[];
 const blocked=new Map<string,Reason>();
 function visit(id:string):boolean{
  if(completed.has(id))return true;
  if(blocked.has(id))return false;
  if(visiting.has(id))return false;
  visiting.add(id);
  const row=selected.get(id);
  const fail=(reason:Block)=>{blocked.set(id,{id,reason,row});visiting.delete(id);return false;};
  if(!row)return fail('gone');
  if(row.already_exists||(recordCounts.get(row.kind+':'+row.record_id)??0)>1)return fail('existing');
  const app=applicationKey(row);
  if(row.duplicate_application||(app&&(appCounts.get(app)??0)>1))return fail('duplicate');
  if(row.model_missing)return fail('model');
  if(row.dependency_kind){
   const required=chosen.get(row.dependency_kind+':'+row.dependency_id);
   if(!required||!visit(required.id))return fail('dependency');
  }
  visiting.delete(id);completed.add(id);ordered.push(row);
  return true;
 }
 ids.forEach(visit);
 return {ordered,blocked:[...blocked.values()],selected:[...selected.values()]};
}
const childTargets={
 legal_event:{table:'patent_legal_events',path:'events'},
 valuation:{table:'valuation_assessments',path:'valuations'},
 royalty_dcf:{table:'royalty_dcf_assessments',path:'valuations'},
} as const;
export function restoredRecycleChild(kind:unknown,id:unknown){
 if(!validRecycleId(id)||typeof kind!=='string'||!Object.hasOwn(childTargets,kind))return null;
 return {...childTargets[kind as keyof typeof childTargets],id};
}
export function restoredRecycleParentHref(org:unknown,parent:unknown,section:'events'|'valuations'){
 if(!validRecycleId(org)||!validRecycleId(parent))return null;
 return `/account/organizations/${org}/patents/${parent}/${section}`;
}
export function restoredRecycleAuditHref(org:unknown,kind:unknown,target:unknown){
 if(!validRecycleId(org)||!validRecycleId(target)||!isRecycleKind(kind))return null;
 const category=kind==='product'?'product':kind==='valuation'||kind==='royalty_dcf'?'valuation':'patent';
 return `/account/organizations/${org}/audit?${new URLSearchParams({kind:category,operation:`patent.${kind}.restored`,target})}`;
}
