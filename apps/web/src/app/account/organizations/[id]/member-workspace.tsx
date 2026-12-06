'use client';

import {useState} from 'react';
import {ConfirmSubmit} from '@/components/confirm-submit';
import {
 filterMembers,memberRoles,memberStatuses,organizationRoleLabel,organizationStatusLabel,memberChanges,isActiveAdministrator,
 invitedRows,invitationStatuses,invitationState,invitationStatusLabel,invitationDeadline,
 type Member,type MemberDraft,type Invitation,
} from '@/domain/organizations/member-workspace';
import styles from './member-workspace.module.css';

type Mutation=(data:FormData)=>void|Promise<void>;
const roleOptions=Object.entries(memberRoles);
const memberStateOptions=Object.entries(memberStatuses);
const invitationOptions=Object.entries(invitationStatuses);
const compactField={padding:'3px',minWidth:0,font:'inherit'};
const rowRevision=(member:Member)=>[member.user_id,member.role,member.status].join(':');

export function MemberWorkspace({org,account,members,save}:{org:string;account:string;members:Member[];save:Mutation}){
 const [query,setQuery]=useState(''),[role,setRole]=useState(''),[status,setStatus]=useState('');
 const [drafts,setDrafts]=useState<Record<string,MemberDraft>>({});
 const visible=filterMembers(members,query,role,status);
 const activeAdmins=members.filter(isActiveAdministrator).length;
 const filtered=Boolean(query||role||status);
 return <section aria-labelledby="member-directory-title" className={styles.workspace}>
  <h2 id="member-directory-title">구성원 관리</h2>
  <p>조직 관리자만 확인하고 변경할 수 있습니다.</p>
  <div className={styles.filters} role="group" aria-label="구성원 검색 조건">
   <label>구성원 이메일 검색<input type="search" style={compactField} value={query} onChange={e=>setQuery(e.target.value)} maxLength={254}/></label>
   <label>구성원 역할 필터<select style={compactField} value={role} onChange={e=>setRole(e.target.value)}><option value="">전체 역할</option>
    {roleOptions.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
   <label>구성원 상태 필터<select style={compactField} value={status} onChange={e=>setStatus(e.target.value)}><option value="">전체 상태</option>
    {memberStateOptions.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
   {filtered&&<button type="button" onClick={()=>{setQuery('');setRole('');setStatus('');}}>구성원 필터 초기화</button>}
  </div>
  <p aria-live="polite">불러온 구성원 {members.length}명 중 {visible.length}명 표시</p>
  {!visible.length?<p>{members.length?'조건에 맞는 구성원이 없습니다.':'표시할 구성원이 없습니다.'}</p>:null}
  {visible.map(member=>{
   const revision=rowRevision(member),draft=drafts[revision]??member;
   const changes=memberChanges(member,draft);
   const last=activeAdmins===1&&isActiveAdministrator(member);
   const update=(field:keyof MemberDraft,value:string)=>setDrafts(prior=>({...prior,[revision]:{...(prior[revision]??member),[field]:value}}));
   return <form action={save} className={styles.member} key={revision} aria-label={(member.email??'이메일 없음')+' 권한 편집'}>
    <input type="hidden" name="organization" value={org}/><input type="hidden" name="user" value={member.user_id}/>
    <strong>{member.email||'이메일 없음'}{member.user_id===account?' (나)':''}</strong>
    <p>현재: {organizationRoleLabel(member.role)} · {organizationStatusLabel(member.status)}</p>
    <div className={styles.fields}>
     <label>역할<select name="role" style={compactField} value={draft.role} onChange={e=>update('role',e.target.value)}>
      {roleOptions.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
     <label>상태<select name="status" style={compactField} value={draft.status} onChange={e=>update('status',e.target.value)}>
      {memberStateOptions.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
    </div>
    {last&&<p className={styles.warning}>현재 목록상 유일한 활성 관리자입니다. 서버에서 마지막 활성 관리자의 권한 해제 또는 비활성화를 제한합니다.</p>}
    {changes?<><p aria-live="polite">변경 예정: {changes}</p>
     <ConfirmSubmit variant="primary" message={`${member.email||'이 구성원'}의 권한을 변경할까요? ${changes}`}>변경 저장</ConfirmSubmit></>
     :<button type="button" disabled>변경 저장</button>}
   </form>;
  })}
 </section>;
}

export function InvitationWorkspace({org,invitations,asOf,revoke}:{org:string;invitations:Invitation[];asOf:number;revoke:Mutation}){
 const [query,setQuery]=useState(''),[status,setStatus]=useState('');
 const visible=invitedRows(invitations,query,status,asOf);
 const actionable=invitations.filter(invite=>invitationState(invite,asOf)==='pending').length;
 return <section aria-labelledby="invitation-history-title" className={styles.workspace}>
  <h2 id="invitation-history-title">초대 현황</h2>
  <p>최근 등록한 초대 최대 100건을 표시합니다. 이 목록 항목 중 대기 {actionable}건.</p>
  <div className={styles.filters} role="group" aria-label="초대 이력 검색 조건">
   <label>초대 이메일 검색<input type="search" style={compactField} value={query} onChange={e=>setQuery(e.target.value)} maxLength={254}/></label>
   <label>초대 상태 필터<select style={compactField} value={status} onChange={e=>setStatus(e.target.value)}><option value="">전체 상태</option>
    {invitationOptions.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
   {(query||status)&&<button type="button" onClick={()=>{setQuery('');setStatus('');}}>초대 필터 초기화</button>}
  </div>
  <p aria-live="polite">불러온 초대 {invitations.length}건 중 {visible.length}건 표시</p>
  {!visible.length?<p>{invitations.length?'조건에 맞는 초대가 없습니다.':'아직 등록된 초대가 없습니다.'}</p>
   :<ul aria-label="초대 이력" className={styles.invitations} style={{padding:0,listStyle:'none',fontSize:'calc(1em - 2pt)'}}>{visible.map(invite=>{
    const state=invitationState(invite,asOf),deadline=invitationDeadline(invite,asOf);
    return <li key={invite.id} style={{display:'grid',gap:'.25rem',padding:'3px',borderTop:'1px solid #dde8f1',overflowWrap:'anywhere'}}>
     <strong>{invite.email}</strong><span>{organizationRoleLabel(invite.role)} · {invitationStatusLabel(state)}</span>
     {deadline&&<span>수락 기한: <time dateTime={invite.expires_at}>{deadline.label}</time>{deadline.remaining&&
      <> · <strong className={deadline.urgent?styles.warning:undefined}>{deadline.remaining}</strong></>}</span>}
     {state==='pending'&&<form action={revoke} aria-label={invite.email+' 초대 취소'}>
      <input type="hidden" name="organization" value={org}/><input type="hidden" name="invitation" value={invite.id}/>
      <ConfirmSubmit message={`${invite.email}에 등록한 초대를 취소할까요? 취소한 초대는 수락할 수 없습니다.`}>초대 취소</ConfirmSubmit>
     </form>}
    </li>;
   })}</ul>}
 </section>;
}
