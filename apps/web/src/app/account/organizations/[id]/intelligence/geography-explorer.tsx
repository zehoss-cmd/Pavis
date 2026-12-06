'use client';

import {useState} from 'react';
import Link from '@/components/navigation-link';
import {countryName,geographyCount as count,geographyFill,geographyList,geographySorts,type GeographyRow,type GeographySort} from '@/lib/patents/geography-explorer';
import './geography-explorer.css';

const statuses=[['pending_count','출원 중'],['granted_count','등록'],['unknown_count','미확인'],['rejected_count','거절'],['withdrawn_count','취하'],['expired_count','만료'],['lapsed_count','소멸'],['revoked_count','무효']] as const;
export function GeographyExplorer({organizationId,familyId,countries,selected,onSelect,onReset}:{
 organizationId:string;familyId:string;countries:GeographyRow[];selected:string;onSelect:(code:string)=>void;onReset:()=>void;
}){
 const [query,setQuery]=useState(''),[sort,setSort]=useState<GeographySort>('total');
 const [compared,setCompared]=useState<string[]>([]);
 const [copy,setCopy]=useState<{code:string;message:string}|null>(null);
 const active=countries.find(row=>row.jurisdiction===selected);
 const showing=geographyList(countries,query,sort);
 const shortlist=compared.flatMap(code=>countries.filter(row=>row.jurisdiction===code));
 const isCompared=compared.includes(selected);
 const short=shortlist.length<3;
 const listQuery=new URLSearchParams();
 if(selected)listQuery.set('country',selected);
 if(familyId)listQuery.set('family',familyId);
 async function copySelection(){
  const href=new URL(window.location.pathname,window.location.origin);
  if(familyId)href.searchParams.set('family',familyId);
  href.searchParams.set('country',selected);
  try{await navigator.clipboard.writeText(href.href);setCopy({code:selected,message:'현재 관할 링크를 복사했습니다.'});}
  catch{setCopy({code:selected,message:'복사할 수 없습니다. 브라우저 주소창에서 주소를 복사해 주세요.'});}
 }
 return <>
  <section className="panel patent-map-details" aria-labelledby="map-details-title">
   <h2 id="map-details-title" aria-live="polite">{active?`${countryName(active.jurisdiction)} (${active.jurisdiction})`:'국가를 선택하세요'}</h2>
   {active?<><p>특허 {count(active.total)}건</p><dl className="map-metrics">
     <div><dt>출원번호 입력</dt><dd>{count(active.applications)}건</dd></div><div><dt>등록번호 입력</dt><dd>{count(active.registrations)}건</dd></div>
    </dl><h3>법적 상태</h3><ul className="map-status-list">{statuses.map(([key,label])=><li key={key}><span>{label}</span><strong>{count(active[key])}건</strong></li>)}</ul>
    <Link className="workspace-primary map-results-link" href={`/account/organizations/${organizationId}/patents?${listQuery}`}>해당 특허 목록 보기</Link>
    <div className="pavis-geo-actions">
     <button type="button" disabled={!isCompared&&!short} onClick={()=>setCompared(previous=>previous.includes(selected)?previous.filter(code=>code!==selected):[...previous,selected].slice(0,3))}>
      {isCompared?'비교에서 빼기':'이 관할 비교에 추가'}
     </button>
     <button type="button" onClick={copySelection}>관할 링크 복사</button>
     <button type="button" onClick={onReset}>관할 선택 해제</button>
    </div>
    {!isCompared&&!short&&<p>최대 3개를 비교할 수 있습니다. 기존 관할을 빼고 추가하세요.</p>}
    <p role="status">{copy?.code===selected?copy.message:''}</p>
   </>:<p>지도 표식 또는 아래 목록에서 국가를 선택하세요.</p>}
  </section>
  <section className="panel patent-map-countries" aria-labelledby="map-countries-title">
   <h2 id="map-countries-title">국가·관할 목록</h2>
   {countries.length?<><div className="pavis-geo-filters">
    <label>관할 이름 또는 코드 검색<input type="search" value={query} maxLength={70} onChange={event=>setQuery(event.target.value)}/></label>
    <label>관할 정렬<select value={sort} onChange={event=>setSort(event.target.value as GeographySort)}>
     {Object.entries(geographySorts).map(([value,label])=><option key={value} value={value}>{label}</option>)}
    </select></label>
    {query&&<button type="button" className="pavis-geo-clear" onClick={()=>setQuery('')}>관할 검색어 지우기</button>}
   </div>
   <p aria-live="polite">표시 {showing.length} / {countries.length}개 관할 · 버튼의 건수는 전체 특허</p>
   {showing.length?<ul>{showing.map(row=><li key={row.jurisdiction}><button type="button" aria-pressed={selected===row.jurisdiction}
    onClick={()=>onSelect(row.jurisdiction)}><span>{countryName(row.jurisdiction)} ({row.jurisdiction})</span><strong>{count(row.total)}건</strong></button></li>)}</ul>:
    <p>일치하는 관할이 없습니다. 관할 이름이나 두 자리 코드를 확인하세요.</p>}</>:<p>표시할 특허가 없습니다. 특허 자산을 등록해 주세요.</p>}
  </section>
  {countries.length>0&&<section className="panel pavis-geo-comparison" aria-labelledby="pavis-geo-compare-title">
   <h2 id="pavis-geo-compare-title">관할 비교</h2>
   <p>최대 세 관할을 비교합니다. 비율은 관할별 전체 특허 중 번호 입력 비율이며 공식 출원·등록 성과가 아닙니다.</p>
   <p aria-live="polite">선택 {shortlist.length} / 3개</p>
   {shortlist.length>0?<div className="pavis-geo-cards">{shortlist.map(row=><article key={row.jurisdiction}>
    <h3>{countryName(row.jurisdiction)} ({row.jurisdiction})</h3>
    <dl><div><dt>전체 특허</dt><dd>{count(row.total)}건</dd></div>
    <div><dt>출원번호 입력</dt><dd>{count(row.applications)}건 · {geographyFill(row.applications,row.total)}</dd></div>
    <div><dt>등록번호 입력</dt><dd>{count(row.registrations)}건 · {geographyFill(row.registrations,row.total)}</dd></div>
    <div><dt>등록 상태 입력</dt><dd>{count(row.granted_count)}건</dd></div></dl>
    <button type="button" onClick={()=>setCompared(previous=>previous.filter(code=>code!==row.jurisdiction))} aria-label={`${row.jurisdiction} 비교 해제`}>비교 해제</button>
   </article>)}</div>:<p>관할 상세에서 ‘이 관할 비교에 추가’를 누르세요.</p>}
  </section>}
 </>;
}
