import { activityActor,activityDate,type LastAssetSave } from '@/lib/activity/asset-activity';

export function LastAssetSaveValue({record,canAudit,failed}:{record:LastAssetSave|null;canAudit:boolean;failed:boolean}) {
 if(failed)return <>수정 일시를 확인하지 못했습니다.</>;
 if(!record)return <>기능 적용 후 수정 기록 없음</>;
 return <><time dateTime={record.occurred_at}>{activityDate(record.occurred_at)} KST</time>
  {canAudit&&<span title={record.actor_id??undefined}> · {activityActor(record)}</span>}</>;
}
