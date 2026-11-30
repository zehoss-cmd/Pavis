export const assetListResultsAnchor = '#asset-list-results';

export function AssetListResults({children}:{children:React.ReactNode}) {
 return <h2 id={assetListResultsAnchor.slice(1)} className="asset-list-results" tabIndex={-1}>{children}</h2>;
}
