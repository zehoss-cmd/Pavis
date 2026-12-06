import type {PatentLookup} from '@/lib/patent-providers/types';

export type LookupProvider='kipris'|'google';
export const lookupNames={kipris:'KIPRISPlus',google:'Google Patents 공개 데이터'} as const;

export function normalizeExternalNumber(provider:LookupProvider,raw:string):string {
 if(raw.length>72)return '';
 const value=raw.normalize('NFKC').trim().toUpperCase().replace(/[‐‑‒–—−]/g,'-');
 if(provider==='kipris'){
  if(!/^(?:KR[\s-]*)?[\d\s-]+$/.test(value))return '';
  const digits=value.replace(/[^\d]/g,'');
  return /^\d{13}$/.test(digits)?digits:'';
 }
 const separated=value.match(/^([A-Z]{2})[\s-]+([A-Z0-9]{1,20})[\s-]+([A-Z0-9]{1,3})$/);
 if(separated)return separated.slice(1).join('-');
 // Compact input is ambiguous if the publication serial is not purely numeric.
 const compact=value.match(/^([A-Z]{2})[\s-]*([0-9]{1,20})[\s-]*([A-Z][0-9]{0,2})$/);
 return compact?compact.slice(1).join('-'):'';
}
const mapping=[
 ['title','발명의 명칭'],['jurisdiction','관할'],['application_number','출원번호'],['publication_number','공개번호'],
 ['registration_number','등록번호'],['rights_holder','권리자'],['filing_date','출원일'],['source','정보 출처'],
] as const satisfies ReadonlyArray<readonly [keyof PatentLookup,string]>;

export function previewExternalMapping(result:PatentLookup) {
 return mapping.map(([key,label])=>({key,label,value:result[key].trim()}));
}
