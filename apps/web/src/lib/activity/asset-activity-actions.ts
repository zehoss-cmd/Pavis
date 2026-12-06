'use server';

import { createClient } from '@/lib/supabase/server';
import { activityArgs,activityPageSize,validActivityCursor,validActivityFilter,type ActivityCursor,type ActivityFilter,type AssetEvent,type AssetReference } from './asset-activity';

export async function recordAssetView(ref:AssetReference) {
 const args=activityArgs(ref);
 if(!args)return false;
 const supabase=await createClient();
 const {error}=await supabase.rpc('log_asset_view',args);
 return !error;
}

export async function loadAssetActivity(ref:AssetReference,filter:ActivityFilter,cursor:ActivityCursor|null) {
 const args=activityArgs(ref);
 if(!args || !validActivityFilter(filter) || !validActivityCursor(cursor))return null;
 const supabase=await createClient();
 const {data,error}=await supabase.rpc('list_asset_activity',{
  ...args,p_filter:filter,p_before_time:cursor?.occurred_at??null,p_before_id:cursor?.id??null,
 });
 if(error || !Array.isArray(data))return null;
 const rows=(data as AssetEvent[]).slice(0,activityPageSize);
 const tail=rows.at(-1);
 return {rows,next:data.length>activityPageSize && tail?{id:tail.id,occurred_at:tail.occurred_at}:null};
}
