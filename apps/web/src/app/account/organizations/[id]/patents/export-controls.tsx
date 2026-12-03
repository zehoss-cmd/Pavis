'use client';

import { useState } from 'react';
import { DownloadButton } from '@/components/download-button';
import { patentPageQuery, type parsePatentSearch } from '@/lib/patents/search';
import { maxCsvRows, maxPatentImportKilobytes } from '@/lib/patents/import-file';
import { patentExportLimit } from '@/domain/patents/export-limit';

export function PatentExportControls({org,search,count,pageCount}:{
 org:string;search:ReturnType<typeof parsePatentSearch>;count:number;pageCount:number;
}) {
 const [includeDate,setIncludeDate]=useState(false);
 const [scope,setScope]=useState<'all'|'page'>('all');
 const path=`/account/organizations/${org}/patents/export`;
 const allQuery=patentPageQuery(search,1);
 const pageOnly=scope==='page';
 const excel=new URLSearchParams(pageOnly ? patentPageQuery(search,search.page) : allQuery);
 excel.set('format','xlsx');
 if(pageOnly) excel.set('scope','page');
 const total=pageOnly ? pageCount : count;

 if(count===0) return <p>내보낼 검색 결과가 없습니다.</p>;
 return <section className="patent-export" aria-label="특허 내보내기">
  <label>Excel 내보내기 범위 <select value={scope}
   onChange={event=>setScope(event.target.value==='page' ? 'page' : 'all')}>
   <option value="all">전체 검색 결과</option>
   <option value="page" disabled={pageCount===0}>현재 페이지</option>
  </select></label>
  <label><input type="checkbox" checked={includeDate} onChange={event=>setIncludeDate(event.target.checked)}/> Excel 파일명에 날짜 추가</label>
  <p>선택한 범위 {total.toLocaleString('ko-KR')}건 · 전체 내보내기 최대 {patentExportLimit.toLocaleString('ko-KR')}건</p>
  {count<=patentExportLimit && <DownloadButton key={allQuery} href={path+allQuery}
   filename="pavis-patents.csv" format="csv" retryLabel="CSV 다운로드 다시 시도">검색 결과 CSV 다운로드</DownloadButton>}
  {total>0 && (pageOnly || count<=patentExportLimit) && <DownloadButton key={excel.toString()}
   href={`${path}?${excel}`} filename={pageOnly ? `pavis-patents-page-${search.page}.xlsx` : 'pavis-patents.xlsx'}
   format="xlsx" includeDate={includeDate} retryLabel="Excel 다운로드 다시 시도">Excel 다운로드</DownloadButton>}
  <p>다시 가져오기 한도는 파일당 {maxCsvRows}건, {maxPatentImportKilobytes}KB입니다.</p>
  {count>patentExportLimit && <p>전체 결과를 내려받으려면 검색 조건을 좁히세요. Excel에서 현재 페이지 범위를 선택할 수도 있습니다.</p>}
 </section>;
}
