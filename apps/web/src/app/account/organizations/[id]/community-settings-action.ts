'use server';

import {revalidatePath} from 'next/cache';
import {redirect,notFound} from 'next/navigation';
import {createClient} from '@/lib/supabase/server';
import {canPerformOrganizationAction} from '@/domain/organizations/authorization';

const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export async function setCommunityCompanyName(form:FormData) {
 const organization=form.get('organization');
 if(typeof organization!=='string'||!uuid.test(organization))notFound();
 const path='/account/organizations/'+organization;
 const response=(flag:string)=>path+'?'+flag+'=1#community-organization-settings';
 const mode=form.get('company_name');
 const supabase=await createClient();
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)redirect('/login');
 const {data:membership,error:memberError}=await supabase.from('organization_members')
  .select('role,status').eq('organization_id',organization).eq('user_id',user.id).maybeSingle();
 if(memberError||!canPerformOrganizationAction(membership?.role,membership?.status,'members.manage'))notFound();
 if(mode!=='allow'&&mode!=='disallow')redirect(response('community_error'));
 const {error,data}=await supabase.rpc('community_set_company_name',{p_organization_id:organization,p_allow:mode==='allow'});
 if(error||typeof data!=='boolean')redirect(response('community_error'));
 revalidatePath(path);
 revalidatePath('/account/community');
 redirect(response('community_saved'));
}
