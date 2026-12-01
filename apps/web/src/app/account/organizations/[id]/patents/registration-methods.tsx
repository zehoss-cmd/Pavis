import Link from '@/components/navigation-link';

const methods = [
 {path:'patents/external',title:'외부 특허 조회',description:'출원번호로 정보 가져오기'},
 {path:'patents/import',title:'CSV·XLSX 일괄 가져오기',description:'파일로 특허 등록'},
];

export function PatentRegistrationMethods({org,canRegister,returnContext}:{org:string;canRegister:boolean;returnContext:string}) {
 return <section aria-labelledby="registration-methods">
  <h2 id="registration-methods" className="asset-list-results" tabIndex={-1}>특허 등록 방법</h2>
  <div className="patent-actions">
   {canRegister && <a className="patent-action" href="#register-patent">
    <span className="patent-action-copy"><strong>직접 입력</strong><small>특허 정보를 직접 작성</small></span>
   </a>}
   {methods.map(({path,title,description})=><Link key={path} className="patent-action" prefetch={false}
    href={`/account/organizations/${org}/${path}${returnContext ? `?${returnContext}` : ''}`}>
    <span className="patent-action-copy"><strong>{title}</strong><small>{description}</small></span>
   </Link>)}
  </div>
 </section>;
}
