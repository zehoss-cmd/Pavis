import assert from 'node:assert/strict';
import test from 'node:test';
import { authorizePilotTool, evaluateConfirmedTitleChange, projectStatusCounts } from '../src/domain/mcp/pilot-policy.ts';

const read='patent.status_counts', propose='patent.title_change_propose', apply='patent.title_change_apply';
const identity={accountId:'user-A',organizationId:'org-A',connectionId:'conn-A',scopes:['pavis:patents:read','pavis:patents:write']};
const call={tool:read,organizationId:'org-A'};
const state = tool => ({
 connection:{id:'conn-A',organizationId:'org-A',status:'enabled'},
 membership:{accountId:'user-A',organizationId:'org-A',status:'active',role:'ip_manager'},
 grant:{accountId:'user-A',organizationId:'org-A',connectionId:'conn-A',role:'ip_manager',tool,status:'enabled',revision:3},
});

test('tool permissions are deny-by-default and require matching organization, account and connection',()=>{
 assert.deepEqual(authorizePilotTool(call,identity,state(read)),{allowed:true,grantRevision:3});
 for(const tool of ['toString','__proto__','patent.delete','marketplace.publish','members.manage','patent.export','valuation.read','patent.private_detail']){
  assert.deepEqual(authorizePilotTool({...call,tool},identity,state(tool)),{allowed:false});
 }
 assert.equal(authorizePilotTool(call,null,state(read)).allowed,false);
 assert.equal(authorizePilotTool({...call,organizationId:'org-B'},identity,state(read)).allowed,false);
 for(const key of ['connection','grant','membership']){
  const current=state(read);
  assert.equal(authorizePilotTool(call,identity,{...current,[key]:null}).allowed,false);
  assert.equal(authorizePilotTool(call,identity,{...current,[key]:{...current[key],organizationId:'org-B'}}).allowed,false);
 }
 const s=state(read);
 assert.equal(authorizePilotTool(call,identity,{...s,grant:{...s.grant,accountId:'user-B'}}).allowed,false);
 assert.equal(authorizePilotTool(call,identity,{...s,membership:{...s.membership,accountId:'user-B'}}).allowed,false);
 assert.equal(authorizePilotTool(call,identity,{...s,grant:{...s.grant,connectionId:'conn-B'}}).allowed,false);
 assert.equal(authorizePilotTool(call,identity,{...s,connection:{...s.connection,id:'conn-B'}}).allowed,false);
});

test('token scope is necessary but not enough; current active role and exact tool approval required',()=>{
 const current=state(apply), callWrite={...call,tool:apply};
 assert.equal(authorizePilotTool(callWrite,identity,current).allowed,true);
 for(const scopes of [[],['pavis:patents:read']]){
  assert.equal(authorizePilotTool(callWrite,{...identity,scopes},current).allowed,false);
 }
 assert.equal(authorizePilotTool(call,{...identity,scopes:['pavis:patents:write']},state(read)).allowed,false);
 assert.equal(authorizePilotTool(callWrite,identity,state(propose)).allowed,false);
 for(const role of ['analyst','viewer','licensing_manager']){
  assert.equal(authorizePilotTool(callWrite,identity,{...current,membership:{...current.membership,role},grant:{...current.grant,role}}).allowed,false);
 }
 assert.equal(authorizePilotTool(callWrite,identity,{...current,membership:{...current.membership,role:'admin'}}).allowed,false);
 assert.equal(authorizePilotTool(callWrite,identity,{...current,membership:{...current.membership,status:'inactive'}}).allowed,false);
 assert.equal(authorizePilotTool(callWrite,identity,{...current,connection:{...current.connection,status:'disabled'}}).allowed,false);
 assert.equal(authorizePilotTool(callWrite,identity,{...current,grant:{...current.grant,status:'revoked'}}).allowed,false);
});

test('aggregate projection returns only official PAVIS status/count pairs, never row metadata',()=>{
 const counts={unknown:0,pending:1,granted:2,rejected:0,withdrawn:0,expired:0,lapsed:0,revoked:0,
  patentId:'test-id',title:'Private',organization:'Private',email:'x@example.invalid',memo:'Private'};
 const projection=projectStatusCounts(counts);
 assert.equal(projection.length,8);
 assert.deepEqual(projection[2],{status:'granted',count:2});
 assert.ok(projection.every(row=>Object.keys(row).sort().join(',')==='count,status'));
 for(const granted of [Infinity,1.2,-1,'2',undefined]) assert.equal(projectStatusCounts({...counts,granted}),null);
});

const decision = () => ({
 apply:state(apply),proposal:state(propose),nowMs:1000,
 target:{assetId:'asset-A',organizationId:'org-A',version:'v10',active:true},
 review:{reference:'review-1',state:'approved',accountId:'user-A',organizationId:'org-A',connectionId:'conn-A',
  applyGrantRevision:3,proposalGrantRevision:3,assetId:'asset-A',expectedVersion:'v10',approvedTitle:'가상 발명 명칭',expiresAtMs:2000},
});
const writeRequest={organizationId:'org-A',reviewReference:'review-1'};

test('confirmed update accepts only saved, account-bound and version-bound approved title, not caller-supplied replacements',()=>{
 const result=evaluateConfirmedTitleChange({...writeRequest,title:'unapproved',assetId:'asset-B'},identity,decision());
 assert.deepEqual(result,{allowed:true,intent:{assetId:'asset-A',organizationId:'org-A',expectedVersion:'v10',title:'가상 발명 명칭'}});
 for(const title of ['','a'.repeat(301),'문자\u0000주입','문자\u202E주입']){
  const live=decision();live.review.approvedTitle=title;
  assert.equal(evaluateConfirmedTitleChange(writeRequest,identity,live).allowed,false);
 }
});

test('stale versions, cross-tenant target or confirmation, reused references, expired review and replaced grants fail closed',()=>{
 const cases=[
  ['review',{state:'pending'}],['review',{state:'consumed'}],['review',{state:'cancelled'}],
  ['review',{reference:'another-review'}],['review',{organizationId:'org-B'}],['review',{accountId:'user-B'}],
  ['review',{connectionId:'conn-B'}],['review',{expiresAtMs:1000}],['review',{proposalGrantRevision:2}],
  ['review',{applyGrantRevision:2}],['target',{version:'v11'}],['target',{active:false}],
  ['target',{assetId:'asset-B'}],['target',{organizationId:'org-B'}],
 ];
 for(const [key,patch] of cases){
  const live=decision();live[key]={...live[key],...patch};
  assert.equal(evaluateConfirmedTitleChange(writeRequest,identity,live).allowed,false,JSON.stringify(patch));
 }
 for(const key of ['apply','proposal']){
  const live=decision();live[key].grant.status='revoked';
  assert.equal(evaluateConfirmedTitleChange(writeRequest,identity,live).allowed,false);
 }
});
