'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from '@/components/navigation-link';
import { patentQualityRules, qualityScopeQuery, sortQualityRows, visibleQualityRules, qualityPriorityRules, requiredQualityRule, qualityAssetId } from '@/domain/patents/quality';
import { qualityCsv } from '@/domain/patents/quality-csv';
import { QualityDownload } from './quality-download';
import { QualityDiff } from './quality-diff';
import { readStringList, useQualityLocal, writeQualityLocal } from './quality-local';
import { pageSize } from '@/lib/patents/search';

type Finding = {id:string; title:string|null; jurisdiction:string|null; number:string|null; rules:number[]};
type Batch = {started:string; today:string; scanned:number; findings:Finding[]; jurisdictionCounts?:Record<string,[number,number]>; next:string|null};
type Scan =
  | {status:'loading'; scanned:number}
  | {status:'error'}
  | {status:'done'; scanned:number; today:string; started:string; findings:Finding[]; counts:Map<number,number>; jurisdictionCounts:Map<string,[number,number]>; total:number};

function scanQuery(rule:number, page:number, country:string, sort:string, priority='',work='') {
  const query=qualityScopeQuery(country,sort,rule,true);
  if(priority)query.set('priority',priority);
  if(work)query.set('work',work);
  if (page > 1) query.set('page',String(page));
  return query.toString();
}

