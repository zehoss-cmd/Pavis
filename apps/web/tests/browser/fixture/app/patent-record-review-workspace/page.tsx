import '../../../../../src/app/workspace-lightning.css';
import {PatentAssetSummary} from '../../../../../src/app/account/organizations/[id]/patents/[assetId]/asset-summary';
import {PatentRecordTabs} from '../../../../../src/app/account/organizations/[id]/patents/[assetId]/record-tabs';
import {LinkedPortfolios} from '../../../../../src/app/account/organizations/[id]/patents/[assetId]/linked-portfolios';
import type {Asset} from '../../../../../src/app/account/organizations/[id]/patents/form-data';
import type {ComponentProps} from 'react';

const org='b8200000-0000-4000-8000-000000000001',id='b8200000-0000-4000-8000-000000000002',portfolio='b8200000-0000-4000-8000-000000000003';
const item:Asset={id,family_id:null,title:'가상 시험용 공정 특허',jurisdiction:'KR',application_number:'QA_194',publication_number:'QA_195',
 registration_number:null,rights_holder:'가상 주식회사',inventors:'가상 발명자',priority_date:null,filing_date:'2026-01-05',
 legal_status:'pending',source:'가상 특허 공보',verified_date:'2026-12-03'};
export default function Page(){
 const required=new Map<string,string>();
 const chain={
  select:()=>chain,eq:(key:string,value:string)=>{required.set(key,value);return chain;},order:()=>chain,
  range:async()=>{
   if(required.get('organization_id')!==org||required.get('asset_id')!==id)throw new Error('Synthetic fixture requires both scope checks');
   return {count:1,data:[{portfolio_id:portfolio,patent_portfolios:{id:portfolio,name:'가상 품질 공정 포트폴리오'}}],status:200,error:null};
  },
 };
 const mockClient={from:()=>chain} as unknown as ComponentProps<typeof LinkedPortfolios>['supabase'];
 return <main className="workspace"><div className="workspace-content">
  <div className="ipf-record">
   <p>가상 테스트 데이터 / 특허 상세 검토</p>
   <PatentRecordTabs recordHref={`/account/organizations/${org}/patents/${id}`} tabs={[
    {id:'patent-details',label:'상세',content:<PatentAssetSummary item={item} eventsHref="/pilot-events" asOf={Date.parse('2026-12-06T15:00:00Z')}/>},
    {id:'patent-relations',label:'관계',content:<LinkedPortfolios organization={org} asset={id} supabase={mockClient} requested={null} productPage={null} context=""/>},
    {id:'edit-patent',label:'편집',content:<p>편집 예시</p>},
   ]}/>
  </div>
 </div></main>;
}
