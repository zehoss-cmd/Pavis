import { EmptyState } from './empty-state';
import { assetListResultsAnchor } from './asset-list-results';

export function AssetSearchEmpty({searchAnchor,resetQuery}:{
 searchAnchor:string;
 resetQuery:string;
}) {
 return <EmptyState title="검색 결과가 없습니다"
  description="검색 조건을 수정하거나 필터를 해제해 전체 목록을 확인하세요."
  action={{href:searchAnchor,label:'검색 조건 수정'}}
  secondaryAction={{href:resetQuery+assetListResultsAnchor,label:'전체 목록 보기'}}/>;
}
