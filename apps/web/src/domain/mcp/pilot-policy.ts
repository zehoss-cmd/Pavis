/**
 * Offline PAVIS MCP pilot contract. No transport, token verification, storage, or
 * write execution is provided here. Never populate the trusted state from tool args.
 */
import { canPerformOrganizationAction, type OrganizationRole } from '../organizations/authorization.ts';

type Tool = 'patent.status_counts' | 'patent.title_change_propose' | 'patent.title_change_apply';
type Scope = 'pavis:patents:read' | 'pavis:patents:write';
type Identity = { accountId: string; organizationId: string; connectionId: string; scopes: readonly string[] };
type Membership = { accountId: string; organizationId: string; status: 'active' | 'inactive'; role: OrganizationRole };
type ToolGrant = {
 accountId: string; organizationId: string; connectionId: string; role: OrganizationRole;
 tool: Tool; status: 'enabled' | 'revoked'; revision: number;
};
export type LivePilotPolicy = {
 connection: { id: string; organizationId: string; status: 'enabled' | 'disabled' } | null;
 membership: Membership | null;
 grant: ToolGrant | null;
};

const registry = {
 'patent.status_counts': {scope:'pavis:patents:read', operation:'asset.read'},
 'patent.title_change_propose': {scope:'pavis:patents:write', operation:'asset.write'},
 'patent.title_change_apply': {scope:'pavis:patents:write', operation:'asset.write'},
} as const satisfies Record<Tool, {scope:Scope;operation:'asset.read'|'asset.write'}>;
function isKnownTool(tool: string): tool is Tool {
 return Object.prototype.hasOwnProperty.call(registry,tool);
}
function validRevision(n: number) {
 return Number.isSafeInteger(n) && n > 0;
}

export function authorizePilotTool(input: { tool: string; organizationId: string },
 identity: Identity | null, state: LivePilotPolicy):
 { allowed: true; grantRevision: number } | { allowed: false } {
 const denied = { allowed:false } as const;
 if (!identity || !isKnownTool(input.tool) || !input.organizationId || !identity.accountId ||
     !identity.connectionId || input.organizationId !== identity.organizationId) return denied;
 const { connection, membership, grant } = state;
 const rule = registry[input.tool];
 if (!connection || connection.status !== 'enabled' ||
     connection.id !== identity.connectionId || connection.organizationId !== identity.organizationId ||
     !membership || membership.accountId !== identity.accountId ||
     membership.organizationId !== identity.organizationId ||
     !canPerformOrganizationAction(membership.role,membership.status,rule.operation) ||
     !identity.scopes.includes(rule.scope) || !grant || grant.status !== 'enabled' ||
     grant.accountId !== identity.accountId || grant.organizationId !== identity.organizationId ||
     grant.connectionId !== identity.connectionId || grant.role !== membership.role ||
     grant.tool !== input.tool || !validRevision(grant.revision)) return denied;
 return { allowed:true, grantRevision:grant.revision };
}

/** Exact public shape for approved organization aggregates; never spread the source row. */
export function projectStatusCounts(raw: Record<string, unknown>) {
 const statuses = ['unknown','pending','granted','rejected','withdrawn','expired','lapsed','revoked'] as const;
 const results: { status: typeof statuses[number]; count: number }[] = [];
 for (const status of statuses) {
  const count = raw[status];
  if (typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0) return null;
  results.push({status,count});
 }
 return results;
}

export type StoredTitleReview = {
 reference: string; state: 'approved' | 'pending' | 'consumed' | 'cancelled';
 accountId: string; organizationId: string; connectionId: string;
 applyGrantRevision: number; proposalGrantRevision: number;
 assetId: string; expectedVersion: string; approvedTitle: string; expiresAtMs: number;
};

/**
 * Returns server-side intent, never a tool response. The future production writer must
 * re-read and lock policy, review and target; atomically consume the review and apply the
 * compare-and-swap change. Success here is not a write or proof of OAuth.
 */
export function evaluateConfirmedTitleChange(
 request: { organizationId: string; reviewReference: string },
 identity: Identity | null,
 live: { apply: LivePilotPolicy; proposal: LivePilotPolicy; review: StoredTitleReview | null;
  target: { assetId:string; organizationId:string; version:string; active:boolean } | null; nowMs:number },
): { allowed:true; intent:{ assetId:string; organizationId:string; expectedVersion:string; title:string } } | { allowed:false } {
 const denied = {allowed:false} as const;
 const apply = authorizePilotTool({tool:'patent.title_change_apply',organizationId:request.organizationId},identity,live.apply);
 const proposal = authorizePilotTool({tool:'patent.title_change_propose',organizationId:request.organizationId},identity,live.proposal);
 const {review,target} = live;
 if (!identity || !apply.allowed || !proposal.allowed || !review || review.state !== 'approved' ||
     !request.reviewReference || request.reviewReference !== review.reference ||
     review.accountId !== identity.accountId || review.organizationId !== identity.organizationId ||
     review.connectionId !== identity.connectionId || review.applyGrantRevision !== apply.grantRevision ||
     review.proposalGrantRevision !== proposal.grantRevision || !Number.isSafeInteger(live.nowMs) ||
     !Number.isSafeInteger(review.expiresAtMs) || live.nowMs < 0 || live.nowMs >= review.expiresAtMs ||
     !target || !target.active || !review.assetId || target.assetId !== review.assetId ||
     target.organizationId !== identity.organizationId || !review.expectedVersion ||
     target.version !== review.expectedVersion) return denied;
 const title = review.approvedTitle.trim();
 if (!title || Array.from(title).length > 300 || /[\p{Cc}\p{Cf}]/u.test(title)) return denied;
 return { allowed:true, intent:{assetId:review.assetId, organizationId:review.organizationId, expectedVersion:review.expectedVersion, title} };
}
