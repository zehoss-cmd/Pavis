'use client';
import {useState} from 'react';
import {mergeAssetEdit,reviewAssetEdit,type EditChoice,type EditGroup,type EditValues,type EditVersion} from '@/domain/workspace/asset-edit';
import './asset-conflict-review.css';

export function AssetConflictReview({base,mine,latest,groups,labels,onApply,display}:{
 base:EditValues;mine:EditValues;latest:EditVersion;groups:readonly EditGroup[];labels:Record<string,string>;
 onApply:(merged:EditValues)=>void;display?:(key:string,value:string)=>string;
}){
 const [choices,setChoices]=useState<Record<string,EditChoice>>({});
 const changes=reviewAssetEdit(groups,base,mine,latest.values);
 const merged=mergeAssetEdit(groups,base,mine,latest.values,choices);
 const show=(key:string,value:string)=>display?.(key,value)??(value||'미입력');
 return <section className="asset-conflict-review" aria-label="동시 편집 충돌 검토">
  <h3>최신 저장값과 내 입력 비교</h3>
  <p>다른 계정이 먼저 저장했습니다. 내 입력은 남아 있고 아직 저장되지 않았습니다.</p>
  {changes.length===0&&<p>표시할 차이는 없습니다. 현재 버전으로 갱신한 뒤 다시 저장할 수 있습니다.</p>}
  {changes.map(group=><div key={group.id} className="asset-conflict-group">
   {group.fields.length>1&&<p><strong>{group.id}</strong></p>}
   {group.fields.map(key=><div className="asset-conflict-field" key={key}><strong>{labels[key]??key}</strong><dl>
    <div><dt>편집 전</dt><dd>{show(key,base[key]??'')}</dd></div>
    <div><dt>최신 저장값</dt><dd>{show(key,latest.values[key]??'')}</dd></div>
    <div><dt>내 입력값</dt><dd>{show(key,mine[key]??'')}</dd></div>
   </dl></div>)}
   {group.overlap?<div className="asset-conflict-choices" role="group" aria-label={group.id+' 적용 값'}>
    <button type="button" aria-pressed={choices[group.id]==='latest'} onClick={()=>setChoices(old=>({...old,[group.id]:'latest'}))}>최신 저장값 사용</button>
    <button type="button" aria-pressed={choices[group.id]==='mine'} onClick={()=>setChoices(old=>({...old,[group.id]:'mine'}))}>내 입력값 사용</button>
   </div>:<p>최신 저장값을 반영합니다.</p>}
  </div>)}
  <button type="button" disabled={!merged} onClick={()=>{if(merged)onApply(merged);}}>편집 화면에 반영</button>
  <p>이 버튼은 저장하지 않습니다. 반영된 내용을 확인하고 ‘변경 저장’을 눌러 주세요.</p>
 </section>;
}
