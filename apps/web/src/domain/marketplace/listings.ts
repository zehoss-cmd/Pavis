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
