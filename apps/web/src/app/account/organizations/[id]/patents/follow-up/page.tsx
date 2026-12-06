import { FollowupScreen } from './screen';

export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
 return <FollowupScreen org={(await params).id} query={await searchParams}/>;
}
