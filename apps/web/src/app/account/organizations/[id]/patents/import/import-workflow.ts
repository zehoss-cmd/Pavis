import type { ImportState } from './state';

export type LocalImportState=ImportState & {reviewVersion?:string};

export function importWorkflow(state:LocalImportState,version:number) {
 const current=state.reviewVersion===String(version);
 return {
  registered:current && state.stage==='success',
  hasCurrentReview:current && state.stage==='preview',
  canCommit:current && state.stage==='preview' && state.errors.length===0 && state.rows.length>0,
 };
}
