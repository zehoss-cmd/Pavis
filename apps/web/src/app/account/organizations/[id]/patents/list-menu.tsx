import Link from '@/components/navigation-link';
import { assetListResultsAnchor } from '@/components/asset-list-results';

const tools = [
 {path:'patents/quality',title:'데이터 품질 점검',description:'보완할 특허 정보 확인'},
 {path:'intelligence',title:'국가별 특허 지도',description:'관할별 자산과 상태 확인'},
 {path:'portfolios',title:'포트폴리오 보기',description:'특허를 모아 관리'},
 {path:'patents/families',title:'패밀리 관리',description:'관련 특허 묶음 관리'},
 {path:'recycle-bin',title:'휴지통',description:'삭제한 항목 복구',requiresWrite:true},
];

export function PatentListMenu({org,canWrite}:{
 org:string; canWrite:boolean;
}) {
 return <nav aria-label="특허 자산 빠른 메뉴">
  <div className="patent-actions">
   <a className="patent-action" href="#patent-search">특허 검색</a>
   <a className="patent-action" href={assetListResultsAnchor}>목록 결과 보기</a>
   {canWrite && <a className="patent-action" href="#registration-methods">특허 등록</a>}
  </div>
  <details>
   <summary>특허 도구 더 보기</summary>
   <div className="patent-actions">
    {tools.filter(tool=>!tool.requiresWrite || canWrite).map(tool=>
     <Link key={tool.path} className="patent-action" prefetch={false}
      href={`/account/organizations/${org}/${tool.path}`}>
      <span className="patent-action-copy"><strong>{tool.title}</strong><small>{tool.description}</small></span>
     </Link>)}
   </div>
  </details>
 </nav>;
}
