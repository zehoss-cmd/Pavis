import { patentAccess } from '@/lib/patents/access';
import { createPatentXlsxTemplate } from '@/lib/patents/xlsx-template';
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}) {
 const {id}=await params;const {canWrite}=await patentAccess(id);
 if(!canWrite) return new Response(null,{status:404});
 const blank=new URL(request.url).searchParams.get('blank')==='1';
 const filename=blank ? 'pavis-patent-blank.xlsx' : 'pavis-patent-template.xlsx';
 return new Response(Buffer.from(createPatentXlsxTemplate(blank)),{headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':`attachment; filename="${filename}"`,'Cache-Control':'private, no-store'}});
}
