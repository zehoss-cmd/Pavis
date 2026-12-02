export function importIssueRow(message:string):number|null {
 const match=message.match(/^데이터 ([1-9]\d*)번/);
 return match ? Number(match[1])-1 : null;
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
 const all=errors.map((error,index)=>({error,index,row:importIssueRow(error)}));
 return {all,rows:all.filter(item=>item.row!==null),file:all.filter(item=>item.row===null)};
}
