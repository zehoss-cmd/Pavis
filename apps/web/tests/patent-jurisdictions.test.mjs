import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isListedPatentJurisdiction,patentJurisdictionGroups } from '../src/lib/patents/jurisdictions.ts';

test('jurisdiction picklist keeps one option per code, including IP offices',()=>{
 const all=patentJurisdictionGroups.flatMap(group=>group.entries);
 assert.equal(new Set(all.map(([code])=>code)).size,all.length);
 assert.ok(all.every(([code,name])=>/^[A-Z]{2}$/.test(code)&&name.length>0));
 assert.equal(patentJurisdictionGroups[0].entries[0][0],'KR');
 for(const code of ['VN','IN','TW','EP','WO','AP','OA','EA','IB'])assert.equal(isListedPatentJurisdiction(code),true);
 assert.equal(isListedPatentJurisdiction('ZZ'),false);
});
