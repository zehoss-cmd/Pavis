export type SavedSearch = {query:string; name:string; pinned:boolean};
export const savedSearchLimit = 10;
export const savedSearchNameLimit = 60;

export function readSavedSearches(raw:string):SavedSearch[] {
 try {
  const data:unknown=JSON.parse(raw);
  if (!Array.isArray(data)) return [];
  const entries=new Map<string,SavedSearch>();
  for (const item of data) {
   const query=typeof item==='string' ? item : item?.query;
   if (typeof query!=='string' || !query.startsWith('?') || query.length>4096 || entries.has(query)) continue;
   const name=typeof item?.name==='string' ? item.name.trim().slice(0,savedSearchNameLimit) : '';
   entries.set(query,{query,name,pinned:item?.pinned===true});
   if (entries.size===savedSearchLimit) break;
  }
  return [...entries.values()];
 } catch {
  return [];
 }
}
