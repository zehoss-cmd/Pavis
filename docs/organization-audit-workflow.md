# Organization audit workflow
- Filter existing organization operation events by type, account and Seoul calendar dates. Date boundaries include the selected end day, even when timestamps are stored in UTC.
- Browse beyond the newest results in either direction. The keyset includes the original PostgreSQL timestamp and event ID for deterministic ordering at equal times. Filters stay in the URL; filtering starts over at the latest matching event.
- Existing patents, patent families, portfolios and products have scoped related-record links when the action identifies that record. A deleted record or an event whose target is a join row never links to an unrelated record.
- Data still comes from the pre-existing admin-only organization audit table and its policies, not the record-level view activity log. No email notifications, additional collection, exports, or changes to authorization.
