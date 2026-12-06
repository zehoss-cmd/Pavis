'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { workspaceOrganizationId } from '@/domain/workspace/first-work';
import type { OrganizationCreateResponse } from './organization-create';
import { createClient } from '@/lib/supabase/server';

export async function createOrganization(_previous:OrganizationCreateResponse,form:FormData):Promise<OrganizationCreateResponse> {
  const name = String(form.get('name') || '').trim();
  if (name.length < 1 || name.length > 120) return {error:'공백을 제외한 조직 이름을 1~120자로 입력하세요.'};
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect('/login');
  const { data, error } = await supabase.rpc('create_organization', { org_name: name });
  if (error) return {error:'조직을 만들지 못했습니다. 입력한 이름을 확인하고 다시 시도해 주세요.'};
  revalidatePath('/account','layout');
  redirect('/account?created='+(workspaceOrganizationId(data)??'1'));
}

export async function acceptInvitation(form: FormData) {
  const invitation = String(form.get('invitation') || '');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(invitation)) redirect('/account?invite_error=1');
  const supabase = await createClient();
  const {data:{user},error:authError} = await supabase.auth.getUser();
  if (authError || !user) redirect('/login');
  const {data,error} = await supabase.rpc('accept_organization_invitation',{p_invite:invitation});
  if (error) redirect('/account?invite_error=1');
  revalidatePath('/account','layout');
  redirect('/account?joined='+(workspaceOrganizationId(data)??'1'));
}

export async function restoreOrganization(form: FormData) {
  const id = String(form.get('record') || '');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) redirect('/account?restore_error=1');
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect('/login');
  const { error } = await supabase.rpc('restore_deleted_organization', { p_id: id });
  if (error) redirect('/account?restore_error=1');
  revalidatePath('/account','layout');
  redirect('/account?restored=1');
}
