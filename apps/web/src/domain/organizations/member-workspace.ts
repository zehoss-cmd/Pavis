export const memberRoles={admin:'관리자',ip_manager:'IP 관리자',analyst:'평가 담당자',licensing_manager:'라이선싱 담당자',viewer:'조회자'} as const;
export const memberStatuses={active:'활성',inactive:'비활성'} as const;
export const invitationStatuses={pending:'대기',accepted:'수락',revoked:'취소',expired:'만료'} as const;
export type Member={user_id:string;email:string|null;role:string;status:string};
export type Invitation={id:string;email:string;role:string;status:string;expires_at:string};
export type MemberDraft={role:string;status:string};
export const organizationRoleLabel=(role:unknown)=>typeof role==='string'&&Object.hasOwn(memberRoles,role)?memberRoles[role as keyof typeof memberRoles]:'확인 필요';
export const organizationStatusLabel=(status:unknown)=>typeof status==='string'&&Object.hasOwn(memberStatuses,status)?memberStatuses[status as keyof typeof memberStatuses]:'확인 필요';
export const invitationStatusLabel=(status:unknown)=>typeof status==='string'&&Object.hasOwn(invitationStatuses,status)?invitationStatuses[status as keyof typeof invitationStatuses]:'확인 필요';
const emailKey=(value:string)=>value.normalize('NFC').trim().toLowerCase();
export function filterMembers(rows:Member[],query:string,role:string,status:string) {
 const q=emailKey(query);
 return rows.filter(row=>(!role||row.role===role)&&(!status||row.status===status)&&(!q||emailKey(row.email??'').includes(q)));
}
export function memberChanges(member:Member,draft:MemberDraft){
 const role=member.role===draft.role?'':`역할: ${organizationRoleLabel(member.role)} → ${organizationRoleLabel(draft.role)}`;
 const status=member.status===draft.status?'':`상태: ${organizationStatusLabel(member.status)} → ${organizationStatusLabel(draft.status)}`;
 return [role,status].filter(Boolean).join(' · ');
}
export const isActiveAdministrator=(member:Member)=>member.role==='admin'&&member.status==='active';
export function invitationState(invite:Invitation,asOf:number){
 const expires=Date.parse(invite.expires_at);
 return invite.status==='pending'&&Number.isFinite(expires)&&expires<=asOf?'expired':invite.status;
}
export function invitedRows(rows:Invitation[],query:string,status:string,asOf:number){
 const q=emailKey(query);
 return rows.filter(row=>(!status||invitationState(row,asOf)===status)&&(!q||emailKey(row.email).includes(q)));
}
const seoulDateTime=new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Seoul'});
export function invitationDeadline(invite:Invitation,asOf:number){
 const expires=Date.parse(invite.expires_at);
 if(!Number.isFinite(expires))return null;
 const state=invitationState(invite,asOf),hours=(expires-asOf)/3_600_000;
 return {
   label:seoulDateTime.format(new Date(expires))+' (한국 시간)',
   remaining:state==='pending'?(hours<1?'1시간 미만':hours<24?`약 ${Math.floor(hours)}시간`:`약 ${Math.floor(hours/24)}일`)+' 남음':null,
   urgent:state==='pending'&&hours<=24,
 };
}
