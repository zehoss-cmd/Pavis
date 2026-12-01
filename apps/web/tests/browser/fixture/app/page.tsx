'use client';
import { parsePatentSearch } from '../../../../src/lib/patents/search';

import { useState } from 'react';
import { ImportFormView } from '../../../../src/app/account/organizations/[id]/patents/import/import-form';
import { mockImport, mockPatentSave, mockQualitySave, mockDcfSave, mockPortfolioSave, mockModelSave, mockLegalEventSave } from './actions';
import { PatentCountryOverview } from '../../../../src/app/account/organizations/[id]/patents/country-overview';
import { PatentStatusOverview } from '../../../../src/app/account/organizations/[id]/patents/status-overview';
import { AssetFormClient } from '../../../../src/app/account/organizations/[id]/patents/form-client';
import { LegalEventForm } from '../../../../src/app/account/organizations/[id]/patents/[assetId]/events/event-form';
import { ModelForm } from '../../../../src/app/account/organizations/[id]/valuations/models/form';
import { DraftForm } from '../../../../src/app/account/organizations/[id]/valuations/draft-form';
import { QualitativeFields } from '../../../../src/app/account/organizations/[id]/valuations/qualitative-fields';
import { DcfFields } from '../../../../src/app/account/organizations/[id]/valuations/dcf/dcf-fields';
import { SubmitButton } from '../../../../src/components/submit-button';
import { ConfirmSubmit } from '../../../../src/components/confirm-submit';
import { DownloadButton } from '../../../../src/components/download-button';
import { CopySearchLink } from '../../../../src/components/copy-search-link';
import { SavedSearches } from '../../../../src/components/saved-searches';
import { AssetListResults, assetListResultsAnchor } from '../../../../src/components/asset-list-results';
import { AssetSearchFilters } from '../../../../src/components/asset-search-filters';
import { AssetSearchEmpty } from '../../../../src/components/asset-search-empty';
import { AssetListPagination } from '../../../../src/components/asset-list-pagination';

