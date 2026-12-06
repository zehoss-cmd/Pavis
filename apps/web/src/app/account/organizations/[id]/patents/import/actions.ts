'use server';
import { patentAccess } from '@/lib/patents/access';
import { importRowLabel, maxCsvBytes, normalizedNumber, parsePatentCsv, validateRows, type PatentCsvRow } from '@/lib/patents/csv-import';
import { patentImportFileError } from '@/lib/patents/import-file';
import { parsePatentXlsx } from '@/lib/patents/xlsx-import';
import type { ImportState } from './state';
const fail=(message:string):ImportState=>({stage:'error',rows:[],errors:[message]});
async function access(form:FormData) {
  const org=String(form.get('organization')||'');
  const value=await patentAccess(org);
  if(!value.canWrite) return null;
  return {org,supabase:value.supabase};
}
async function duplicateErrors(supabase:Awaited<ReturnType<typeof patentAccess>>['supabase'],org:string,rows:PatentCsvRow[],locations?:readonly string[]) {
  const groups=new Map<string,Set<string>>();
  for(const row of rows) {if(!groups.has(row.jurisdiction))groups.set(row.jurisdiction,new Set());groups.get(row.jurisdiction)!.add(normalizedNumber(row.application_number));}
  const existing=new Set<string>();
  const entries=Array.from(groups.entries());
  for(let i=0;i<entries.length;i+=5) {
    const batch=await Promise.all(entries.slice(i,i+5).map(async([country,numbers])=>{
      const {data,error}=await supabase.from('patent_assets').select('jurisdiction,application_number_normalized').eq('organization_id',org).eq('jurisdiction',country).in('application_number_normalized',Array.from(numbers));
      if(error) throw new Error('duplicate query failed');
      return data||[];
    }));
    for(const items of batch) for(const item of items) existing.add(`${item.jurisdiction}|${item.application_number_normalized}`);
  }
  return rows.flatMap((row,index)=>existing.has(`${row.jurisdiction}|${normalizedNumber(row.application_number)}`)?[`${importRowLabel(index,locations)}: 같은 국가의 출원번호가 이미 등록되어 있습니다.`]:[]);
}
export async function previewCsv(_state:ImportState,form:FormData):Promise<ImportState> {
  const context=await access(form);
  if(!context) return fail('특허를 등록할 권한이 없습니다.');
  const file=form.get('file');
  if(!(file instanceof File)) return fail('CSV 또는 XLSX 파일을 선택해 주세요.');
  const filename=file.name.toLowerCase();
  const fileError=patentImportFileError(file);
  if(fileError) return fail(fileError);
  let buffer:Buffer;
  try {buffer=Buffer.from(await file.arrayBuffer());} catch {return fail('파일을 읽지 못했습니다. 다시 선택해 주세요.');}
  let parsed;
  if(filename.endsWith('.xlsx')) parsed=await parsePatentXlsx(buffer);
  else {
    let text:string;
    try {text=new TextDecoder('utf-8',{fatal:true}).decode(buffer);} catch {return fail('UTF-8 형식으로 저장된 CSV 파일을 사용해 주세요.');}
    parsed=parsePatentCsv(text);
  }
  if(Buffer.byteLength(JSON.stringify(parsed.rows),'utf8')>maxCsvBytes*2) return fail('검토할 내용이 너무 큽니다. 파일을 나누어 가져와 주세요.');
  // A structural parser failure has no rows; keep only recovered records with ordinary row-level issues.
  if(parsed.errors.length)return {stage:'preview',rows:parsed.rows,locations:parsed.locations,errors:parsed.errors,count:parsed.rows.length};
  try {return {stage:'preview',rows:parsed.rows,locations:parsed.locations,errors:await duplicateErrors(context.supabase,context.org,parsed.rows,parsed.locations)};}
  catch {return fail('중복 여부를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.');}
}
function trustedLocations(state:ImportState,length:number) {
 return state?.stage==='preview' && Array.isArray(state.locations) && state.locations.length===length
  ? state.locations.map(location=>typeof location==='string' && /^(CSV 레코드 마지막 줄 [1-9]\d{0,5}|XLSX [1-9]\d{0,5}행)$/.test(location)?location:'')
  : undefined;
}
function decorateLocations(errors:string[],locations:readonly string[]|undefined) {
 return locations?errors.map(error=>error.replace(/데이터 (\d+)번/g,(_,index)=>importRowLabel(Number(index)-1,locations))):errors;
}
export async function reviewEditedRows(state:ImportState,form:FormData):Promise<ImportState> {
 const context=await access(form);
 if(!context)return fail('특허를 등록할 권한이 없습니다.');
 if(state?.stage!=='preview'||!Array.isArray(state.rows)||!state.rows.length)return fail('원본 파일을 먼저 검토해 주세요.');
 const payload=form.get('rows');
 const rejected=(message:string):ImportState=>({...state,errors:[message],editedReviewAccepted:false});
 if(typeof payload!=='string'||Buffer.byteLength(payload,'utf8')>maxCsvBytes*2)return rejected('수정한 데이터가 너무 큽니다. 수정 범위를 줄이거나 파일을 나누어 주세요.');
 let input:unknown;
 try{input=JSON.parse(payload);}catch{return rejected('수정한 데이터를 읽을 수 없습니다. 다시 검토해 주세요.');}
 if(!Array.isArray(input)||input.length!==state.rows.length)return rejected('데이터 행 수가 변경되었습니다. 원본 파일을 다시 검토해 주세요.');
 const parsed=validateRows(input);
 if(parsed.rows.length!==input.length)return rejected('일부 행의 형식이 변경되었습니다. 원본 파일을 다시 검토해 주세요.');
 const locations=trustedLocations(state,parsed.rows.length);
 const response={stage:'preview' as const,rows:parsed.rows,locations,count:parsed.rows.length,editedReviewAccepted:true};
 if(parsed.errors.length)return {...response,errors:decorateLocations(parsed.errors,locations)};
 try{return {...response,errors:await duplicateErrors(context.supabase,context.org,parsed.rows,locations)};}
 catch{return {...response,errors:['중복 여부를 확인하지 못했습니다. 잠시 후 다시 검토해 주세요.']};}
}
export async function commitCsv(state:ImportState,form:FormData):Promise<ImportState> {
  const context=await access(form);
  if(!context) return fail('특허를 등록할 권한이 없습니다.');
  const payload=form.get('rows');
  if(typeof payload!=='string' || Buffer.byteLength(payload,'utf8')>maxCsvBytes*2) return fail('가져올 데이터가 올바르지 않습니다. 다시 미리보기해 주세요.');
  let input:unknown;try {input=JSON.parse(payload);}catch{return fail('가져올 데이터가 올바르지 않습니다. 다시 미리보기해 주세요.');}
  const parsed=validateRows(input);
  if(parsed.errors.length) return {stage:'error',rows:[],errors:parsed.errors};
  // Preview metadata is client-carried and used only for error labels.
  const locations=state?.stage==='preview' && JSON.stringify(state.rows)===payload?trustedLocations(state,parsed.rows.length):undefined;
  const findDuplicates=()=>duplicateErrors(context.supabase,context.org,parsed.rows,locations);
  try {
    const duplicates=await findDuplicates();
    if(duplicates.length) return {stage:'error',rows:[],errors:duplicates};
  } catch {return fail('중복 여부를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.');}
  const records=parsed.rows.map(row=>({organization_id:context.org,title:row.title,jurisdiction:row.jurisdiction,application_number:row.application_number,publication_number:row.publication_number||null,registration_number:row.registration_number||null,rights_holder:row.rights_holder||null,inventors:row.inventors||null,priority_date:row.priority_date||null,filing_date:row.filing_date||null,legal_status:row.legal_status,source:row.source||null,verified_date:row.verified_date||null}));
  const {error}=await context.supabase.from('patent_assets').insert(records);
  if(error?.code==='23505') {
    const duplicates=await findDuplicates().catch(()=>[]);
    if(duplicates.length) return {stage:'error',rows:[],errors:duplicates};
    return fail('등록 중 중복이 발생했습니다. 파일을 다시 검토해 주세요.');
  }
  if(error) return fail('가져오지 못했습니다. 입력 내용과 권한을 확인해 주세요.');
  return {stage:'success',rows:[],errors:[],count:records.length};
}
export async function handleCsv(state:ImportState,form:FormData):Promise<ImportState> {
  const operation=form.get('operation');
  if(operation==='commit')return commitCsv(state,form);
  if(operation==='review_rows')return reviewEditedRows(state,form);
  return previewCsv(state,form);
}
