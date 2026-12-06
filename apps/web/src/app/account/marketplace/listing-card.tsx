import { categories, modes, publicRights, type CatalogListing } from '@/domain/marketplace/listings';

export function ListingCard({listing}:{listing:Omit<CatalogListing,'listing_id'|'rights_status'>&{rights_status:CatalogListing['rights_status']|null}}) {
 return <article className="market-card">
  <h3>{listing.headline}</h3>
  <p>{categories[listing.category]} · {modes[listing.mode]}{listing.rights_status&&<> · {publicRights[listing.rights_status]}</>}</p>
  <p className="market-description">{listing.summary}</p>
 </article>;
}
