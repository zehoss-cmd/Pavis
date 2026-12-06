import {OrganizationQuality} from '../../../../../src/app/account/organizations/[id]/patents/quality/organization-quality';
import {QualityJurisdiction} from '../../../../../src/app/account/organizations/[id]/patents/quality/quality-jurisdiction';
import {qualityView} from '../../../../../src/domain/patents/quality';

export default async function Page({searchParams}:{searchParams:Promise<Record<string,string>>}){
 const raw=new URLSearchParams(await searchParams),view=qualityView(raw),country=view.get('country')??'';
 const org=raw.get('other')==='1'?'e1000000-0000-4000-8000-000000000002':'e1000000-0000-4000-8000-000000000001';
 return <main>
  <form key={'picker:'+country}><input name="scope" value="organization" type="hidden"/>
   <QualityJurisdiction country={country} org={org} account="fixture-account"/><button type="submit">관할 적용</button>
  </form>
  <OrganizationQuality key={'scan:'+country} base="/test-quality-phase-2" canWrite org={org} account="fixture-account"
   country={country} rule={Number(view.get('rule'))} page={Number(view.get('page')??1)}
   sort={view.get('sort')??''} priority={view.get('priority')??''} reviewAfter={view.get('review_after')??''} workStatus={view.get('work')??''}/>
 </main>;
}
