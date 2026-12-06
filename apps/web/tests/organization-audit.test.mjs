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

test('7-day and 30-day presets are inclusive Seoul calendar days',async()=>{
 const {auditDayPreset,auditSeoulDay}=await import('../src/domain/audit/history.ts');
 const instant=new Date('2026-12-31T15:00:00Z');
 assert.equal(auditSeoulDay(instant),'2027-01-01');
 assert.deepEqual(auditDayPreset(7,instant),{from:'2026-12-26',to:'2027-01-01'});
 assert.deepEqual(auditDayPreset(30,instant),{from:'2026-12-03',to:'2027-01-01'});
});
test('calendar jump resets page direction while retaining an exact action and target',()=>{
 const view=auditHistoryView({kind:'product',operation:'product.update',target:entry.toUpperCase(),jump:'2026-12-06',
   from:'2026-12-04',to:'2026-12-04',step:'older',entry,time:'2026-12-04T00:00:00Z'});
 assert.equal(view.target,entry);
 assert.equal(view.action,'product.update');
 assert.equal(view.from,'2026-12-06');
 assert.equal(view.to,'2026-12-06');
 assert.equal(view.cursor,null);
 assert.equal(new URLSearchParams(auditHistoryQuery(view)).get('target'),entry);
 assert.equal(auditHistoryView({target:'not-a-uuid'}).invalidTarget,true);
 assert.equal(auditHistoryView({kind:'product',operation:'patent.asset.created'}).action,'');
 assert.equal(auditHistoryView({jump:'2026-02-30'}).invalidDates,true);
});
test('record links use the correct known section and deleted targets map to recycle types only',async()=>{
 const {auditEvidenceHref,auditRecycleKind}=await import('../src/domain/audit/history.ts');
 assert.equal(auditEvidenceHref(org,'product',entry,'product.revenue.reviewed'),`/account/organizations/${org}/products/${entry}#revenue-review`);
 assert.equal(auditEvidenceHref(org,'product',entry,'product.patent.unlinked'),`/account/organizations/${org}/products/${entry}#product-patents`);
 assert.equal(auditEvidenceHref(org,'product',entry,'product.patent.contribution_updated'),null);
 assert.equal(auditRecycleKind('product.delete',null),'product');
 assert.equal(auditRecycleKind('patent.legal_event.deleted',null),'legal_event');
 assert.equal(auditRecycleKind('patent.legal_event.updated',null),null);
});
