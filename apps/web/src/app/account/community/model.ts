export type CommunityOrganization = {id:string;name:string};
export type CommunityPost = {id:string;title:string;body:string;created_at:string;company_name:string|null;can_remove:boolean;comment_count:number};
export type CommunityComment = {id:string;body:string;created_at:string;can_remove:boolean};
export type CommunityAction = {error?:string};
export type BoardAction = (previous:CommunityAction,form:FormData)=>Promise<CommunityAction>;

export const communityPath = '/account/community';
export const pageSize = 20;
export const maxPage = 100;
const uuid=/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
export function uuidParam(value:unknown) {return typeof value==='string'&&uuid.test(value)?value.toLowerCase():null;}
export function pageParam(value:unknown) {
 return typeof value==='string'&&/^\d{1,3}$/.test(value)?Math.max(1,Math.min(Number(value),maxPage)):1;
}
export function communityHref(org:string, options:{post?:string;page?:number;back?:number;notice?:string}={}) {
 const query=new URLSearchParams({org});
 if(options.post)query.set('post',options.post);
 if(options.page&&options.page>1)query.set('page',String(options.page));
 if(options.back&&options.back>1)query.set('back',String(options.back));
 if(options.notice)query.set('notice',options.notice);
 return communityPath+'?'+query.toString();
}
const dateFormatter=new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Seoul'});
export function displayDate(value:string) {
 const date=new Date(value);
 return Number.isNaN(date.getTime())?'—':dateFormatter.format(date);
}
export function readPlainText(form:FormData,key:string,max:number) {
 const raw=form.get(key);
 if(typeof raw!=='string')return null;
 const trimmed=raw.trim();
 return trimmed&&Array.from(trimmed).length<=max?trimmed:null;
}