export default function Fixture() {
 const [submitted,setSubmitted]=useState(0);
 return <main className="workspace"><div className="workspace-content"><div className="auth-page"><div className="auth-card">
  <h1>브라우저 테스트</h1>
  <a href={assetListResultsAnchor}>목록 결과 보기</a>
  <h2 id="test-search" tabIndex={-1}>검색 조건 테스트</h2>
  <form method="get" action={assetListResultsAnchor}>
   <label>테스트 검색어<input name="q"/></label>
   <button type="submit">테스트 검색 실행</button>
  </form>
  <SavedSearches account="test-user" path="/" query="?q=TEST"/>
  <CopySearchLink href="/account/organizations/test-only/patents?country=KR&status=granted"/>
  <section aria-label="특허 현황 시험"><PatentStatusOverview counts={{total:120,byStatus:{unknown:80,granted:12,pending:28}}} search={parsePatentSearch({status:'granted',country:'US',page:'2'})}/></section>
  <section aria-label="국가별 현황 시험"><PatentCountryOverview countries={[{country:"KR",count:600},{country:"US",count:300},{country:"JP",count:100}]} sampleCount={1000} totalCount={1400} search={parsePatentSearch({country:'US',status:'granted',page:'2'})}/></section>
  <AssetListResults searchAnchor="#test-search">검색 결과 전체 25건</AssetListResults>
  <AssetSearchEmpty searchAnchor="#test-search" resetQuery="?sort=title"/>
  <AssetSearchFilters label="적용 중인 테스트 조건" clearAllQuery="?sort=title" filters={[{label:"관할",value:"KR",clear:{label:"관할 해제",query:"?status=granted"}},{label:"법적 상태",value:"등록",clear:{label:"법적 상태 해제",query:"?country=KR"}}]}/>
  <AssetListPagination path="/" label="테스트 목록 페이지" page={1} last={8} pageQuery={page=>page>1 ? `?q=TEST&page=${page}` : "?q=TEST"}/>
  <section aria-label="가져오기"><ImportFormView org="test-only" handleAction={mockImport}/></section>
  <section aria-label="특허 등록 시험"><AssetFormClient org="test-only" families={[{id:'family',name:'견본 패밀리'}]} action={mockPatentSave}/></section>
  <section aria-label="특허 수정 시험"><AssetFormClient org="test-only" families={[{id:'family',name:'견본 패밀리'}]} action={mockPatentSave} asset={{id:'asset',family_id:'family',title:'기존 특허',jurisdiction:'KR',application_number:'OLD',publication_number:null,registration_number:null,rights_holder:null,inventors:null,filing_date:null,priority_date:null,legal_status:'pending',source:null,verified_date:null}}/></section>
  <section aria-label="정성평가 초안 시험"><DraftForm action={mockQualitySave}><label>대상 특허<select name="asset" defaultValue="asset"><option value="asset">견본 특허</option><option value="asset2">두 번째 특허</option></select></label><label>평가 모델<select name="model" defaultValue="model"><option value="model">견본 모델</option><option value="model2">두 번째 모델</option></select></label><QualitativeFields/><SubmitButton>초안 저장</SubmitButton></DraftForm></section>
  <section aria-label="정성평가 수정 시험"><DraftForm action={mockQualitySave}><QualitativeFields item={{assessment_date:'2026-01-01',legal_score:1,technical_score:2,market_score:3,commercial_score:4,legal_note:'기존 근거',technical_note:null,market_note:null,commercial_note:null}}/><SubmitButton>변경 저장</SubmitButton></DraftForm></section>
  <section aria-label="금액평가 초안 시험"><DraftForm action={mockDcfSave}><label>대상 특허<select name="asset" defaultValue="asset"><option value="asset">견본 특허</option><option value="asset2">두 번째 특허</option></select></label><DcfFields/><SubmitButton>초안 저장 및 계산</SubmitButton></DraftForm></section>
  <section aria-label="금액평가 수정 시험"><DraftForm action={mockDcfSave}><DcfFields item={{valuation_date:'2026-01-01',scenario:'base',currency:'KRW',years:5,base_sales:100,growth_rate:0,royalty_rate:2,contribution_rate:50,annual_cost:0,tax_rate:10,discount_rate:8,assumptions:'기존 근거'}}/><SubmitButton>변경 저장</SubmitButton></DraftForm></section>
  <section aria-label="포트폴리오 생성 시험"><DraftForm action={mockPortfolioSave} subject="포트폴리오"><input type="hidden" name="operation" value="create"/><label>이름<input name="name" required/></label><label>설명<input name="description"/></label><SubmitButton>포트폴리오 생성</SubmitButton></DraftForm></section>
  <section aria-label="포트폴리오 수정 시험"><DraftForm action={mockPortfolioSave} subject="포트폴리오"><input type="hidden" name="operation" value="update"/><label>이름<input name="name" defaultValue="기존 이름" required/></label><label>설명<input name="description" defaultValue="기존 설명"/></label><SubmitButton>변경 저장</SubmitButton></DraftForm></section>
  <section aria-label="모델 등록 시험"><ModelForm org="test-only" action={mockModelSave}/></section>
  <section aria-label="법적 이력 추가 시험"><LegalEventForm org="test-only" asset="sample" page={1} action={mockLegalEventSave}/></section>
  <section aria-label="법적 이력 수정 시험"><LegalEventForm org="test-only" asset="sample" page={2} action={mockLegalEventSave} event={{id:'event',event_date:'2025-01-01',legal_status:'pending',source:'기존 출처',verified_date:null,note:null}}/></section>
  <section aria-label="확인 팝업"><form onSubmit={event=>{event.preventDefault();setSubmitted(value=>value+1)}}><ConfirmSubmit message="특허 견본을 삭제할까요?">특허 삭제</ConfirmSubmit></form><output aria-label="제출 횟수">{submitted}</output></section>
  <section aria-label="다운로드"><DownloadButton href="/test-download" filename="example.csv" format="csv">CSV 다운로드</DownloadButton></section>
 </div></div></div></main>;
}
