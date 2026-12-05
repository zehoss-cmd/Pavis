import { isListedPatentJurisdiction, patentJurisdictionGroups } from '@/lib/patents/jurisdictions';

/** Include an already saved or imported code even if it is outside the preset list. */
export function PatentJurisdictionOptions({placeholder,current=''}:{placeholder:string;current?:string}) {
 return <>
  <option value="">{placeholder}</option>
  {current && !isListedPatentJurisdiction(current) && <optgroup label="기존 값"><option value={current}>{current}</option></optgroup>}
  {patentJurisdictionGroups.map(group=><optgroup key={group.label} label={group.label}>
   {group.entries.map(([code,name])=><option key={code} value={code}>{name} · {code}</option>)}
  </optgroup>)}
 </>;
}
