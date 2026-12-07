import {trademarkQualityModes,type TrademarkQualityMode} from './quality.ts';
import {renewalModes} from './workspace.ts';
export const statuses = {
  draft: '준비 중', filed: '출원', examination: '심사', registered: '등록',
  refused: '거절', withdrawn: '취하', expired: '소멸',
} as const;
export const jurisdictions = {
  KR: '한국', US: '미국', JP: '일본', CN: '중국', EU: '유럽연합', GB: '영국',
  CA: '캐나다', AU: '호주', TW: '대만', VN: '베트남', SG: '싱가포르', WO: '마드리드 국제등록', ZZ: '기타',
} as const;
export const markTypes = {word:'문자', figurative:'도형', combined:'결합', other:'기타'} as const;
export const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
export const trademarkColumns = 'id,record_number,mark_name,mark_type,jurisdiction,status,management_number,application_number,registration_number,owner_name,nice_classes,filing_date,registration_date,renewal_date,goods_services,notes,updated_at,family_id';
type Status = keyof typeof statuses;
type Jurisdiction = keyof typeof jurisdictions;
type MarkType = keyof typeof markTypes;
export type TrademarkInput = {
  family_id:string|null; mark_name:string; mark_type:MarkType; jurisdiction:Jurisdiction; status:Status;
  management_number:string|null; application_number:string|null; registration_number:string|null; owner_name:string|null;
  nice_classes:number[]; filing_date:string|null; registration_date:string|null; renewal_date:string|null;
  goods_services:string|null; notes:string|null;
};
export type TrademarkRow = TrademarkInput & {id:string; record_number:string; updated_at:string};
export type TrademarkState = {error?:string; attempt?:number; values?:Record<string,string>};
const limits = {mark_name:200,management_number:80,application_number:80,registration_number:80,owner_name:200,goods_services:6000,notes:4000} as const;
export const isOption = <T extends object>(options:T, value:string):value is Extract<keyof T,string> => Object.hasOwn(options,value);
function isIsoDate(value:string) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value.startsWith('0000')) return false;
  const time=Date.parse(value+'T00:00:00Z');
  return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===value;
}
export function parseTrademark(form:FormData):{data:TrademarkInput;values:Record<string,string>}|{error:string;values:Record<string,string>} {
  const keys = [...Object.keys(limits),'mark_type','jurisdiction','status','nice_classes','filing_date','registration_date','renewal_date','family_id'];
  const values=Object.fromEntries(keys.map(key=>[key,String(form.get(key)??'').trim()]));
  const fail=(error:string)=>({error,values});
  if(!values.mark_name) return fail('표장명을 입력해 주세요.');
  if(Object.entries(limits).some(([key,max])=>Array.from(values[key]).length>max)) return fail('입력 길이 제한을 확인해 주세요.');
  const {mark_type,jurisdiction,status,family_id}=values;
  if(family_id&&!uuid.test(family_id)) return fail('올바른 상표패밀리를 선택해 주세요.');
  if(!isOption(markTypes,mark_type)||!isOption(jurisdictions,jurisdiction)||!isOption(statuses,status)) return fail('표장 유형, 관할, 상태는 목록에서 선택해 주세요.');
  const classInput=values.nice_classes.normalize('NFKC');
  if(classInput&&!/^\d{1,2}(?:[,\s]+\d{1,2})*$/.test(classInput)) return fail('지정상품류는 1~45 사이의 숫자를 쉼표로 구분해 주세요.');
  const nice_classes=classInput?[...new Set(classInput.split(/[,\s]+/).map(Number))].sort((a,b)=>a-b):[];
  if(nice_classes.some(n=>n<1||n>45)) return fail('지정상품류는 1~45 사이에서 입력해 주세요.');
  const {filing_date,registration_date,renewal_date}=values;
  if([filing_date,registration_date,renewal_date].some(d=>d&&!isIsoDate(d))) return fail('올바른 날짜를 입력해 주세요.');
  if((filing_date&&registration_date&&filing_date>registration_date)||(renewal_date&&(renewal_date<(registration_date||filing_date)))) return fail('출원일, 등록일, 갱신 예정일의 순서를 확인해 주세요.');
  return {values,data:{family_id:family_id||null,mark_name:values.mark_name,mark_type,jurisdiction,status,nice_classes,
    management_number:values.management_number||null, application_number:values.application_number||null,
    registration_number:values.registration_number||null, owner_name:values.owner_name||null,
    filing_date:filing_date||null, registration_date:registration_date||null, renewal_date:renewal_date||null,
    goods_services:values.goods_services||null, notes:values.notes||null,
  }};
}
export const TRADEMARK_PAGE_SIZE=25;
export function trademarkFilters(params:Record<string,string|string[]|undefined>) {
  const one=(key:string)=>typeof params[key]==='string'?params[key]:'';
  const q=one('q').trim().replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,100);
  const status=one('status'), jurisdiction=one('jurisdiction'), family=one('family'), renewal=one('renewal');
  const requestedQuality=one('quality');
  const quality:TrademarkQualityMode|''=isOption(trademarkQualityModes,requestedQuality)?requestedQuality:'';
  const raw=one('page'), page=/^\d{1,5}$/.test(raw)?Math.max(1,Number(raw)):1;
  return {q,status:isOption(statuses,status)?status:'',jurisdiction:isOption(jurisdictions,jurisdiction)?jurisdiction:'',family:uuid.test(family)?family:'',renewal:isOption(renewalModes,renewal)?renewal:'',quality,page};
}
export function trademarkHref(base:string, f:ReturnType<typeof trademarkFilters>, page=f.page) {
  const qs=new URLSearchParams();
  if(f.q) qs.set('q',f.q);
  if(f.status) qs.set('status',f.status);
  if(f.jurisdiction) qs.set('jurisdiction',f.jurisdiction);
  if(f.family) qs.set('family',f.family);
  if(f.renewal) qs.set('renewal',f.renewal);
  if(f.quality) qs.set('quality',f.quality);
  if(page>1) qs.set('page',String(page));
  return base+(qs.size?'?'+qs.toString():'');
}
