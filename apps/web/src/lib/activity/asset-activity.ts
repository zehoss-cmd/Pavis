export const activityFilters = { all:'전체', viewed:'열람', changes:'변경' } as const;
export type ActivityFilter = keyof typeof activityFilters;
export type AssetReference = { org:string; kind:'patent'|'product'; asset:string };
export type AssetActor = { actor_id:string|null; actor_label:string|null };
export type LastAssetSave = AssetActor & { occurred_at:string };
export type AssetEvent = LastAssetSave & {
  id:string; event_kind:'viewed'|'created'|'saved'|'deleted'|'restored'; changed_fields:string[];
};
export type ActivityCursor = Pick<AssetEvent,'id'|'occurred_at'>;
export const activityPageSize=25;
export const eventLabels = { viewed:'상세 열람', created:'등록', saved:'수정 저장', deleted:'삭제', restored:'복구' };
export const fieldLabels:Record<string,string> = {
  title:'특허 제목', jurisdiction:'관할', family_id:'패밀리', application_number:'출원번호',
  publication_number:'공개번호', registration_number:'등록번호', rights_holder:'권리자',
  inventors:'발명자', filing_date:'출원일', priority_date:'우선일', legal_status:'법적 상태',
  source:'출처', verified_date:'확인일', name:'제품명', launch_year:'출시연도',
  revenue_year:'매출연도', revenue_amount:'매출액', revenue_currency:'통화',
};
const formatter=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
export function activityDate(value:string) { return formatter.format(new Date(value)); }
export function activityActor(actor:AssetActor) {
 return actor.actor_id ? [actor.actor_label, '계정 '+actor.actor_id.slice(-8)].filter(Boolean).join(' · ') : '시스템';
}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function activityArgs(ref:AssetReference) {
 if (!ref || typeof ref.org!=='string' || !uuid.test(ref.org) || typeof ref.asset!=='string' || !uuid.test(ref.asset)
     || (ref.kind!=='patent' && ref.kind!=='product')) return null;
 return {p_org:ref.org,p_kind:ref.kind,p_asset:ref.asset};
}
export function validActivityFilter(filter:unknown):filter is ActivityFilter {
 return typeof filter==='string' && Object.hasOwn(activityFilters,filter);
}
export function validActivityCursor(cursor:ActivityCursor|null) {
 return cursor===null || (!!cursor && typeof cursor.id==='string' && uuid.test(cursor.id) &&
  typeof cursor.occurred_at==='string' && cursor.occurred_at.length<=40 && Number.isFinite(Date.parse(cursor.occurred_at)));
}
