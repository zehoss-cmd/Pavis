import {test} from 'node:test';
import assert from 'node:assert/strict';
import {eventDay,parseEventListOptions,eventResultCount,eventPageQuery,eventResultQuery} from '../src/lib/patents/event-pagination.ts';
import {legalEventCsv} from '../src/lib/patents/event-csv.ts';

test('calendar range validates real inclusive days and rejects reversed or array values',()=>{
 const query=parseEventListOptions({event_from:'2024-02-29',event_to:'2024-02-29'});
 assert.equal(query.invalidRange,false);
 assert.equal(eventDay('2026-02-29'),'');
 assert.equal(parseEventListOptions({event_from:'2026-04-01',event_to:'2026-03-31'}).invalidRange,true);
 assert.equal(parseEventListOptions({event_from:['2026-01-01','2026-01-02']}).invalidRange,true);
});
test('status, date limits, and order survive pagination and action results',()=>{
 const options=parseEventListOptions({event_from:'2026-09-01',event_to:'2026-09-30',event_sort:'oldest'});
 assert.equal(eventPageQuery(2,'granted',options),'?event_status=granted&event_from=2026-09-01&event_to=2026-09-30&event_sort=oldest&page=2#legal-events');
 assert.match(eventResultQuery('deleted',2,'granted',options),/deleted=1&event_status=granted.*event_sort=oldest&page=2/);
 assert.deepEqual(eventResultCount(42,2,17),{first:26,lastVisible:42,last:2});
 assert.deepEqual(eventResultCount(0,6,0),{first:0,lastVisible:0,last:1});
});
test('page CSV only includes reviewed fixed columns and neutralizes unexpected values',()=>{
 const csv=legalEventCsv([
  {event_date:'2026-12-06',legal_status:'granted',verified_date:'2026-12-07',source:'internal source',note:'=cmd',id:'asset-secret'},
  {event_date:'=cmd',legal_status:'=cmd',verified_date:null},
 ],{granted:'등록'});
 assert.equal(csv,'\uFEFF"사건일","당시 상태","확인일"\r\n"2026-12-06","등록","2026-12-07"\r\n"","미확인",""\r\n');
});
