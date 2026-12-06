'use server';
import { patentAccess } from '@/lib/patents/access';
import { lookupGoogle } from '@/lib/patent-providers/google';
import { lookupKipris } from '@/lib/patent-providers/kipris';
import type { LookupState } from '@/lib/patent-providers/types';
import { normalizeExternalNumber } from './lookup-input';

export async function lookupPatent(_previous:LookupState,form:FormData):Promise<LookupState> {
 const org=String(form.get('organization')||''),provider=String(form.get('provider')||'');
 const {canWrite}=await patentAccess(org);if(!canWrite)return {error:'provider',result:null};
 if(provider!=='kipris'&&provider!=='google')return {error:'invalid',result:null};
 const number=normalizeExternalNumber(provider,String(form.get('number')||''));
 if(!number)return {error:'invalid',result:null};
 if(provider==='kipris'){
  const key=process.env.KIPRIS_API_KEY;if(!key)return {error:'unconfigured',result:null};
  try{const result=await lookupKipris(number,key);return result?{error:null,result}:{error:'provider',result:null};}
  catch{return {error:'network',result:null};}
 }
 const project=process.env.GOOGLE_PATENTS_PROJECT_ID,credentials=process.env.GOOGLE_PATENTS_SERVICE_ACCOUNT_JSON;
 if(!project||!credentials)return {error:'unconfigured',result:null};
 try{const result=await lookupGoogle(number,project,credentials);return result?{error:null,result}:{error:'provider',result:null};}
 catch{return {error:'network',result:null};}
}
