import type { PatentCsvRow } from '@/lib/patents/csv-import';

export const initialPreviewFilters={query:'',country:'',status:'',onlyErrors:false};

const normalize=(value:string)=>value.normalize('NFKC').trim().toLowerCase();
const identifier=(value:string)=>normalize(value).replace(/[\s-]/g,'');
const searchIdentifiers=['application_number','publication_number','registration_number'] as const;

export const previewSortLabels={original:'원본 순서',title:'발명의 명칭순',country:'국가순',errors:'오류 행 우선'};
export type PreviewSort=keyof typeof previewSortLabels;

export function filterImportPreview(rows:PatentCsvRow[],issues:ReadonlyMap<number,string[]>,filters:typeof initialPreviewFilters,sort:PreviewSort='original') {
 const keyword=normalize(filters.query);
 const compact=identifier(keyword);
 return rows.map((row,index)=>({row,index})).filter(({row,index})=>
  (!filters.onlyErrors || issues.has(index)) &&
  (!filters.country || row.jurisdiction===filters.country) &&
  (!filters.status || row.legal_status===filters.status) &&
  (!keyword || normalize(row.title).includes(keyword) || normalize(row.rights_holder).includes(keyword) ||
   (compact.length>0 && searchIdentifiers.some(field=>identifier(row[field]).includes(compact))))).sort((a,b)=>{
  const compare=sort==='title' ? a.row.title.localeCompare(b.row.title,'ko')
   : sort==='country' ? a.row.jurisdiction.localeCompare(b.row.jurisdiction)
   : sort==='errors' ? Number(issues.has(b.index))-Number(issues.has(a.index)) : 0;
  return compare || a.index-b.index;
 });
}
