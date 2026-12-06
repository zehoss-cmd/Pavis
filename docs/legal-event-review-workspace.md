# Legal-event review workspace: AS-IS → TO-BE

| AS-IS problem | Implemented for this PR | Optional follow-up ideas, not built |
|---|---|---|
| Status is filterable, but a long history cannot be narrowed to the period of interest. | Inclusive event-date window, with exact day validation and filtering before pagination. | Quick current quarter/last year; separate verification-date window; save frequent date filters per organization and account. |
| Legal chronology always starts from the newest record, and edit actions only preserve status/page. | Stable newest/oldest review order; date, order and status carry through pages and saves; out-of-range pages give a safe return. | Jump to a selected year/month; next/previous event review from a row; exact safe permalink to a chosen event. |
| Reviewing the current list in a spreadsheet requires manual copying, risking free-text disclosure. | Current-page CSV with event date, historical status, and verification date only; no identifiers, source, or note. | Preview a larger filtered export before download; separate printable summary; compare two downloaded summaries locally. |

The current patent’s state is not recalculated by any of these changes. No migration, role, collection, or sharing policy changes are made.
