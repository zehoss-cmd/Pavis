import '../../../../../src/app/workspace-lightning.css';
import { AssetFormClient } from '../../../../../src/app/account/organizations/[id]/patents/form-client';
import { ImportFormView } from '../../../../../src/app/account/organizations/[id]/patents/import/import-form';
import { PatentRegistrationShell } from '../../../../../src/app/account/organizations/[id]/patents/registration-methods';
import { mockImport, mockPatentSave } from '../actions';

const families=[
 {id:'heat',name:'열처리 기술'},
 {id:'package',name:'친환경 포장 기술'},
 {id:'sensor',name:'정밀 온도 센서'},
];

export default async function Page({searchParams}:{searchParams:Promise<{mode?:string}>}) {
 const isImport=(await searchParams).mode==='import';
 return <div className="workspace"><div className="workspace-content">
  <PatentRegistrationShell org="example" organization="예시 조직" current={isImport?'import':'manual'} listHref="/" returnContext="">
   {isImport ? <ImportFormView org="example" handleAction={mockImport}/> :
    <AssetFormClient org="example" families={families} compactRegistration cancelHref="/" action={mockPatentSave}/>}
  </PatentRegistrationShell>
 </div></div>;
}
