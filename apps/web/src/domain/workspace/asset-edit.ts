export type EditValues=Record<string,string>;
export type EditVersion={version:string;values:EditValues};
export type EditGroup={id:string;fields:readonly string[]};
export type EditChoice='latest'|'mine';

export function readAssetEditVersion(value:unknown){
 return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(value)&&Number.isFinite(Date.parse(value))?value:null;
}

export function reviewAssetEdit(groups:readonly EditGroup[],base:EditValues,mine:EditValues,latest:EditValues){
 return groups.flatMap(group=>{
  const changed=(left:EditValues,right:EditValues)=>group.fields.some(key=>(left[key]??'')!==(right[key]??''));
  const local=changed(base,mine),remote=changed(base,latest);
  if(!remote)return [];
  const overlap=local&&changed(mine,latest);
  return [{...group,overlap}];
 });
}
export function mergeAssetEdit(groups:readonly EditGroup[],base:EditValues,mine:EditValues,latest:EditValues,choices:Record<string,EditChoice|undefined>){
 const merged={...mine};
 for(const group of reviewAssetEdit(groups,base,mine,latest)){
  if(group.overlap&&!choices[group.id])return null;
  if(!group.overlap||choices[group.id]==='latest')for(const key of group.fields)merged[key]=latest[key]??'';
 }
 return merged;
}
