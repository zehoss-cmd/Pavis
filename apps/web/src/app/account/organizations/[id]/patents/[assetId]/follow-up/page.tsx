import { FollowupScreen } from '../../follow-up/screen';

export default async function Page({params,searchParams}:{params:Promise<{id:string;assetId:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const {id,assetId}=await params;
 return <FollowupScreen org={id} asset={assetId} query={await searchParams}/>;
}
