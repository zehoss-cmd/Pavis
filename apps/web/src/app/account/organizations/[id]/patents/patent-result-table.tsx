import type { Asset } from './form-data';
import { PatentResultTableClient } from './patent-result-table-client';

type PatentRow=Pick<Asset,'id'|'title'|'jurisdiction'|'application_number'|'publication_number'|'registration_number'|'filing_date'|'legal_status'>;

export function PatentResultTable({assets,href,densityKey,viewKey=''}:{assets:PatentRow[];href:(id:string)=>string;densityKey:string;viewKey?:string}) {
 return <PatentResultTableClient key={JSON.stringify([densityKey,viewKey,assets.map(row=>row.id)])}
   rows={assets.map(asset=>({...asset,href:href(asset.id)}))} densityKey={densityKey}/>;
}
