import {familyMaxPage,familyPageSize,parseFamilySearch} from './family-search.ts';

export const familyListSorts={name:'이름 가나다순',name_desc:'이름 역순',updated:'최근 수정순'} as const;
export type FamilyListSort=keyof typeof familyListSorts;
export function parseFamilyListSort(sort:unknown):FamilyListSort {
 return sort==='name_desc'||sort==='updated'?sort:'name';
}
export function parseFamilyListView(input:{q?:unknown;page?:unknown;sort?:unknown}){
 return {...parseFamilySearch(input),sort:parseFamilyListSort(input.sort)};
}
export function familyListPageQuery(q:string,page:number,sort:FamilyListSort){
 const params=new URLSearchParams();
 if(q)params.set('q',q);
 if(sort!=='name')params.set('sort',sort);
 if(page>1)params.set('page',String(page));
 return '?'+params.toString();
}
export function familyListPagination(page:number,count:number,length:number) {
 const totalPages=Math.max(1,Math.ceil(count/familyPageSize));
 const last=Math.min(totalPages,familyMaxPage);
 return {last,current:Math.min(page,last),capped:totalPages>familyMaxPage,
  first:length>0?(page-1)*familyPageSize+1:0,lastItem:length>0?(page-1)*familyPageSize+length:0};
}
