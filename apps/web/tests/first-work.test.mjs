import assert from 'node:assert/strict';
import test from 'node:test';
import {findWorkspaceHandoff,workspaceOrganizationId} from '../src/domain/workspace/first-work.ts';

test('first-work handoff uses only a valid id present in the authorized dashboard list',()=>{
 const id='79d34922-4ef1-4d42-8117-1362e3dcd33a';
 const org={id,name:'예시',role:'viewer',canWrite:false};
 assert.deepEqual(findWorkspaceHandoff([org],undefined,id),org);
 assert.deepEqual(findWorkspaceHandoff([org],id,undefined),org);
 assert.equal(findWorkspaceHandoff([],id,undefined),null);
 assert.equal(findWorkspaceHandoff([org],'11111111-1111-4111-8111-111111111111',undefined),null);
 for(const bad of [[id],id+'/',id+'?test', '../'+id,'1',null])assert.equal(workspaceOrganizationId(bad),null);
});
