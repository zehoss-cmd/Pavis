import { csvHeaders } from '@/lib/patents/import-columns';
import { createPatentXlsx } from '@/lib/patents/xlsx-template';
import { patentAccess } from '@/lib/patents/access';
import { pageSize, parsePatentSearch, type SearchParams } from '@/lib/patents/search';
import { withPatentFilters, withPatentSort } from '@/lib/patents/search-query';
import { patentExportLimit } from '@/domain/patents/export-limit';
import { patentCsv } from '@/domain/patents/patent-csv';

const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}) {
 const {id}=await params;
 const {supabase}=await patentAccess(id);
 const url=new URL(request.url), raw:SearchParams={};
 for(const key of new Set(url.searchParams.keys())) {
  const values=url.searchParams.getAll(key);
  raw[key]=values.length===1?values[0]:values;
 }
 const search=parsePatentSearch(raw);
 const excel=url.searchParams.get('format')==='xlsx';
 const currentPage=excel && url.searchParams.get('scope')==='page';
 const offset=currentPage ? (search.page-1)*pageSize : 0;
 const limit=currentPage ? pageSize : patentExportLimit;
 const scoped=supabase.from('patent_assets').select('title,jurisdiction,application_number,publication_number,registration_number,rights_holder,inventors,priority_date,filing_date,legal_status,source,verified_date',{count:'exact'}).eq('organization_id',id);
 const query=withPatentSort(withPatentFilters(scoped,search),search.sort);
 const {data,error,count}=await query.range(offset,offset+limit-1);
 if(error||count===null||!data) return new Response('특허 목록을 불러오지 못했습니다.',{status:500,headers});
 if(!currentPage && count>patentExportLimit) return new Response('검색 조건을 좁혀 주세요.',{status:413,headers});
 if(data.length!==Math.min(limit,Math.max(0,count-offset))) return new Response('특허 목록이 완전하지 않습니다.',{status:500,headers});
 if(excel) {
  const workbook=createPatentXlsx(data.map(row=>csvHeaders.map(key=>row[key]??'')));
  return new Response(Buffer.from(workbook),{headers:{
   ...headers,
   'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
   'Content-Disposition':`attachment; filename="${currentPage ? `pavis-patents-page-${search.page}` : 'pavis-patents'}.xlsx"`,
  }});
 }
 return new Response(patentCsv(data),{headers:{...headers,'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="pavis-patents.csv"'}});
}
