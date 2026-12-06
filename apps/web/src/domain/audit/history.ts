export const auditPageSize=40;
export const auditCategories={
 organization:{label:'조직·구성원',patterns:['organization.%']},
 patent:{label:'특허·패밀리·포트폴리오',patterns:['patent.%']},
 product:{label:'제품',patterns:['product.%','patent.product.restored']},
 valuation:{label:'가치평가',patterns:['valuation.%','patent.valuation.restored','patent.royalty_dcf.restored']},
 marketplace:{label:'거래 게시',patterns:['marketplace.%']},
} as const;
export type AuditCategory=keyof typeof auditCategories;
export const auditUuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Use the original PostgreSQL precision as a sort boundary, not a rounded JS date.
const safeTimestamp=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|\+00:00)$/;
type Params=Record<string,string|string[]|undefined>;
type Direction='older'|'newer';
export type AuditCursor={time:string;id:string;direction:Direction};
const field=(params:Params,key:string)=>typeof params[key]==='string'?params[key]:'';
const dayMs=86_400_000;
function dateKey(value:string):string {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<'0002-01-01'||value>'9998-12-31')return '';
 const midnight=Date.parse(value+'T00:00:00Z');
 return Number.isFinite(midnight)&&new Date(midnight).toISOString().startsWith(value+'T')?value:'';
}
function inclusiveSeoulMidnight(value:string) {return new Date(value+'T00:00:00+09:00').toISOString();}
export function auditHistoryView(params:Params) {
 const kind=field(params,'kind'),account=field(params,'actor'),rawStart=field(params,'from'),rawEnd=field(params,'to');
 const category=Object.hasOwn(auditCategories,kind)?kind as AuditCategory:null;
 const actor=account==='system'||auditUuid.test(account)?account:'';
 const from=dateKey(rawStart),to=dateKey(rawEnd);
 const invalidDates=Boolean((rawStart&&!from)||(rawEnd&&!to)||(from&&to&&from>to));
 const step=field(params,'step'),time=field(params,'time'),id=field(params,'entry');
 const cursor:AuditCursor|null=(step==='older'||step==='newer')&&auditUuid.test(id)&&safeTimestamp.test(time)&&Number.isFinite(Date.parse(time))
  ?{time,id,direction:step}:null;
 return {category,actor,from,to,invalidDates,cursor,
  fromTime:from?inclusiveSeoulMidnight(from):null,
  toExclusive:to?new Date(Date.parse(inclusiveSeoulMidnight(to))+dayMs).toISOString():null};
}
export function auditHistoryQuery(view:ReturnType<typeof auditHistoryView>,cursor?:AuditCursor) {
 const params=new URLSearchParams();
 if(view.category)params.set('kind',view.category);
 if(view.actor)params.set('actor',view.actor);
 if(view.from)params.set('from',view.from);
 if(view.to)params.set('to',view.to);
 if(cursor){params.set('step',cursor.direction);params.set('time',cursor.time);params.set('entry',cursor.id);}
 return params.size?'?'+params.toString():'';
}
export function auditCursorExpression(cursor:AuditCursor) {
 const op=cursor.direction==='older'?'lt':'gt';
 return `occurred_at.${op}.${cursor.time},and(occurred_at.eq.${cursor.time},id.${op}.${cursor.id})`;
}
export function auditCategoryExpression(category:AuditCategory) {
 // Avoid classifying a restored product or valuation under "patent".
 if(category==='patent')return 'action.like.patent.%';
 return auditCategories[category].patterns.map(pattern=>'action.'+(pattern.endsWith('%')?'like.':'eq.')+pattern).join(',');
}
export type AuditTarget='patent'|'product'|'family'|'portfolio';
const targetTables:Record<AuditTarget,string>={patent:'patent_assets',product:'product_assets',family:'patent_families',portfolio:'patent_portfolios'};
export function auditTarget(action:string):AuditTarget|null {
 if(['patent.asset.created','patent.asset.updated','patent.asset.restored','patent.portfolio.asset.added','patent.portfolio.asset.removed'].includes(action))return 'patent';
 if(['product.insert','product.update','patent.product.restored','product.patent.linked','product.patent.unlinked','product.revenue.review_requested','product.revenue.approved','product.revenue.rejected'].includes(action))return 'product';
 if(['patent.family.created','patent.family.updated','patent.family.restored'].includes(action))return 'family';
 if(['patent.portfolio.created','patent.portfolio.updated','patent.portfolio.restored'].includes(action))return 'portfolio';
 return null;
}
export const auditTargetTypes=Object.keys(targetTables) as AuditTarget[];
export const auditTargetTable=(kind:AuditTarget)=>targetTables[kind];
export function auditTargetHref(org:string,kind:AuditTarget,id:string) {
 if(!auditUuid.test(org)||!auditUuid.test(id))return null;
 const base={patent:'patents',product:'products',family:'patents/families',portfolio:'portfolios'}[kind];
 return `/account/organizations/${org}/${base}/${id}`;
}
