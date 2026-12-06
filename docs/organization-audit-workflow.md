# Organization audit workflow
- Filter existing organization operation events by type, account and Seoul calendar dates. Date boundaries include the selected end day, even when timestamps are stored in UTC.
- Browse beyond the newest results in either direction. The keyset includes the original PostgreSQL timestamp and event ID for deterministic ordering at equal times. Filters stay in the URL; filtering starts over at the latest matching event.
- Existing patents, patent families, portfolios and products have scoped related-record links when the action identifies that record. A deleted record or an event whose target is a join row never links to an unrelated record.
- Data still comes from the pre-existing admin-only organization audit table and its policies, not the record-level view activity log. No email notifications, additional collection, exports, or changes to authorization.

## Expanded review tools
- Quick Seoul-calendar 7/30-day ranges include today. Calendar jump opens a single selected day and keeps non-date filters. Organization admins can also filter by exact known operation and exact target UUID; this remains audit-event scope, not UUID discovery.
- A matching count excludes the pagination cursor and uses the same organization, action, actor, target and date filters. The visible row count is available even if a count request fails. Day boundaries are shown in Seoul time.
- Recognized actions link to the most precise supported tab or section. Record and recycle links open a clearly described new tab, preserving the originating filtered audit list and scroll position. Deleted-event guidance is based on the action, and the recycle link appears only when the same-org authorized recycle API lists the matching record as recoverable; an unavailable record is not automatically assumed deleted. No new logging, access, database migration, or cross-organization transfer.
