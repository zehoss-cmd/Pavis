import {familyMaxPage,familyPageSize,parseFamilySearch} from './family-search.ts';

export const familyListSorts={
 name:'이름 가나다순',name_desc:'이름 역순',updated:'최근 수정순',linked:'연결 특허 많은 순',
 jurisdictions:'관할 수 많은 순',my_updated:'내 최근 수정순',
} as const;
export type FamilyListSort=keyof typeof familyListSorts;
export const familyListSizes=[10,25,50] as const;
export type FamilyListSize=(typeof familyListSizes)[number];
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const familyListAnchor=(id:string)=>'family-'+id;
export function parseFamilyListSort(sort:unknown,mine=false):FamilyListSort {
 if(sort==='my_updated')return mine?'my_updated':'name';
 return sort==='name_desc'||sort==='updated'||sort==='linked'||sort==='jurisdictions'?sort:'name';
}
export function parseFamilyListView(input:{q?:unknown;page?:unknown;sort?:unknown;size?:unknown;mine?:unknown;anchor?:unknown}){
 const mine=input.mine==='1';
 const size=input.size==='10'?10:input.size==='50'?50:25;
 const anchor=typeof input.anchor==='string'&&uuid.test(input.anchor)?input.anchor.toLowerCase():'';
 return {...parseFamilySearch(input),sort:parseFamilyListSort(input.sort,mine),size,mine,anchor} as const;
}
type ListOptions={size?:FamilyListSize;mine?:boolean;anchor?:string};
export function familyListPageQuery(q:string,page:number,sort:FamilyListSort,options:ListOptions={}){
 const params=new URLSearchParams();
 if(q)params.set('q',q);
 if(sort!=='name')params.set('sort',sort);
 if(page>1)params.set('page',String(page));
 if(options.size&&options.size!==familyPageSize)params.set('size',String(options.size));
 if(options.mine)params.set('mine','1');
 if(options.anchor&&uuid.test(options.anchor))params.set('anchor',options.anchor.toLowerCase());
 return '?'+params.toString();
}
export function parseFamilyListOrigin(value:unknown,expectedId:string) {
 if(typeof value!=='string'||value.length>1000||!uuid.test(expectedId))return null;
 const raw=new URLSearchParams(value);
 const view=parseFamilyListView(Object.fromEntries(raw));
 if(view.anchor!==expectedId.toLowerCase())return null;
 return familyListPageQuery(view.q,view.page,view.sort,view);
}
export function familyListPagination(page:number,count:number,length:number,size:number=familyPageSize) {
 const totalPages=Math.max(1,Math.ceil(count/size));
 const last=Math.min(totalPages,familyMaxPage);
 return {last,current:Math.min(page,last),capped:totalPages>familyMaxPage,
  first:length>0?(page-1)*size+1:0,lastItem:length>0?(page-1)*size+length:0};
}
export const familyRecentLimit=8;
export function familyRecentSearches(raw:string){
 try{
  const items:unknown=JSON.parse(raw);
  return Array.isArray(items)?[...new Set(items.flatMap(item=>{
   const q=parseFamilySearch({q:item}).q;return q?[q]:[];
  }))].slice(0,familyRecentLimit):[];
 }catch{return [];}
}
