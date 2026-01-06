# Budget & performance guardrails

Hard stops (default OFF, user toggles ON):
- Pause campaign if spend_today > daily_budget * 1.2
- Pause campaign if spend_month_to_date > monthly_budget * 1.05

Soft alerts:
- CTR drop > 30% WoW
- CPC up > 25% WoW
- CPA up > 25% WoW
- No conversions after N clicks

Automation safety:
- All actions require explicit user enablement.
- Every automated pause/change writes an audit log and notifies the user.

