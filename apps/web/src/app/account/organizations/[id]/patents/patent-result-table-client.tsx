'use client';

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import Link from '@/components/navigation-link';
import { CopyPatentNumber } from '@/components/copy-patent-number';
import { type Asset } from './form-data';
import { PatentListDensity } from './list-density';
import { PatentStatus } from './patent-status';

type PatentRow=Pick<Asset,'id'|'title'|'jurisdiction'|'application_number'|'publication_number'|'registration_number'|'filing_date'|'legal_status'>&{href:string};
const extraFields=[
 ['filing_date','출원일'],
 ['publication_number','공개번호'],
 ['registration_number','등록번호'],
] as const;
const limit=3;
const fallback=()=>false;
const preferenceEvent='pavis:patent-bibliographic-columns';

function useExtraColumns(storageKey:string) {
 const [temporary,setTemporary]=useState<boolean|null>(null);
 const read=useCallback(()=>{
  try{return window.localStorage.getItem(storageKey)==='shown';}
  catch{return false;}
 },[storageKey]);
 const subscribe=useCallback((notify:()=>void)=>{
  function sync(event:StorageEvent){if(event.key===storageKey || event.key===null)notify();}
  window.addEventListener('storage',sync);
  window.addEventListener(preferenceEvent,notify);
  return ()=>{window.removeEventListener('storage',sync);window.removeEventListener(preferenceEvent,notify);};
 },[storageKey]);
 const shown=useSyncExternalStore(subscribe,read,fallback);
 return [temporary??shown,(next:boolean)=>{
  try{
   if(next)window.localStorage.setItem(storageKey,'shown');
   else window.localStorage.removeItem(storageKey);
   setTemporary(null);
   window.dispatchEvent(new Event(preferenceEvent));
  }catch{setTemporary(next);}
 }] as const;
}

export function PatentResultTableClient({rows,densityKey}:{rows:PatentRow[];densityKey:string}) {
 const [extras,setExtras]=useExtraColumns(densityKey+':extra-columns');
 const [selecting,setSelecting]=useState(false);
 const [ids,setIds]=useState<string[]>([]);
 const [showComparison,setShowComparison]=useState(false);
 const panelId=useId(), helpId=useId();
 const panelHeading=useRef<HTMLHeadingElement>(null);
 const compareButton=useRef<HTMLButtonElement>(null);
 const toggleButton=useRef<HTMLButtonElement>(null);
 const selected=rows.filter(row=>ids.includes(row.id));
 useEffect(()=>{if(showComparison)panelHeading.current?.focus();},[showComparison]);
 function toggle(id:string) {
  setIds(prev=>prev.includes(id)?prev.filter(value=>value!==id):prev.length<limit?[...prev,id]:prev);
 }
 return <div className="patent-result-list record-list">
  <div className="record-list-toolbar patent-review-toolbar">
   <PatentListDensity key={densityKey} storageKey={densityKey}/>
   <label><input type="checkbox" checked={extras} onChange={event=>setExtras(event.currentTarget.checked)}/> 서지 항목 더 보기</label>
   {rows.length>1 && <button className="ipf-button patent-review-button" ref={toggleButton} type="button" aria-pressed={selecting} onClick={()=>{
    setSelecting(!selecting); setIds([]); setShowComparison(false);
   }}>특허 비교</button>}
  </div>
  {selecting && <div className="patent-compare-controls">
   <p id={helpId} role="status">현재 페이지에서 최대 3건 · {selected.length}건 선택</p>
   <button className="ipf-button patent-review-button" type="button" ref={compareButton} aria-expanded={showComparison} aria-controls={panelId}
    disabled={selected.length<2} onClick={()=>setShowComparison(!showComparison)}>선택한 특허 비교</button>
   {ids.length>0 && <button className="ipf-button patent-review-button" type="button" onClick={()=>{
    setIds([]);setShowComparison(false);toggleButton.current?.focus();
   }}>선택 지우기</button>}
  </div>}
  {selecting && <section className="patent-compare-panel" id={panelId} hidden={!showComparison || selected.length<2} aria-labelledby={panelId+'-title'}>
   <div className="patent-compare-heading"><h3 id={panelId+'-title'} ref={panelHeading} tabIndex={-1}>특허 서지정보 비교</h3>
    <button className="ipf-button patent-review-button" type="button" onClick={()=>{
     setShowComparison(false);compareButton.current?.focus();
    }}>비교 닫기</button>
   </div>
   <div className="patent-compare-cards">{selected.map(asset=><article key={asset.id}>
    <h4><Link href={asset.href}>{asset.title}</Link></h4>
    <dl>
     <div><dt>관할</dt><dd>{asset.jurisdiction || '미입력'}</dd></div>
     <div><dt>법적 상태</dt><dd><PatentStatus value={asset.legal_status}/></dd></div>
     <div><dt>출원번호</dt><dd>{asset.application_number || '미입력'}</dd></div>
     {extraFields.map(([field,label])=><div key={field}><dt>{label}</dt><dd>{asset[field] || '미입력'}</dd></div>)}
    </dl>
   </article>)}</div>
  </section>}
  <div className="patent-result-scroll">
   <table className="record-list-table" aria-label="특허 검색 결과" role="table" data-extra={extras}>
    <thead role="rowgroup"><tr role="row">
     {selecting && <th scope="col" role="columnheader">비교</th>}
     <th scope="col" role="columnheader">발명의 명칭</th><th scope="col" role="columnheader">관할</th>
     <th scope="col" role="columnheader">출원번호</th><th scope="col" role="columnheader">법적 상태</th>
     {extras && extraFields.map(([field,label])=><th scope="col" role="columnheader" key={field}>{label}</th>)}
     <th scope="col" role="columnheader">작업</th>
    </tr></thead>
    <tbody role="rowgroup">
     {rows.map(asset=><tr key={asset.id} role="row">
      {selecting && <td className="patent-compare-cell" role="cell"><label>
       <input type="checkbox" aria-label={asset.title+' 비교 선택'} aria-describedby={helpId} checked={ids.includes(asset.id)}
        disabled={ids.length>=limit && !ids.includes(asset.id)} onChange={()=>{
         toggle(asset.id);
         if(ids.includes(asset.id) && ids.length===2)setShowComparison(false);
        }}/> 비교
      </label></td>}
      <td className="record-list-title" role="cell"><Link href={asset.href}>{asset.title}</Link></td>
      <td className="record-list-country" role="cell"><span className="record-mobile-label" aria-hidden="true">관할 </span>{asset.jurisdiction}</td>
      <td className="record-list-number" role="cell"><span className="record-mobile-label" aria-hidden="true">출원번호 </span>{asset.application_number || '미입력'}</td>
      <td className="record-list-status" role="cell"><PatentStatus value={asset.legal_status}/></td>
      {extras && extraFields.map(([field,label])=><td key={field} className="patent-extra-cell" role="cell"><span className="record-mobile-label" aria-hidden="true">{label} </span>{asset[field] || '미입력'}</td>)}
      <td className="record-list-action" role="cell">{asset.application_number&&<CopyPatentNumber label={`${asset.title} 출원번호`} value={asset.application_number} compact/>}</td>
     </tr>)}
    </tbody>
   </table>
  </div>
 </div>;
}
