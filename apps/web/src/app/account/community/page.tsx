import {createClient} from '@/lib/supabase/server';
import {redirect} from 'next/navigation';
import {CommunityBoard} from './board';
import {createComment,createPost,removeEntry} from './actions';
import {pageParam,pageSize,maxPage,uuidParam,type CommunityPost,type CommunityComment} from './model';

export default async function CommunityPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
 const supabase=await createClient();
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)redirect('/login');
 const [params,orgResult]=await Promise.all([
  searchParams,supabase.from('organizations').select('id,name').order('name').order('id'),
 ]);
 const organizations=orgResult.data??[];
 const requestedOrg=uuidParam(params.org);
 const organization=requestedOrg?organizations.find(item=>item.id===requestedOrg):organizations[0];
 const page=pageParam(params.page),back=pageParam(params.back);
 const notice=typeof params.notice==='string'?params.notice:undefined;
 const props={organizations,organization,page,notice};
 if(orgResult.error||!organization)return <CommunityBoard {...props} content={{mode:'unavailable',
  message:orgResult.error?'참여 조직을 불러오지 못했습니다.':requestedOrg?'선택한 조직으로 참여할 수 없습니다. 내 업무 공간에서 다른 조직을 선택해 주세요.':'활성 조직에 소속된 회원만 게시판을 볼 수 있습니다.'}}/>;
 const org=organization.id;
 const postId=uuidParam(params.post);
 if(params.post!==undefined&&!postId)return <CommunityBoard {...props} content={{mode:'unavailable',message:'게시글 주소가 올바르지 않습니다.'}}/>;
 if(postId){
  const [postResult,commentResult]=await Promise.all([
   supabase.rpc('community_post',{p_organization_id:org,p_post_id:postId}).maybeSingle(),
   supabase.rpc('community_comments',{p_organization_id:org,p_post_id:postId,p_limit:pageSize+1,p_offset:(page-1)*pageSize}),
  ]);
  const post=postResult.data as CommunityPost|null;
  if(postResult.error||!post)return <CommunityBoard {...props} content={{mode:'unavailable',
   message:postResult.error&&postResult.error.code!=='42501'?'게시글을 불러오지 못했습니다.':'게시글이 삭제되었거나 볼 수 없습니다.'}}/>;
  const comments=(commentResult.data??[]) as CommunityComment[];
  const removable=Object.fromEntries(comments.slice(0,pageSize).filter(item=>item.can_remove).map(item=>[
   item.id,removeEntry.bind(null,org,postId,'comment',item.id,back),
  ]));
  return <CommunityBoard {...props} content={{mode:'thread',post,comments:comments.slice(0,pageSize),back,
   commentsFailed:!!commentResult.error,next:page<maxPage&&comments.length>pageSize,commentAction:createComment.bind(null,org,postId,back),
   removePost:post.can_remove?removeEntry.bind(null,org,postId,'post',postId,back):undefined,removeComments:removable}}/>;
 }
 const [feed,settings]=await Promise.all([
  supabase.rpc('community_feed',{p_organization_id:org,p_limit:pageSize+1,p_offset:(page-1)*pageSize}),
  supabase.rpc('community_settings',{p_organization_id:org}).maybeSingle(),
 ]);
 if(feed.error)return <CommunityBoard {...props} content={{mode:'unavailable',message:feed.error.code==='42501'?'현재 조직에서 게시판을 볼 수 없습니다.':'게시판을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'}}/>;
 const rows=(feed.data??[]) as CommunityPost[];
 const setting=settings.data as {allow_company_name?:boolean}|null;
 return <CommunityBoard {...props} content={{mode:'feed',items:rows.slice(0,pageSize),next:page<maxPage&&rows.length>pageSize,
  postAction:createPost.bind(null,org),canShowCompany:!settings.error&&setting?.allow_company_name===true}}/>;
}
