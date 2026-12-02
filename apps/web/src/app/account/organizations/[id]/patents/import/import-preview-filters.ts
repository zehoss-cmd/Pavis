import type { PatentCsvRow } from '@/lib/patents/csv-import';

export const initialPreviewFilters={query:'',country:'',status:'',onlyErrors:false};

export function filterImportPreview(rows:PatentCsvRow[],issues:ReadonlyMap<number,string[]>,filters:typeof initialPreviewFilters) {
 const keyword=filters.query.trim().toLowerCase();
 const compact=keyword.replace(/[\s-]/g,'');
 return rows.map((row,index)=>({row,index})).filter(({row,index})=>
  (!filters.onlyErrors || issues.has(index)) &&
  (!filters.country || row.jurisdiction===filters.country) &&
  (!filters.status || row.legal_status===filters.status) &&
  (!keyword || row.title.toLowerCase().includes(keyword) ||
   (compact.length>0 && row.application_number.toLowerCase().replace(/[\s-]/g,'').includes(compact))));
}