export function OrganizationQuality({base,canWrite,rule,page,country='',sort='',priority='',reviewAfter='',account,org,workStatus=''}:{
  base:string; canWrite:boolean; rule:number; page:number; country?:string; sort?:string; priority?:string; reviewAfter?:string; account?:string; org?:string; workStatus?:string;
}) {
  const [attempt, setAttempt] = useState(0);
  const [scan, setScan] = useState<Scan>({status:'loading', scanned:0});
  const router = useRouter();
  const [changing,startChange]=useTransition();
  const [message,setMessage]=useState('');
  const trackingKey='pavis:quality:remediation:v1:'+account+':'+org;
  const rawLocal=useQualityLocal(trackingKey);
  const marked=useMemo(()=>new Set(readStringList(rawLocal,2000)),[rawLocal]);
  const track=Boolean(account&&org);
  const localKey=(asset:string,number:number)=>asset+':'+number;
  const exportLimit=10000;
  useEffect(() => {
    const controller = new AbortController();
    async function run() {
      const findings: Finding[] = [];
      const counts = new Map<number,number>();
      let total = 0;
      const jurisdictionCounts=new Map<string,[number,number]>();
      let scanned = 0;
      let after: string|null = null;
      const query = new URLSearchParams();
      if(country)query.set('country',country);
      do {
        const response = await fetch(base+'/quality/batch?'+query, {cache:'no-store',signal:controller.signal});
        if (!response.ok) throw new Error('scan failed');
        const batch: Batch = await response.json();
        if (controller.signal.aborted) return;
        scanned += batch.scanned;
        for(const [code,[checked,affected]] of Object.entries(batch.jurisdictionCounts??{})){
          const [previousChecked,previousAffected]=jurisdictionCounts.get(code)??[0,0];
          jurisdictionCounts.set(code,[previousChecked+checked,previousAffected+affected]);
        }
        for (const finding of batch.findings) {
          findings.push(finding);
          for (const number of finding.rules) counts.set(number,(counts.get(number) ?? 0)+1);
          total += finding.rules.length;
        }
        if (batch.next === null) {
          setScan({status:'done',scanned,today:batch.today,started:batch.started,findings,counts,jurisdictionCounts,total});
          return;
        }
        if (after !== null && batch.next <= after) throw new Error('invalid cursor');
        after = batch.next;
        query.set('after',after);
        query.set('started',batch.started);
        setScan({status:'loading',scanned});
      } while (!controller.signal.aborted);
    }
    run().catch(() => { if (!controller.signal.aborted) setScan({status:'error'}); });
    return () => controller.abort();
  },[base,attempt,country]);

  if (scan.status === 'error') return <div className="load-error" role="alert">
    <p>조직 전체 점검을 마치지 못했습니다.</p>
    <button onClick={() => {setScan({status:'loading',scanned:0}); setAttempt(attempt+1);}}>다시 점검</button>
  </div>;
  if (scan.status === 'loading') return <p role="status">조직 전체 점검 중 · {scan.scanned}건 확인</p>;

  const byScope=scan.findings.map(finding=>({...finding,rules:qualityPriorityRules(visibleQualityRules(finding.rules,rule),priority)}))
   .filter(finding=>finding.rules.length>0);
  const byWork=byScope.map(finding=>({...finding,rules:finding.rules.filter(number=>!workStatus||
   marked.has(localKey(finding.id,number))===(workStatus==='remediation'))})).filter(finding=>finding.rules.length>0);
  const filtered=sort==='priority'
   ? [...byWork].sort((a,b)=>b.rules.filter(requiredQualityRule).length-a.rules.filter(requiredQualityRule).length||b.rules.length-a.rules.length)
   : sortQualityRows(byWork,sort,finding=>finding.rules.length);
  const last = Math.max(1,Math.ceil(filtered.length/pageSize));
  const current = Math.min(page,last);
  const href = (number:number) => '?'+scanQuery(rule,number,country,sort,priority,workStatus);
  function detailHref(asset:Finding,index:number){
   const query=new URLSearchParams(scanQuery(rule,Math.floor(index/pageSize)+1,country,sort,priority,workStatus));
   const following=filtered[index+1];
   if(canWrite&&following&&qualityAssetId(following.id))query.set('review_after',following.id);
   return base+'/'+asset.id+'?'+new URLSearchParams({return_quality:query.toString()})+(canWrite?'#edit-patent':'');
  }
  const queuedIndex=reviewAfter&&canWrite?filtered.findIndex(asset=>asset.id===reviewAfter):-1;
  const displayed=filtered.slice((current-1)*pageSize,current*pageSize);
  const rowsFor=(list:readonly Finding[])=>list.flatMap(asset=>asset.rules.map(number=>[
   asset.id,asset.title??'',asset.jurisdiction??'',asset.number??'',patentQualityRules[number-1][1],
  ]));
  const csvRows=rowsFor(displayed),totalRows=filtered.reduce((sum,asset)=>sum+asset.rules.length,0);
  const scopeLabel='조직 전체 · '+(country||'모든 관할');
  const allCsv=totalRows<=exportLimit&&totalRows>0?qualityCsv(scan.today,'전체',scan.scanned,rowsFor(filtered),scopeLabel+' · 조건 일치 전체 페이지'):undefined;
  const scopeCounts=new Map(scan.jurisdictionCounts);
  for(const code of country.split(',').filter(Boolean))if(!scopeCounts.has(code))scopeCounts.set(code,[0,0]);
  function change(priorityChoice:string,sortChoice:string,ruleChoice:number,workChoice=workStatus){
   startChange(()=>router.push('?'+scanQuery(ruleChoice,1,country,sortChoice,priorityChoice,workChoice),{scroll:false}));
  }
  const snapshot=org?{scope:{org,country,rule,priority},at:scan.started,
   findings:byScope.flatMap(asset=>asset.rules.map(number=>({id:asset.id,rule:number})))}:null;
  const statusChange=(asset:Finding)=>{
   const keys=asset.rules.map(number=>localKey(asset.id,number));
   const allMarked=keys.every(key=>marked.has(key));
   const next=allMarked?[...marked].filter(item=>!keys.includes(item)):[...new Set([...marked,...keys])];
   if(next.length>2000){setMessage('이 브라우저의 보완 표시 한도(2,000건)에 도달했습니다.');return;}
   setMessage(writeQualityLocal(trackingKey,next)?(allMarked?'보완 중 표시를 해제했습니다.':'보완 중으로 표시했습니다.'):'브라우저에 상태를 저장할 수 없습니다.');
  };
  return <>
    <p>기준일 {scan.today} · 점검 시작 후 등록된 특허는 다음 점검에 포함됩니다.</p>
    <ul aria-label="조직 전체 점검 요약">
      <li>점검 대상 {scan.scanned}건</li>
      <li>보완 항목 있음 {scan.findings.length}건</li>
      <li>발견 사항 없음 {scan.scanned-scan.findings.length}건</li>
      <li>전체 발견 사항 {scan.total}건</li>
    </ul>
    {scopeCounts.size>0&&<details><summary>관할별 점검 수</summary><ul aria-label="관할별 점검 수">
     {[...scopeCounts].sort(([a],[b])=>a.localeCompare(b)).map(([code,[checked,affected]])=>
      <li key={code}>{code==='WO'?'PCT (WO)':code} · 점검 {checked}건 · 발견 사항 있는 특허 {affected}건</li>)}
    </ul></details>}
    <label htmlFor="organization-quality-rule">점검 항목</label>
    <select id="organization-quality-rule" disabled={changing} value={rule} onChange={event => change(priority,sort,Number(event.target.value))}>
        <option value={0}>전체 규칙</option>
        {patentQualityRules.map(([number,label]) => <option key={number} value={number}>{label} · {scan.counts.get(number) ?? 0}건</option>)}
    </select>
    <label htmlFor="organization-quality-sort">특허별 정렬</label>
    <select id="organization-quality-sort" disabled={changing} value={sort} onChange={event=>change(priority,event.target.value,rule)}>
      <option value="">기본 점검순</option>
      <option value="findings">발견 사항 많은 순</option><option value="priority">필수 입력 누락 우선</option>
    </select>
    <label>점검 우선순위<select disabled={changing} value={priority} onChange={event=>change(event.target.value,sort,rule)}>
     <option value="">모든 우선순위</option><option value="required">필수 입력 누락</option><option value="reference">참고 점검</option>
    </select></label>
    <p>필수 입력은 PAVIS 등록 기준이며 법적 판단이 아닙니다.</p>
    {track&&<><label>내 보완 상태<select disabled={changing} value={workStatus} onChange={event=>change(priority,sort,rule,event.target.value)}>
     <option value="">모든 상태</option><option value="unmarked">미분류 발견</option><option value="remediation">보완 중</option>
    </select></label><p>미분류는 이 브라우저에서 아직 표시하지 않은 발견입니다. 처음 발견된 시점을 뜻하지 않습니다.</p><p role="status">{message}</p></>}
    {queuedIndex>=0&&<p><Link prefetch={false} href={detailHref(filtered[queuedIndex],queuedIndex)}>다음 보완 특허 열기</Link></p>}
    {reviewAfter&&canWrite&&queuedIndex<0&&<p>다음 후보가 현재 조건에 남아 있지 않습니다. 아래 결과에서 다시 선택해 주세요.</p>}
    {sort==='findings'&&<p>선택한 규칙에 해당하는 발견 사항 수가 많은 특허부터 표시합니다.</p>}
    {csvRows.length>0&&<QualityDownload csv={qualityCsv(scan.today,current,scan.scanned,csvRows,scopeLabel)}
      count={csvRows.length} all={allCsv} countAll={totalRows}/>}
    {totalRows>exportLimit&&<p>전체 결과가 {exportLimit.toLocaleString('ko-KR')}행을 초과했습니다. 관할이나 규칙을 좁히거나 현재 페이지만 받으세요.</p>}
    {snapshot&&<QualityDiff current={snapshot}/>}
    <h2>보완할 특허 {filtered.length}건</h2>
    {filtered.length === 0 ? <p>선택한 조건에서 발견 사항이 없습니다.</p> :
      <ul className="asset-list">{displayed.map((asset,index) =>
        <li key={asset.id}>
          <Link prefetch={false} href={detailHref(asset,(current-1)*pageSize+index)}>
            {asset.title?.trim() || '제목 없는 특허'} · {asset.jurisdiction || '관할 미입력'} · {asset.number || '출원번호 미입력'}
          </Link>
          <ul>{asset.rules.map(number=><li key={number}>{requiredQualityRule(number)?'필수 입력 누락':'참고 점검'} · {patentQualityRules[number-1][1]}
           {track&&marked.has(localKey(asset.id,number))&&' · 보완 중'}</li>)}</ul>
          {track&&canWrite&&<button type="button" onClick={()=>statusChange(asset)}>{asset.rules.every(number=>marked.has(localKey(asset.id,number)))?'보완 중 표시 해제':'표시된 항목을 보완 중으로'}</button>}
        </li>)}</ul>}
    {last > 1 && <nav aria-label="조직 전체 점검 결과 페이지" className="patent-pagination">
      {current > 1 && <Link href={href(current-1)} scroll={false}>이전 페이지</Link>}
      <span aria-current="page">{current} / {last}페이지</span>
      {current < last && <Link href={href(current+1)} scroll={false}>다음 페이지</Link>}
    </nav>}
  </>;
}
