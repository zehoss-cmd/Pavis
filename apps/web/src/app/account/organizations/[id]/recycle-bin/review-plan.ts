import {createHash} from 'node:crypto';
import {recycleRestorePlan,type RecyclePreview} from '@/domain/recycle/workbench';

export function recyclePlanSignature(organization:string,account:string,ids:string[],preview:RecyclePreview[]){
 const plan=recycleRestorePlan(ids,preview);
 const contents=plan.selected.map(row=>[
  row.id,row.kind,row.record_id,row.name,row.deleted_at,row.expires_at,row.duplicate_application,row.dependency_kind,
  row.dependency_id,row.dependency_archive_id,row.model_missing,row.already_exists,
 ]);
 return createHash('sha256').update(JSON.stringify([organization,account,ids,contents,plan.ordered.map(row=>row.id),plan.blocked.map(row=>[row.id,row.reason])])).digest('hex');
}
