import type {patentAccess} from '@/lib/patents/access';

export async function loadFamilyChoices(supabase:Awaited<ReturnType<typeof patentAccess>>['supabase'],org:string,id?:string|null){
 const [result,selected]=await Promise.all([
  supabase.from('trademark_families').select('id,name').eq('organization_id',org).order('name').order('id').limit(50),
  id?supabase.from('trademark_families').select('id,name').eq('organization_id',org).eq('id',id).maybeSingle():null,
 ]);
 const items=(result.data??[]) as {id:string;name:string}[];
 if(selected?.data&&!items.some(item=>item.id===id)) items.unshift(selected.data);
 return {items,selected:selected?.data??null,error:!!result.error||!!selected?.error};
}
