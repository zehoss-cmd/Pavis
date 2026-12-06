import { OperationPicker } from '../../../../../src/app/account/organizations/[id]/audit/operation-picker';

export default function Page() {
 return <main><h1>감사 필터 테스트</h1><OperationPicker category="patent" selected="patent.asset.created" operations={[
  {action:'patent.asset.created',label:'등록',category:'patent'},
  {action:'patent.asset.updated',label:'수정',category:'patent'},
  {action:'product.update',label:'제품 수정',category:'product'},
 ]}/></main>;
}
