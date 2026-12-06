'use client';

import {useState} from 'react';
import {CsvDownload} from '@/components/csv-download';
import { patentQualityRules } from '@/domain/patents/quality';
import {compareQualitySnapshots,qualitySnapshotCsv,qualitySnapshotMaxBytes,qualitySnapshotMaxFindings,readQualitySnapshot,type QualitySnapshot} from '@/domain/patents/quality-snapshots';

export function QualityDiff({current}:{current:QualitySnapshot}){
 const [previous,setPrevious]=useState<QualitySnapshot|null>(null);
 const [error,setError]=useState('');
 const diff=previous?compareQualitySnapshots(previous,current):null;
 const overflow=current.findings.length>qualitySnapshotMaxFindings;
 return <details>
  <summary>품질 점검 스냅샷 비교</summary>
  <p>전체 점검 범위의 발견 항목만 비교합니다. 같은 조직·관할·규칙·우선순위로 내려받은 이전 스냅샷이 필요합니다. 개인 브라우저의 보완 중 표시는 비교에서 제외합니다. 파일은 서버에 전송하지 않습니다.</p>
  <p>이번 점검에 없는 항목은 해소로 분류됩니다. 삭제, 관할 이동 또는 데이터 변화 때문일 수 있으므로 해결의 근거로 단정하지 마세요.</p>
  {overflow?<p>발견 사항 {qualitySnapshotMaxFindings.toLocaleString('ko-KR')}행 한도를 초과했습니다. 관할 또는 규칙을 좁혀 주세요.</p>:<>
   <CsvDownload csv={qualitySnapshotCsv(current)} filename="pavis-quality-snapshot.csv" label="현재 점검 스냅샷 CSV"/>
   <label>이전 스냅샷 파일<input type="file" accept=".csv,text/csv" onChange={async event=>{
    const file=event.target.files?.[0];setPrevious(null);setError('');
    if(!file)return;
    if(file.size>qualitySnapshotMaxBytes){setError('3MB 이내의 스냅샷 CSV만 열 수 있습니다.');return;}
    try{const found=readQualitySnapshot(await file.text());if(found)setPrevious(found);else setError('PAVIS에서 받은 유효한 스냅샷 CSV가 아닙니다.');}
    catch{setError('파일을 읽을 수 없습니다.');}
   }}/></label>
   {error&&<p role="alert">{error}</p>}
   {previous&&!diff&&<p role="alert">조직·관할·규칙·우선순위가 서로 다르거나 이전 스냅샷 시각이 이번보다 빠르지 않아 비교할 수 없습니다.</p>}
   {diff&&<div aria-label="스냅샷 비교 결과">{[
    ['새로 발견',diff.added],['해소로 분류',diff.resolved],['계속 발견',diff.persistent],
   ].map(([label,rows])=>typeof rows==='string'?null:<details key={String(label)}>
    <summary>{String(label)} {rows.length}건</summary>
    <ul>{rows.slice(0,20).map(row=><li key={row.id+':'+row.rule}>{row.id} · {patentQualityRules[row.rule-1][1]}</li>)}</ul>
    {rows.length>20&&<p>처음 20건을 표시합니다.</p>}
   </details>)}</div>}
  </>}
 </details>;
}
