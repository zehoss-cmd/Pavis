import Link from './navigation-link';
import { assetListResultsAnchor } from './asset-list-results';

type Filter = {label:string; value:string; clear?:{label:string; query:string}};

export function AssetSearchFilters({label,filters,clearAllQuery}:{label:string;filters:Filter[];clearAllQuery?:string}) {
 const active=filters.filter(filter=>filter.value);
 if(!active.length) return null;
 return <ul className="patent-actions asset-search-filters" aria-label={label}>
  {active.map(({label,value,clear})=><li key={label}>
   <span>{label} <strong>{value}</strong></span>
   {clear && <Link className="asset-overview-link" href={clear.query+assetListResultsAnchor}>{clear.label}</Link>}
  </li>)}
  {clearAllQuery && active.filter(filter=>filter.clear).length>1 && <li>
   <Link className="asset-overview-link" href={clearAllQuery+assetListResultsAnchor}>필터 모두 해제</Link>
  </li>}
 </ul>;
}
