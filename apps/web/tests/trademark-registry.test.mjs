import assert from 'node:assert/strict';
import test from 'node:test';
import { parseTrademark, trademarkFilters, trademarkHref } from '../src/domain/trademarks/registry.ts';

function form(fields={}) {
 const data=new FormData();
 for(const [key,value] of Object.entries({mark_name:' PAVIS ',mark_type:'word',jurisdiction:'KR',status:'draft',...fields})) data.set(key,value);
 return data;
}
test('validates trademark picklists and normalizes the designated Nice classes',()=>{
 const p=parseTrademark(form({nice_classes:'３５, 9, 09, 45',registration_number:' 0001 '}));
 assert.equal(p.data.mark_name,'PAVIS');
 assert.equal(p.data.registration_number,'0001');
 assert.deepEqual(p.data.nice_classes,[9,35,45]);
 for(const input of [{status:'__proto__'},{jurisdiction:'invalid'},{mark_type:'free'},{nice_classes:'0,46'},{nice_classes:'35류'},{mark_name:' '}]) assert.ok(parseTrademark(form(input)).error);
});
test('validates real calendar days and chronology for filing, registration and renewal',()=>{
 const valid=parseTrademark(form({filing_date:'2024-02-29',registration_date:'2025-01-01',renewal_date:'2035-01-01'}));
 assert.ok(valid.data);
 for(const input of [{filing_date:'2025-02-29'},{filing_date:'2025-01-01',registration_date:'2024-01-01'},{filing_date:'2025-01-01',renewal_date:'2024-01-01'}]) assert.ok(parseTrademark(form(input)).error);
});
test('keeps list navigation on the same search and limits the accepted filters',()=>{
 const query=trademarkFilters({q:'  상표 A  ',jurisdiction:'KR',status:'filed',page:'2'});
 const url=new URL(trademarkHref('/trademarks',query),'http://localhost');
 assert.equal(url.searchParams.get('q'),'상표 A');
 assert.equal(url.searchParams.get('page'),'2');
 assert.deepEqual(trademarkFilters({status:'x',jurisdiction:['KR','US'],page:'0'}),{q:'',status:'',jurisdiction:'',family:'',renewal:'',quality:'',page:1});
});
