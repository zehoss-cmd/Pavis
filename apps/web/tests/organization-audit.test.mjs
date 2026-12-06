import {test} from 'node:test';
import assert from 'node:assert/strict';
import {auditHistoryView,auditHistoryQuery,auditCursorExpression,auditTarget,auditTargetHref,auditCategoryExpression} from '../src/domain/audit/history.ts';

const org='22222222-2222-4222-8222-222222222222',entry='11111111-1111-4111-8111-111111111111';
test('the selected Seoul day is a half-open UTC interval including the whole end date',()=>{
 const view=auditHistoryView({kind:'product',actor:'system',from:'2026-12-06',to:'2026-12-06'});
 assert.equal(view.fromTime,'2026-12-05T15:00:00.000Z');
 assert.equal(view.toExclusive,'2026-12-06T15:00:00.000Z');
 assert.equal(view.invalidDates,false);
 assert.equal(auditHistoryView({from:'2026-02-30'}).invalidDates,true);
 assert.equal(auditHistoryView({from:'2026-12-06',to:'2026-12-05'}).invalidDates,true);
});
test('history cursors retain sub-millisecond ordering, filters, and reject non-sort values',()=>{
 const time='2026-12-06T08:09:00.123456+00:00';
 const raw={kind:'patent',actor:org,from:'2026-12-06',step:'older',time,entry};
 const view=auditHistoryView(raw);
 assert.equal(view.cursor.time,time);
 assert.equal(auditCursorExpression(view.cursor),`occurred_at.lt.${time},and(occurred_at.eq.${time},id.lt.${entry})`);
 const qs=new URLSearchParams(auditHistoryQuery(view,{...view.cursor,direction:'newer'}));
 assert.equal(qs.get('time'),time);
 assert.equal(qs.get('actor'),org);
 assert.equal(qs.get('step'),'newer');
 assert.equal(auditHistoryView({...raw,time:'other'}).cursor,null);
 assert.equal(auditHistoryView({...raw,entry:['invalid']}).cursor,null);
});
test('only actions whose target is the asset itself are navigable',()=>{
 assert.equal(auditTarget('patent.portfolio.asset.added'),'patent');
 assert.equal(auditTarget('patent.product.restored'),'product');
 assert.equal(auditTarget('product.patent.contribution_updated'),null);
 assert.equal(auditTarget('patent.asset.deleted'),null);
 assert.equal(auditTarget('patent.legal_event.created'),null);
 assert.match(auditCategoryExpression('product'),/patent\.product\.restored/);
 assert.equal(auditTargetHref(org,'family',entry),`/account/organizations/${org}/patents/families/${entry}`);
 assert.equal(auditTargetHref(org,'product','wrong'),null);
});
