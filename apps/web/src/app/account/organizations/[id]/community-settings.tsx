'use client';

import {useSyncExternalStore} from 'react';
import {ConfirmSubmit} from '@/components/confirm-submit';

const subscribe=()=>()=>{};
const serverSnapshot=()=>false;
const clientSnapshot=()=>true;

export function CommunityCompanySettings({organization,allowed,failed=false,saved=false,saveFailed=false,action}:{
 organization:string;allowed:boolean;failed?:boolean;saved?:boolean;saveFailed?:boolean;action:(form:FormData)=>Promise<void>;
}) {
 const hydrated=useSyncExternalStore(subscribe,clientSnapshot,serverSnapshot);
 return <section aria-labelledby="community-organization-settings">
  <h2 id="community-organization-settings" tabIndex={-1}>커뮤니티 회사명 공개</h2>
  <p>게시글과 댓글은 기본적으로 익명입니다. 회사명 공개를 허용해도 새 게시글에서 작성자가 별도로 선택한 경우에만 회사명이 표시됩니다. 댓글은 항상 익명입니다.</p>
  <p>허용을 끄면 기존 게시글의 회사명도 숨겨집니다. 다시 켜도 이전 표시가 자동으로 복원되지는 않으며, 게시 내용은 삭제되지 않습니다.</p>
  {failed?<p className="form-message" role="alert">공개 설정을 확인하지 못했습니다. 새로고침해 다시 확인해 주세요.</p>:<>
   <p>현재 설정: <strong>{allowed?'회사명 공개 선택 허용':'회사명 공개 선택 허용 안 함'}</strong></p>
   {saved&&<p className="form-message" role="status">커뮤니티 공개 설정을 저장했습니다.</p>}
   {saveFailed&&<p className="form-message" role="alert">공개 설정을 저장하지 못했습니다. 권한과 연결 상태를 확인해 주세요.</p>}
   <form action={action}>
    <input type="hidden" name="organization" value={organization}/>
    <input type="hidden" name="company_name" value={allowed?'disallow':'allow'}/>
    <fieldset disabled={!hydrated} style={{border:0,padding:0,margin:0}}>
     {allowed?<ConfirmSubmit message="회사명 공개 선택을 끌까요? 이미 회사명이 표시된 게시글에서도 회사명이 숨겨집니다. 게시 내용은 유지됩니다.">회사명 공개 끄기</ConfirmSubmit>:
      <ConfirmSubmit variant="primary" message="이 조직의 작성자가 앞으로 새 게시글에 회사명을 표시하도록 선택할 수 있게 할까요? 모든 게시글과 댓글의 기본은 익명이며, 이전 회사명 표시는 복원하지 않습니다.">회사명 공개 선택 허용하기</ConfirmSubmit>}
    </fieldset>
   </form>
  </>}
 </section>;
}
