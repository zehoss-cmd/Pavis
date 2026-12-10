'use server';

import {createClient} from '@/lib/supabase/server';
import {redirect} from 'next/navigation';
import {communityHref,readPlainText,uuidParam,type CommunityAction} from './model';

const unavailable='현재 조직에서 이 작업을 할 수 없습니다. 조직을 다시 선택하거나 관리자에게 확인해 주세요.';
const failed='작업을 완료하지 못했습니다. 잠시 후 다시 시도해 주세요.';
function safeError(code?:string) {
 if(code==='42501')return unavailable;
 if(code==='22023')return '입력값이 게시 조건에 맞지 않습니다. 본문과 회사명 표시 설정을 확인해 주세요.';
 return failed;
}
async function authenticatedClient() {
 const supabase=await createClient();
 const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)redirect('/login');
 return supabase;
}

export async function createPost(org:string,_previous:CommunityAction,form:FormData):Promise<CommunityAction> {
 const title=readPlainText(form,'title',120),body=readPlainText(form,'body',5000);
 if(!uuidParam(org))return {error:unavailable};
 if(!title||!body)return {error:'제목(최대 120자)과 내용(최대 5,000자)을 입력해 주세요.'};
 if(form.get('understood')!=='yes')return {error:'다른 조직의 회원도 볼 수 있다는 점을 확인해 주세요.'};
 const supabase=await authenticatedClient();
 const {data,error}=await supabase.rpc('community_create_post',{p_organization_id:org,p_title:title,p_body:body,p_show_company:form.get('showCompany')==='yes'});
 if(error)return {error:safeError(error.code)};
 const post=uuidParam(data);
 if(!post)return {error:failed};
 redirect(communityHref(org,{post,notice:'posted'}));
}

export async function createComment(org:string,post:string,back:number,_previous:CommunityAction,form:FormData):Promise<CommunityAction> {
 const body=readPlainText(form,'body',2000);
 if(!uuidParam(org)||!uuidParam(post))return {error:unavailable};
 if(!body)return {error:'댓글 내용을 2,000자 이내로 입력해 주세요.'};
 const supabase=await authenticatedClient();
 const {data,error}=await supabase.rpc('community_create_comment',{p_organization_id:org,p_post_id:post,p_body:body});
 if(error)return {error:safeError(error.code)};
 if(!uuidParam(data))return {error:failed};
 redirect(communityHref(org,{post,back,notice:'commented'}));
}

export async function removeEntry(org:string,post:string,kind:'post'|'comment',entry:string,back:number,_previous:CommunityAction,form:FormData):Promise<CommunityAction> {
 if(!uuidParam(org)||!uuidParam(post)||!uuidParam(entry)||form.get('confirm')!=='yes')return {error:'삭제 여부를 확인해 주세요.'};
 const supabase=await authenticatedClient();
 const {data,error}=kind==='post'
  ? await supabase.rpc('community_remove_post',{p_organization_id:org,p_post_id:entry})
  : await supabase.rpc('community_remove_comment',{p_organization_id:org,p_comment_id:entry});
 if(error)return {error:safeError(error.code)};
 if(data!==true)return {error:'이미 삭제되었거나 이 항목을 삭제할 권한이 없습니다.'};
 redirect(communityHref(org,kind==='post'?{page:back,notice:'removed'}:{post,back,notice:'removed'}));
}
