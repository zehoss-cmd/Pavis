export function importIssueLocation(message:string):{index:number;source:string|null}|null {
 const match=message.match(/^데이터 ([1-9]\d*)번(?: \(([^)]*)\))?/);
 if(!match) return null;
 const index=Number(match[1])-1;
 return Number.isSafeInteger(index) ? {index,source:match[2] ?? null} : null;
}
export function importIssueRow(message:string):number|null {
 return importIssueLocation(message)?.index ?? null;
}

export function groupImportIssues(errors:readonly string[]) {
 const groups=new Map<number,string[]>();
 for(const error of errors) {
  const index=importIssueRow(error);
  if(index===null) continue;
  const messages=groups.get(index) ?? [];
  messages.push(error);
  groups.set(index,messages);
 }
 return groups;
}

export function categorizeImportIssues(errors:readonly string[]) {
 const all=errors.map((error,index)=>{
  const location=importIssueLocation(error);
  return {error,index,row:location?.index ?? null,source:location?.source ?? null};
 });
 return {all,rows:all.filter(item=>item.row!==null),file:all.filter(item=>item.row===null)};
}
