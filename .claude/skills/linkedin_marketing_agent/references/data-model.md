# Data model starter (Prisma-first)

Core entities:
- Workspace (multi-tenant boundary)
- IntegrationConnection (LinkedIn, Gemini)
- BrandBrief (website ingestion output + user edits)
- CampaignBlueprint (JSON + validation status)
- CampaignExecution (LinkedIn URNs + status)
- PostDraft (copy variants + selected version)
- Asset (generated images)
- PublishJob (scheduled execution)
- MetricsDaily (facts table)

Principles:
- Everything important is an append-only event OR has an audit log row.
- Never store raw secrets unencrypted.

