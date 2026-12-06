import { isListedPatentJurisdiction, patentJurisdictionGroups } from '@/lib/patents/jurisdictions';

export function QualityJurisdiction({country}:{country:string}) {
 return <label>점검 관할<select name="country" defaultValue={country}>
  <option value="">모든 관할</option>
  {country && !isListedPatentJurisdiction(country) && <option value={country}>{country}</option>}
  {patentJurisdictionGroups.map(group=><optgroup key={group.label} label={group.label}>
   {group.entries.map(([code,label])=><option key={code} value={code}>{label} ({code})</option>)}
  </optgroup>)}
 </select></label>;
}
