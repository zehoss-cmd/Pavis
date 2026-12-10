import './community.css';
import Link from '@/components/navigation-link';
import {CommentForm,PostForm,RemoveForm} from './forms';
import {communityHref,communityPath,displayDate,type BoardAction,type CommunityComment,type CommunityOrganization,type CommunityPost} from './model';

type Feed = {mode:'feed';items:CommunityPost[];next:boolean;postAction:BoardAction;canShowCompany:boolean};
type Thread = {mode:'thread';post:CommunityPost;comments:CommunityComment[];next:boolean;commentAction:BoardAction;
 removePost?:BoardAction;removeComments:Record<string,BoardAction>;back:number;commentsFailed?:boolean};
type Unavailable = {mode:'unavailable';message:string};
type BoardProps = {
 organizations:CommunityOrganization[];organization?:CommunityOrganization;page:number;
 content:Feed|Thread|Unavailable;notice?:string;
};

function PostText({post,truncate=false}:{post:CommunityPost;truncate?:boolean}) {
 return <>
  <p className="community-author"><span>{post.company_name??'회사명 비공개'}</span><span aria-hidden="true">·</span><time dateTime={post.created_at}>{displayDate(post.created_at)}</time></p>
  <p className={'community-body'+(truncate?' community-excerpt':'')}>{post.body}</p>
 </>;
}
function Pagination({org,page,next,post,back}:{org:string;page:number;next:boolean;post?:string;back?:number}) {
 if(page===1&&!next)return null;
 return <nav className="community-pages" aria-label={post?'댓글 페이지':'게시글 페이지'}>
  {page>1&&<Link href={communityHref(org,{post,page:page-1,back})}>이전</Link>}
  <span aria-current="page">{page}페이지</span>
  {next&&<Link href={communityHref(org,{post,page:page+1,back})}>다음</Link>}
 </nav>;
}
const notices:Record<string,string>={posted:'공용 게시판에 글을 올렸습니다.',commented:'댓글을 등록했습니다.',removed:'게시판에서 삭제했습니다.'};
export function CommunityBoard({organizations,organization,page,content,notice}:BoardProps) {
 const org=organization?.id;
 return <main className="community-page">
  <header className="community-header">
   <nav aria-label="상위 메뉴"><Link href="/account">내 업무 공간</Link></nav>
   <p className="community-kicker">PAVIS COMMUNITY</p>
   <h1>IP 커뮤니티</h1>
   <p>다른 회사의 PAVIS 회원과 IP 실무를 나누는 공용 게시판입니다. 내부 자산이나 거래 목록은 연결되지 않습니다.</p>
  </header>
  {org&&organizations.length>1&&<form action={communityPath} className="community-org">
   <label>참여 조직<select name="org" defaultValue={org}>{organizations.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
   <button type="submit">조직 전환</button>
   <p>조직을 바꿔도 같은 공용 게시판을 봅니다. 글이나 댓글을 작성할 때 선택한 조직으로 참여합니다.</p>
  </form>}
  {notice&&Object.hasOwn(notices,notice)&&<p role="status" className="community-notice">{notices[notice]}</p>}
  {content.mode==='unavailable'&&<section className="community-card"><p role="alert">{content.message}</p><Link href={org?communityHref(org):'/account'}>{org?'게시판으로 돌아가기':'내 조직 확인'}</Link></section>}
  {org&&content.mode==='feed'&&<>
   <PostForm key={org} action={content.postAction} canShowCompany={content.canShowCompany}/>
   <section aria-labelledby="community-recent" className="community-list">
    <h2 id="community-recent">최근 게시글</h2>
    {content.items.length===0&&<div className="community-card">
     <p>{page>1?'이 페이지에 게시글이 없습니다.':'아직 게시글이 없습니다.'}</p>
     {page>1?<Link href={communityHref(org)}>첫 페이지로</Link>:<p>공유할 수 있는 IP 실무 이야기로 첫 글을 시작하세요.</p>}
    </div>}
    {content.items.map(post=><article className="community-card" key={post.id}>
     <h3><Link href={communityHref(org,{post:post.id,back:page})}>{post.title}</Link></h3>
     <PostText post={post} truncate/>
     <p className="community-meta">댓글 {post.comment_count}개</p>
    </article>)}
   </section>
   <Pagination org={org} page={page} next={content.next}/>
  </>}
  {org&&content.mode==='thread'&&<>
   <Link className="community-return" href={communityHref(org,{page:content.back})}>← 게시글 목록</Link>
   <article className="community-card community-thread">
    <h2>{content.post.title}</h2>
    <PostText post={content.post}/>
    {content.removePost&&<RemoveForm action={content.removePost} label="게시글"/>}
   </article>
   <section className="community-card" aria-labelledby="community-comments">
    <h2 id="community-comments">댓글 {content.post.comment_count}개</h2>
    {content.commentsFailed?<p role="alert">댓글을 불러오지 못했습니다. 페이지를 새로고침해 주세요.</p>:<>
     {!content.comments.length&&<p>{page>1?'이 페이지에 댓글이 없습니다.':'아직 댓글이 없습니다.'}</p>}
     {content.comments.length>0&&<ul className="community-comments">
      {content.comments.map(comment=><li key={comment.id}><p className="community-author"><span>익명</span><span aria-hidden="true">·</span><time dateTime={comment.created_at}>{displayDate(comment.created_at)}</time></p>
       <p className="community-body">{comment.body}</p>
       {content.removeComments[comment.id]&&<RemoveForm action={content.removeComments[comment.id]} label="댓글"/>}
      </li>)}
     </ul>}
     <Pagination org={org} post={content.post.id} back={content.back} page={page} next={content.next}/>
    </>}
    <CommentForm key={org+content.post.id+content.post.comment_count} action={content.commentAction}/>
   </section>
  </>}
 </main>;
}
