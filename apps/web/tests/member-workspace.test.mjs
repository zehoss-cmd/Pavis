import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filterMembers,memberChanges,isActiveAdministrator,invitedRows,invitationState,invitationDeadline} from '../src/domain/organizations/member-workspace.ts';

const a={user_id:'a',email:'Review.Example@example.invalid',role:'viewer',status:'active'};
const b={user_id:'b',email:null,role:'admin',status:'active'};
const c={user_id:'c',email:'review.old@example.invalid',role:'admin',status:'inactive'};
test('member search is literal and combines role and state',()=>{
 assert.deepEqual(filterMembers([a,b,c],'  review. ','viewer','active'),[a]);
 assert.deepEqual(filterMembers([a,b,c],'user@','admin','active'),[]);
 assert.deepEqual(filterMembers([a,b,c],'','admin','active'),[b]);
 assert.deepEqual([a,b,c].filter(isActiveAdministrator),[b]);
});
test('permission preview distinguishes unchanged from exact role and status changes',()=>{
 assert.equal(memberChanges(a,a),'');
 assert.equal(memberChanges(a,{role:'analyst',status:'inactive'}),'역할: 조회자 → 평가 담당자 · 상태: 활성 → 비활성');
});
test('invite history respects final states and classifies pending deadline in Seoul',()=>{
 const asOf=Date.parse('2026-12-06T15:00:00Z');
 const future={id:'p',email:'target@example.invalid',role:'viewer',status:'pending',expires_at:'2026-12-06T15:59:00Z'};
 const expired={...future,id:'x',expires_at:'2026-12-06T15:00:00Z'};
 const accepted={...expired,id:'a',status:'accepted'};
 assert.equal(invitationState(expired,asOf),'expired');
 assert.equal(invitationState(accepted,asOf),'accepted');
 assert.deepEqual(invitedRows([future,expired,accepted],'TARGET','pending',asOf),[future]);
 assert.equal(invitationDeadline(future,asOf)?.remaining,'1시간 미만 남음');
 assert.match(invitationDeadline(future,asOf)?.label,/2026\. 12\. 7\./);
 assert.equal(invitationDeadline(accepted,asOf)?.remaining,null);
});
