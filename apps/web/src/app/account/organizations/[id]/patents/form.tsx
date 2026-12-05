import { AssetFormClient } from './form-client';
import type { Asset, Family } from './form-data';
export { statusLabels } from './form-data';
export type { Asset, Family } from './form-data';
export function AssetForm({org,families,asset,returnContext,compactRegistration,cancelHref}:{org:string;families:Family[];asset?:Asset;returnContext?:string;compactRegistration?:boolean;cancelHref?:string}) {
 return <AssetFormClient key={`${org}:${asset?.id || 'new'}`} org={org} families={families} asset={asset} returnContext={returnContext} compactRegistration={compactRegistration} cancelHref={cancelHref}/>;
}
