export const categories = {
  food:'식품·바이오소재', chemicals:'화학', materials:'소재', electronics:'전자',
  software:'소프트웨어', medical:'의료', manufacturing:'제조·공정', other:'기타',
} as const;

export const modes = {assignment:'양도',license:'라이선스',either:'양도 또는 라이선스'} as const;
export const stages = {draft:'초안',published:'게시됨',withdrawn:'게시 중단'} as const;
export const publicRights = {granted:'등록',pending:'공개된 출원'} as const;

export type Category=keyof typeof categories;
export type Mode=keyof typeof modes;
export type ListingContent={headline:string;summary:string;category:Category;mode:Mode};
export type CatalogListing=ListingContent & {listing_id:string;rights_status:keyof typeof publicRights};
export type AssetListing={
  stage:keyof typeof stages|null; revision:number; headline:string|null; summary:string|null;
  category:Category|null; mode:Mode|null; can_approve:boolean; rights_status:string; eligible:boolean;
};

export function readListingDraft(form:FormData):ListingContent|null {
  const category=form.get('category'), mode=form.get('mode'), headline=form.get('headline'), summary=form.get('summary');
  if(typeof category!=='string'||!Object.hasOwn(categories,category)||typeof mode!=='string'||!Object.hasOwn(modes,mode)
    ||typeof headline!=='string'||typeof summary!=='string')return null;
  const h=headline.trim(),s=summary.trim();
  if(h.length<4||h.length>80||s.length<16||s.length>500||/https?:\/\/|www\.|@/i.test(h+' '+s))return null;
  return {headline:h,summary:s,category:category as Category,mode:mode as Mode};
}

export function readListingRevision(form:FormData):number|null {
  const value=form.get('revision');
  if(typeof value!=='string'||!/^\d{1,10}$/.test(value))return null;
  const revision=Number(value);
  return revision<=2147483647?revision:null;
}

export const catalogModes={assignment:modes.assignment,license:modes.license} as const;
export type CatalogFilters={category:Category|null;mode:keyof typeof catalogModes|null;rights:keyof typeof publicRights|null;page:number};

function catalogOption<T extends string>(values:Record<T,string>,value:unknown):T|null {
 return typeof value==='string'&&Object.hasOwn(values,value)?value as T:null;
}
export function readCatalogFilters(query:Record<string,unknown>):CatalogFilters {
 const requested=query.page;
 return {
  category:catalogOption(categories,query.category),mode:catalogOption(catalogModes,query.mode),rights:catalogOption(publicRights,query.rights),
  page:typeof requested==='string'&&/^\d{1,3}$/.test(requested)?Math.min(100,Math.max(1,Number(requested))):1,
 };
}
export function catalogHref(filters:CatalogFilters,page=filters.page) {
 const params=new URLSearchParams();
 if(filters.category)params.set('category',filters.category);
 if(filters.mode)params.set('mode',filters.mode);
 if(filters.rights)params.set('rights',filters.rights);
 if(page>1)params.set('page',String(page));
 return '/account/marketplace'+(params.size?'?'+params:'');
}

export type ListingDraftFeedback={error:'stale'|'invalid'|'write'|null};
export function listingReviewStep(listing:Pick<AssetListing,'stage'|'eligible'|'can_approve'>) {
 if(listing.stage==='published')return {step:3,label:'거래 목록에 표시 중',hint:listing.can_approve?'수정하려면 먼저 게시를 중단하세요.':'게시 중단은 조직 관리자만 할 수 있습니다.'};
 if(listing.stage==='withdrawn')return {step:1,label:'게시 중단',hint:'내용을 확인해 비공개 초안으로 다시 저장하면 승인부터 재개할 수 있습니다.'};
 if(!listing.stage)return {step:1,label:'초안 작성',hint:'초안을 저장해도 다른 조직에 공개되지 않습니다.'};
 if(!listing.eligible)return {step:2,label:'공개 요건 미충족',hint:'기록의 공개번호 또는 등록번호와 권리 상태를 확인하세요.'};
 return {step:2,label:listing.can_approve?'게시 검토 가능':'관리자 승인 필요',hint:listing.can_approve?'저장된 미리보기의 공개 범위를 확인하세요.':'초안은 비공개입니다. 조직 관리자에게 검토를 요청하세요.'};
}
