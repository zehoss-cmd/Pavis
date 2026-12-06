export type GeographyRow={jurisdiction:string;total:number;applications:number;registrations:number;unknown_count:number;pending_count:number;granted_count:number;rejected_count:number;withdrawn_count:number;expired_count:number;lapsed_count:number;revoked_count:number};
export const geographySorts={total:'특허 많은 순',name:'관할 이름순',applications:'출원번호 기재 많은 순',registrations:'등록번호 기재 많은 순'} as const;
export type GeographySort=keyof typeof geographySorts;
const names=new Intl.DisplayNames(['ko'],{type:'region'});
const collator=new Intl.Collator('ko');
const offices:Record<string,string>={WO:'PCT 국제출원',EP:'유럽 특허청 (EPO)',IB:'WIPO 국제사무국',OA:'아프리카 지식재산기구 (OAPI)',AP:'아프리카 지역 지식재산기구 (ARIPO)',EA:'유라시아 특허기구 (EAPO)'};
export function countryName(code:string){try{return offices[code]??names.of(code)??code;}catch{return code;}}
export function geographyCount(value:number){return Number(value).toLocaleString('ko-KR');}
export function registeredJurisdiction(value:unknown,rows:readonly GeographyRow[]){
 const code=typeof value==='string'&&/^[A-Z]{2}$/i.test(value)?value.toUpperCase():'';
 return code&&rows.some(row=>row.jurisdiction===code)?code:'';
}
export function geographyList(rows:readonly GeographyRow[],query:string,sort:GeographySort){
 const alias:Record<string,string>={KR:'한국',US:'USA'};
 const needle=query.trim().toLocaleLowerCase('ko').slice(0,70);
 const compare=(a:GeographyRow,b:GeographyRow)=>collator.compare(countryName(a.jurisdiction),countryName(b.jurisdiction))||a.jurisdiction.localeCompare(b.jurisdiction);
 return rows.filter(row=>!needle||(`${countryName(row.jurisdiction)} ${row.jurisdiction} ${alias[row.jurisdiction]??''}`).toLocaleLowerCase('ko').includes(needle))
  .sort((a,b)=>sort==='name'?compare(a,b):Number(b[sort])-Number(a[sort])||compare(a,b));
}
export function geographyFill(count:number,total:number){
 const ratio=Number(total)>0?Number(count)/Number(total):null;
 return ratio!==null?new Intl.NumberFormat('ko-KR',{style:'percent',maximumFractionDigits:1}).format(ratio):'—';
}
