export const workspaceRoleNames: Record<string,string> = {
 admin:'관리자',ip_manager:'IP 관리자',analyst:'평가 담당자',licensing_manager:'라이선싱 담당자',viewer:'조회자',
};

export type WorkspaceStartOrg={id:string;name:string;role:string|null;canWrite:boolean};
export type WorkspaceInvite={id:string;organization_name:string;role:string;expires_at:string};

export function workspaceOrganizationId(value:unknown) {
 return typeof value==='string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value) ? value : null;
}

export function findWorkspaceHandoff(organizations:readonly WorkspaceStartOrg[],created:unknown,joined:unknown) {
 const id=workspaceOrganizationId(created)??workspaceOrganizationId(joined);
 return id ? organizations.find(org=>org.id===id)??null : null;
}
