import '../../../../../src/app/workspace-lightning.css';
import '../../../../../src/app/account/organizations/[id]/valuations/dcf/reference/reference.css';
import { ReferenceRfrForm } from '../../../../../src/app/account/organizations/[id]/valuations/dcf/reference/reference-rfr-form';

export default function Page(){
 return <div className="workspace"><div className="workspace-content"><main className="auth-page"><div className="auth-card patent-card reference-valuation"><h1>특허 로열티공제법 검토</h1><ReferenceRfrForm/></div></main></div></div>;
}
