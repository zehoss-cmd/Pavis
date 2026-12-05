import { statusLabels } from './form-data';

export function PatentStatus({value}:{value:string}) {
 return <span className="record-status" data-status={value}>{statusLabels[value]||'미확인'}</span>;
}
