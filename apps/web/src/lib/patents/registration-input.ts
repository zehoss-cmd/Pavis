/** Suggest only a formatting-only change for a recognisable Korean patent application number. */
export function suggestedKoreanApplicationNumber(jurisdiction:string, raw:string):string|null {
 if (jurisdiction!=='KR') return null;
 const value=raw.normalize('NFKC').trim();
 if (!/^(?:KR[\s-]*)?10[\s-]*[0-9]{4}[\s-]*[0-9]{7}$/i.test(value)) return null;
 const digits=value.replace(/[^0-9]/g,'');
 return raw===digits ? null : digits;
}
