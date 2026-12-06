import { OrganizationQuality } from '../../../../../src/app/account/organizations/[id]/patents/quality/organization-quality';
import { QualityJurisdiction } from '../../../../../src/app/account/organizations/[id]/patents/quality/quality-jurisdiction';
import { qualityView } from '../../../../../src/domain/patents/quality';

export default async function Page({searchParams}:{searchParams:Promise<Record<string,string>>}) {
 const view=qualityView(new URLSearchParams(await searchParams)),country=view.get('country')??'';
 return <main><form key={country}><input name="scope" type="hidden" value="organization"/>
  <QualityJurisdiction country={country}/><button type="submit">관할 적용</button></form>
  <OrganizationQuality key={'scan:'+country} base="/test-quality-patents" canWrite={false}
   country={country} sort={view.get('sort')??''} rule={Number(view.get('rule'))} page={Number(view.get('page')??1)}/></main>;
}
