'use client';

import {useState} from 'react';
import { qualityCountries, qualityCountryLimit } from '@/domain/patents/quality';
import { isListedPatentJurisdiction, patentJurisdictionGroups } from '@/lib/patents/jurisdictions';
import { readStringList, useQualityLocal, writeQualityLocal } from './quality-local';

function Options(){return patentJurisdictionGroups.map(group=><optgroup key={group.label} label={group.label}>
 {group.entries.map(([code,label])=><option key={code} value={code}>{label} ({code})</option>)}
</optgroup>);}
export function QualityJurisdiction({country,account,org}:{country:string;account?:string;org?:string}) {
 const [selected,setSelected]=useState(()=>qualityCountries(country));
 const [message,setMessage]=useState('');
 const [additional,setAdditional]=useState('');
 const [savedChoice,setSavedChoice]=useState('');
 const canonical=[...selected].sort().join(',');
 const key='pavis:quality:presets:v1:'+account+':'+org;
 const combos=readStringList(useQualityLocal(key),10).filter(value=>qualityCountries(value).join(',')===value&&value);
 const canSave=Boolean(account && org);
 const primary=selected[0]??'';
 const toggle=(code:string)=>setSelected(previous=>previous.includes(code)?previous.filter(value=>value!==code):[...previous,code].slice(0,qualityCountryLimit));
 return <div>
  <input type="hidden" name="country" value={canonical}/>
  <label>점검 관할<select value={primary} onChange={event=>{
   const code=event.target.value;
   setSelected(previous=>code?[...new Set([code,...previous.slice(1)])]:[]);
  }}>
   <option value="">모든 관할</option>
   {primary && !isListedPatentJurisdiction(primary) && <option value={primary}>{primary}</option>}
   <Options/>
  </select></label>
  <details><summary>관할 여러 개 선택 {selected.length>0&&'· '+selected.join(', ')}</summary>
    <p>최대 {qualityCountryLimit}개. PCT 국제출원은 WO로 선택하세요.</p>
    <label>추가할 관할<select value={additional} onChange={event=>setAdditional(event.target.value)}><option value="">관할 선택</option><Options/></select></label>
    <button type="button" disabled={!additional||selected.includes(additional)||selected.length>=qualityCountryLimit}
     onClick={()=>{toggle(additional);setAdditional('');}}>관할 추가</button>
    <ul>{selected.map(code=><li key={code}><button type="button" onClick={()=>toggle(code)}>{code} 해제</button></li>)}</ul>
    {canSave&&<><p>관할 조합은 이 브라우저의 현재 계정·조직에만 저장됩니다.</p>
     <button type="button" disabled={selected.length<2||combos.includes(canonical)||combos.length>=10}
      onClick={()=>setMessage(writeQualityLocal(key,[canonical,...combos])?'관할 조합을 저장했습니다.':'브라우저에 저장할 수 없습니다.')}>현재 조합 저장</button>
     {combos.length>0&&<><label>저장한 관할 조합<select value={savedChoice} onChange={event=>setSavedChoice(event.target.value)}>
      <option value="">조합 선택</option>{combos.map(combo=><option key={combo} value={combo}>{combo.replaceAll(',',', ')}</option>)}</select></label>
      <button type="button" disabled={!savedChoice} onClick={()=>{setSelected(qualityCountries(savedChoice));setMessage('조합을 불러왔습니다. 관할 적용 버튼을 눌러 주세요.');}}>조합 불러오기</button>
      <button type="button" disabled={!savedChoice} onClick={()=>{setMessage(writeQualityLocal(key,combos.filter(item=>item!==savedChoice))?'저장한 조합을 삭제했습니다.':'브라우저에 저장할 수 없습니다.');setSavedChoice('');}}>선택한 조합 삭제</button></>}
     <p role="status">{message}</p></>}
  </details>
 </div>;
}
