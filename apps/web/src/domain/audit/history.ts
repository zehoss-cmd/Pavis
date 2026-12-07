export const auditPageSize=40;
export const auditCategories={
 organization:{label:'조직·구성원',patterns:['organization.%']},
 patent:{label:'특허·패밀리·포트폴리오',patterns:['patent.%']},
 trademark:{label:'상표',patterns:['trademark.%']},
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
const seoulDayFormatter=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'});
const patentExclusions=['patent.product.restored','patent.valuation.restored','patent.royalty_dcf.restored'] as const;
export const auditPatentExclusions='('+patentExclusions.join(',')+')';
export function auditSeoulDay(date:Date|string) {
 const parts=seoulDayFormatter.formatToParts(typeof date==='string'?new Date(date):date);
 return ['year','month','day'].map(part=>parts.find(item=>item.type===part)?.value??'').join('-');
}
export function auditDayPreset(days:7|30,today:Date) {
 const to=auditSeoulDay(today);
 const from=new Date(Date.parse(to+'T00:00:00Z')-(days-1)*dayMs).toISOString().slice(0,10);
 return {from,to};
}
export function auditActionCategory(action:string):AuditCategory|null {
 if(action==='patent.product.restored')return 'product';
 if(action==='patent.valuation.restored'||action==='patent.royalty_dcf.restored')return 'valuation';
 const prefix=action.split('.')[0];
 return Object.hasOwn(auditCategories,prefix)?prefix as AuditCategory:null;
}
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
 const requestedAction=field(params,'operation');
 const action=/^[a-z_]+(?:\.[a-z_]+){1,5}$/.test(requestedAction)&&requestedAction.length<=120
  &&(!category||auditActionCategory(requestedAction)===category)?requestedAction:'';
 const rawTarget=field(params,'target').trim();
 const target=auditUuid.test(rawTarget)?rawTarget.toLowerCase():'';
 const invalidTarget=Boolean(rawTarget&&!target);
 const rawJump=field(params,'jump');
 const chosenDay=dateKey(rawJump);
 const from=chosenDay||dateKey(rawStart),to=chosenDay||dateKey(rawEnd);
 const invalidDates=Boolean((rawJump&&!chosenDay)||(!chosenDay&&((rawStart&&!from)||(rawEnd&&!to)||(from&&to&&from>to))));
 const step=field(params,'step'),time=field(params,'time'),id=field(params,'entry');
 const cursor:AuditCursor|null=(!rawJump&&(step==='older'||step==='newer')&&auditUuid.test(id)&&safeTimestamp.test(time)&&Number.isFinite(Date.parse(time)))
  ?{time,id,direction:step}:null;
 return {category,actor,action,target,invalidTarget,from,to,invalidDates,cursor,
  fromTime:from?inclusiveSeoulMidnight(from):null,
  toExclusive:to?new Date(Date.parse(inclusiveSeoulMidnight(to))+dayMs).toISOString():null};
}
export function auditHistoryQuery(view:ReturnType<typeof auditHistoryView>,cursor?:AuditCursor) {
 const params=new URLSearchParams();
 if(view.category)params.set('kind',view.category);
 if(view.action)params.set('operation',view.action);
 if(view.target)params.set('target',view.target);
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
export type AuditTarget='patent'|'product'|'family'|'portfolio'|'trademark'|'trademarkFamily';
const targetTables:Record<AuditTarget,string>={patent:'patent_assets',trademark:'trademark_assets',trademarkFamily:'trademark_families',product:'product_assets',family:'patent_families',portfolio:'patent_portfolios'};
export function auditTarget(action:string):AuditTarget|null {
 if(action==='trademark.family.created'||action==='trademark.family.updated')return 'trademarkFamily';
 if(action==='trademark.asset.created'||action==='trademark.asset.updated')return 'trademark';
 if(['patent.asset.created','patent.asset.updated','patent.asset.restored','patent.portfolio.asset.added','patent.portfolio.asset.removed'].includes(action))return 'patent';
 if(['product.insert','product.update','patent.product.restored','product.patent.linked','product.patent.unlinked','product.revenue.review_requested','product.revenue.reviewed','product.revenue.needs_info','product.revenue.approved','product.revenue.rejected'].includes(action))return 'product';
 if(['patent.family.created','patent.family.updated','patent.family.restored'].includes(action))return 'family';
 if(['patent.portfolio.created','patent.portfolio.updated','patent.portfolio.restored'].includes(action))return 'portfolio';
 return null;
}
export const auditTargetTypes=Object.keys(targetTables) as AuditTarget[];
export const auditTargetTable=(kind:AuditTarget)=>targetTables[kind];
export function auditTargetHref(org:string,kind:AuditTarget,id:string) {
 if(!auditUuid.test(org)||!auditUuid.test(id))return null;
 if(kind==='trademarkFamily')return '/account/organizations/'+org+'/trademarks/families?selected='+id;
 const base={patent:'patents',trademark:'trademarks',product:'products',family:'patents/families',portfolio:'portfolios'}[kind];
 return `/account/organizations/${org}/${base}/${id}`;
}

export const auditAssetDeleteKinds={
 'patent.asset.deleted':'asset','patent.family.deleted':'family','patent.portfolio.deleted':'portfolio',
 'product.delete':'product','patent.legal_event.deleted':'legal_event',
 'valuation.deleted':'valuation','valuation.dcf.deleted':'royalty_dcf',
} as const;
export type AuditRecycleKind=(typeof auditAssetDeleteKinds)[keyof typeof auditAssetDeleteKinds];
const targetRecycleKinds:Partial<Record<AuditTarget,AuditRecycleKind>>={patent:'asset',product:'product',family:'family',portfolio:'portfolio'};
export const auditRecycleKind=(action:string,kind:AuditTarget|null)=>Object.hasOwn(auditAssetDeleteKinds,action)
 ?auditAssetDeleteKinds[action as keyof typeof auditAssetDeleteKinds]:kind?targetRecycleKinds[kind]??null:null;

export function auditEvidenceHref(org:string,kind:AuditTarget,id:string,action:string) {
 const base=auditTargetHref(org,kind,id);
 if(!base||auditTarget(action)!==kind)return null;
 if(kind==='product'&&action.startsWith('product.revenue.'))return base+'#revenue-review';
 if(kind==='product'&&(action==='product.patent.linked'||action==='product.patent.unlinked'))return base+'#product-patents';
 if(kind==='patent'&&action.startsWith('patent.asset.'))return base+'#patent-details';
 return base;
}
