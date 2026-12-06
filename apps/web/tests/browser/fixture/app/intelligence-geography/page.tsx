import '../../../../../src/app/workspace-lightning.css';
import {PatentMap,type GeographyRow} from '../../../../../src/app/account/organizations/[id]/intelligence/patent-map';

const row=(jurisdiction:string,total:number,applications:number,registrations:number):GeographyRow=>({
 jurisdiction,total,applications,registrations,unknown_count:0,pending_count:total-registrations,granted_count:registrations,
 rejected_count:0,withdrawn_count:0,expired_count:0,lapsed_count:0,revoked_count:0,
});
const rows=[row('JP',8,7,2),row('WO',3,3,0),row('KR',12,9,6),row('US',10,10,3)];
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string>>}){
 const {country='',family=''}=await searchParams;
 return <div className="workspace"><div className="workspace-content"><main className="dashboard">
  <p>가상 테스트 데이터</p><h1>국가별 특허 포트폴리오 지도</h1>
  <PatentMap organizationId="bb000000-0000-4000-8000-000000000001" familyId={family} countries={rows}
   initialCountry={country} enableMap={false}/>
 </main></div></div>;
}
