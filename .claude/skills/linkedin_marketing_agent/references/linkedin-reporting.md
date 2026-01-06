# LinkedIn Reporting (adAnalytics)

## Key behavior
- adAnalytics supports finder methods (analytics/statistics/etc).
- No pagination.
- Must specify metrics using `fields=...` or you get limited defaults.
- URLs can get very long; use query tunneling patterns if you hit URL length errors.

## Data model suggestion
Store daily facts:
- date, entity_urn (account/campaign/creative), pivot, metrics_json

## Guardrails
- Spend pacing alert: compare spend-to-date vs expected by day.
- Overspend: pause campaign via campaign update endpoint (if enabled).
- CPA spike: alert + optionally reduce bids (if supported for the campaign type).
