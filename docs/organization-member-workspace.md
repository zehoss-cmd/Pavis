# Organization member and invitation workspace: AS-IS → TO-BE

| AS-IS friction | Implemented here | Follow-up ideas, not implemented |
|---|---|---|
| Finding a particular account in the organization member list requires scanning every edit row. | Local literal email search, combined role and state filters, and visible-result counts. | Quick view for recently joined members; sort by joined date; save personal filter presets inside each organization. |
| Role forms allow unchanged saves and do not show what a change will do. | Current state and exact staged Role/State difference; unchanged saves disabled; confirmation before change; guidance when the loaded list shows one active administrator. | Review multiple proposed changes together; role capability examples; explain state changes in a non-sensitive note. |
| Old, completed, and actionable invitations are mixed together. | Search by invitation email and filter by approved lifecycle labels, with counts explicitly scoped to the existing latest 100 records. | Page over older authorized history; date range; invite-role filter. |
| The invitation list leaves expiry unclear and offers immediate cancellation. | Seoul expiry time, remaining time and 24-hour cue for pending invitations, plus explicit confirmation before cancellation. | Calendar view of upcoming expiry; in-app reminder preference; renewal review for an expired invitation. |

Existing role checks, RPCs, server last-admin validation, invitation cancellation behavior, and non-automatic mail handling are unchanged. Filters stay in the browser's component state and are not copied into the URL or a shared store. Display expiry reflects authorization data and time at the latest page load, while the existing server is authoritative at mutation time.
