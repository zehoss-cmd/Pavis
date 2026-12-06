import Link from '@/components/navigation-link';
import { assetListResultsAnchor } from '@/components/asset-list-results';
import { patentListReturnQuery } from '@/lib/patents/search';

const methods = [
 {id:'manual',path:'register',label:'직접 입력'},
 {id:'external',path:'external',label:'외부 특허 조회'},
 {id:'import',path:'import',label:'CSV·Excel 일괄 등록'},
] as const;
type Method=(typeof methods)[number]['id'];
const info = {
 manual:{title:'특허 직접 등록',description:'발명의 명칭과 관할 국가 코드만으로 먼저 등록할 수 있습니다. 출원번호와 추가 정보는 아는 범위에서 입력하세요.'},
 external:{title:'외부 특허 조회',description:'한국 출원번호 또는 해외 공개번호로 조회한 뒤, 가져온 정보를 검토하고 등록합니다.'},
 import:{title:'특허 파일 일괄 등록',description:'파일 선택 → 검토 → 등록 확정 순서로 진행합니다.'},
};
export function patentRegistrationContext(org:string, value:string|string[]|undefined) {
 const query=patentListReturnQuery(value);
 const returnContext=query ? new URLSearchParams({return_list:query}).toString() : '';
 const listHref=`/account/organizations/${org}/patents${query ? `?${query}` : ''}${assetListResultsAnchor}`;
 return {returnContext,listHref};
}
export function PatentRegistrationShell({org,organization,current,returnContext,listHref,children}:{
 org:string;organization:string;current:Method;returnContext:string;listHref:string;children:React.ReactNode
}) {
 return <main className="auth-page patent-registration"><div className="auth-card patent-card">
   <Link className="reg-back" href={listHref} prefetch={false}>특허 목록으로</Link>
   <header className="reg-heading"><p>{organization} / 특허 자산</p><h1>특허 등록</h1></header>
   <p className="reg-privacy-note"><strong>등록 대상: {organization}</strong><br/>특허를 등록해도 IP 거래 목록에 공개되지 않습니다. 거래에 올리려면 등록 후 별도로 게시 승인을 받아야 합니다.</p>
   <nav className="reg-nav" aria-label="특허 등록 방법">
   {methods.map(method=><Link key={method.id} aria-current={current===method.id?'page':undefined}
    href={`/account/organizations/${org}/patents/${method.path}${returnContext?`?${returnContext}`:''}`} prefetch={false}>{method.label}</Link>)}
   </nav>
   <section className="reg-content" aria-labelledby="registration-title">
    <h2 id="registration-title">{info[current].title}</h2><p>{info[current].description}</p>{children}
   </section>
 </div></main>;
}
