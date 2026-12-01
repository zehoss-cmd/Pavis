export const assetListResultsAnchor = '#asset-list-results';

export function AssetListResults({children,searchAnchor}:{children:React.ReactNode;searchAnchor?:string}) {
 return <div className="patent-actions">
  <h2 id={assetListResultsAnchor.slice(1)} className="asset-list-results" tabIndex={-1}>{children}</h2>
  {searchAnchor && <a className="asset-overview-link" href={searchAnchor}>검색 조건 수정</a>}
 </div>;
}
