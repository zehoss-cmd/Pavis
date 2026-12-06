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
 const rows=all.filter(item=>item.row!==null);
 const file=all.filter(item=>item.row===null);
 const kind=(error:string)=>{
  if(/국가·출원번호가 중복|출원번호가 이미 등록/.test(error))return 'duplicate';
  if(/YYYY-MM-DD 날짜|legal_status 값/.test(error))return 'dated';
  if(/발명의 명칭은 1~300자|국가는 KR, US처럼|출원번호를 입력해 주세요/.test(error))return 'required';
  return 'other';
 };
 return {all,rows,file,required:rows.filter(item=>kind(item.error)==='required'),dated:rows.filter(item=>kind(item.error)==='dated'),
  duplicate:rows.filter(item=>kind(item.error)==='duplicate'),other:rows.filter(item=>kind(item.error)==='other')};
}
