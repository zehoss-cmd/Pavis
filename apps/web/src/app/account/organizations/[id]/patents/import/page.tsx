import './import-workspace.css';
import {maxCsvRows,maxPatentImportKilobytes} from '@/lib/patents/import-file';
import {DownloadButton} from '@/components/download-button';
import {notFound} from 'next/navigation';
import {patentAccess} from '@/lib/patents/access';
import {ImportColumnGuide} from './import-column-guide';
import {ImportForm} from './import-form';
import {patentRegistrationContext,PatentRegistrationShell} from '../registration-methods';

export default async function ImportPage({params,searchParams}:{
 params:Promise<{id:string}>;searchParams:Promise<{return_list?:string|string[]}>
}) {
 const {id}=await params,{organization,canWrite}=await patentAccess(id);
 if(!canWrite)notFound();
 const {returnContext,listHref}=patentRegistrationContext(id,(await searchParams).return_list);
 const template=`/account/organizations/${id}/patents/import/template`;
 return <PatentRegistrationShell org={id} organization={organization.name} current="import" listHref={listHref} returnContext={returnContext}>
  <p>UTF-8 CSV 또는 XLSX · 최대 {maxCsvRows}건 / {maxPatentImportKilobytes}KB · 발명의 명칭, 국가 코드, 출원번호 필수</p>
  <details className="reg-disclosure"><summary>양식 다운로드 및 작성 방법</summary>
   <div className="reg-tools">
    <DownloadButton href={template+'/xlsx?blank=1'} filename="pavis-patent-blank.xlsx" format="xlsx">빈 Excel 양식 받기</DownloadButton>
    <DownloadButton href={template+'/xlsx'} filename="pavis-patent-template.xlsx" format="xlsx">XLSX 예시 파일 받기</DownloadButton>
    <DownloadButton href={template} filename="pavis-patent-template.csv" format="csv">CSV 예시 파일 받기</DownloadButton>
   </div>
   <p>예시 행은 등록 전 삭제하거나 수정하세요. Excel은 시트 1개, A~L 열만 지원하며 수식과 외부 연결은 사용할 수 없습니다. 번호는 텍스트 서식으로 입력하세요.</p>
   <p>날짜는 YYYY-MM-DD 또는 Excel 날짜 셀을 사용하세요. CSV에서 쉼표가 포함된 값은 큰따옴표로 묶습니다. 내보낸 Excel도 열 이름을 유지하면 검토할 수 있습니다.</p>
   <p>같은 조직의 동일 국가·출원번호는 중복 등록할 수 없습니다. 패밀리는 등록 후 특허 상세에서 연결하며 가져온 파일은 보관하지 않습니다.</p>
   <ImportColumnGuide/>
  </details>
  <ImportForm org={id} listHref={listHref}/>
 </PatentRegistrationShell>;
}
