import { categories, modes, publicRights, type CatalogListing } from '@/domain/marketplace/listings';

export function ListingCard({listing}:{listing:Omit<CatalogListing,'listing_id'>}) {
 return <article className="member-form">
  <h3>{listing.headline}</h3>
  <p>{categories[listing.category]} · {modes[listing.mode]} · {publicRights[listing.rights_status]}</p>
  <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{listing.summary}</p>
 </article>;
}
