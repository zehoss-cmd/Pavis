import {CommunityBoard} from '../../../../../src/app/account/community/board';
import type {CommunityAction,CommunityPost} from '../../../../../src/app/account/community/model';
const organizations=[{id:'viewer-org',name:'가상 참여 조직 A'},{id:'viewer-org-2',name:'가상 참여 조직 B'}];
const post:CommunityPost={id:'public-post-id',title:'특허 검토 요청을 어떻게 정리하시나요?',body:'검토 단계마다 질문이 늘어나서, 누구나 확인할 수 있는 요청 양식을 고민하고 있습니다.',created_at:'2026-12-07T01:00:00Z',company_name:null,can_remove:false,comment_count:1};
const second:CommunityPost={...post,id:'public-post-id-2',title:'연구원 발명 상담의 첫 질문',company_name:'가상 공개 조직',body:'제품이 해결하려는 기술 문제부터 물어보고 있습니다.'};
async function reject(_state:CommunityAction,form:FormData):Promise<CommunityAction>{
 'use server';
 return {error:form.get('showCompany')==='yes'?'현재 조직에서는 회사명을 표시할 수 없습니다.':'테스트 입력은 저장하지 않았습니다.'};
}
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}) {
 const search=await searchParams;
 const organization=organizations[search.scope==='2'?1:0];
 return <><p style={{textAlign:'center'}}>가상 테스트 데이터 · 공용 게시판 시연</p>
  <CommunityBoard organizations={organizations} organization={organization} page={1} content={search.view==='thread'
  ?{mode:'thread',post,comments:[{id:'public-comment-id',body:'한 줄로 상황을 먼저 적어두니 도움이 됐습니다.',created_at:'2026-12-07T02:00:00Z',can_remove:false}],next:false,commentAction:reject,removeComments:{},back:2}
  :{mode:'feed',items:[post,second],next:true,postAction:reject,canShowCompany:search.scope==='2'}}/></>;
}
