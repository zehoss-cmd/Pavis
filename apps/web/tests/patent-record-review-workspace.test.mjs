import {test} from 'node:test';
import assert from 'node:assert/strict';
import {matchingReviewFields,verificationReview,patentReadTabPath,linkedPortfolioPageHref,linkedPortfolioPage} from '../src/domain/patents/record-review.ts';
import {productPageUrl} from '../src/lib/patents/linked-products.ts';

const org='b8200000-0000-4000-8000-000000000001',id='b8200000-0000-4000-8000-000000000002',path=`/account/organizations/${org}/patents/${id}`;
const values=[
 {field:'application_number',label:'출원번호',value:'QA_194'},
 {field:'publication_number',label:'공개번호',value:''},
 {field:'rights_holder',label:'권리자',value:'예시 주식회사'},
];
test('literal field search combines label/value, group and filled-only behavior',()=>{
 assert.deepEqual(matchingReviewFields(values,'qa_','identifiers',true),[values[0]]);
 assert.deepEqual(matchingReviewFields(values,'공개번호','identifiers',false),[values[1]]);
 assert.deepEqual(matchingReviewFields(values,'공개번호','identifiers',true),[]);
 assert.deepEqual(matchingReviewFields(values,'주식','participants',false),[values[2]]);
});
test('verification labels use Korean calendar day and preserve independent source facts',()=>{
 const now=Date.parse('2026-12-06T15:00:00Z');
 assert.deepEqual(verificationReview('2026-12-07','공보',now),{label:'오늘 확인으로 기록됨',hasSource:true,attention:false});
 assert.match(verificationReview('2026-12-06',null,now).label,/1일 경과/);
 assert.match(verificationReview('2026-12-08',null,now).label,/미래/);
 assert.match(verificationReview('2026-02-30','',now).label,/형식/);
 assert.deepEqual(verificationReview(null,'공보',now),{label:'확인일 미기록',hasSource:true,attention:true});
});
test('permalinks permit exact own-app patent read tabs and discard edit or private criteria',()=>{
 assert.equal(patentReadTabPath(path,'patent-relations'),path+'#patent-relations');
 for(const tab of ['edit-patent','patent-documents','?leak=1'])assert.equal(patentReadTabPath(path,tab),null);
 assert.equal(patentReadTabPath(path+'?return_list=private','patent-details'),null);
 assert.equal(patentReadTabPath('https://example.invalid'+path,'patent-details'),null);
});
test('related portfolio and product pages maintain valid independent pagination and canonical return state',()=>{
 assert.equal(linkedPortfolioPage('9999'),1000);
 assert.equal(linkedPortfolioPage(['2']),1);
 assert.equal(linkedPortfolioPageHref('return_list=q%3Ddemo','3',2),'?return_list=q%3Ddemo&product_page=3&linked_portfolio_page=2#linked-portfolios');
 assert.equal(productPageUrl({linked_portfolio_page:'2'},3,'return_list=q%3Ddemo'),'?return_list=q%3Ddemo&linked_portfolio_page=2&product_page=3#linked-products');
});
