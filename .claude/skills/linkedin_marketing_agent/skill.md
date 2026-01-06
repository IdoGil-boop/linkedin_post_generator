---
name: LinkedIn Marketing Agent Builder
description: Build and operate a marketer-facing app that creates LinkedIn ad campaigns, generates posts + creatives, schedules publishing, and syncs performance metrics with budget guardrails.
---

# Skill: LinkedIn Marketing Agent Builder

## When to use
Use this skill when implementing any of:
- LinkedIn OAuth + token handling
- Creating ad campaigns (ad accounts, campaign groups, targeting, budget pricing, campaigns)
- Creating organic/sponsored posts
- Scheduling/publishing workflows
- Reporting/metrics sync and budget guardrails
- “Nano Banana” (Gemini) image generation integration

## Inputs you should ask the user (or expect as config)
- Client website URL + product/offer summary
- Targeting constraints (geo, seniority, titles, industries, company size, etc.)
- Objective (awareness, website visits, leads, etc.)
- Budget + schedule + optimization preference
- Brand voice/tone + forbidden claims/compliance constraints
- LinkedIn: org/page + ad account selection (from connected account)
- Gemini: API key (server-side)

## Output expectations
- Production-ready repo scaffolding (web + api + worker + db)
- A “Campaign Blueprint” JSON schema and execution pipeline
- A Content Studio with drafts + generated images + review/publish
- Metrics sync + dashboards + guardrails

## Hard requirements / platform constraints
- Use 3-legged LinkedIn OAuth for marketing use cases; validate scopes & roles.
- Include required LinkedIn versioning/protocol headers.
- Treat LinkedIn API access as gated; implement graceful degradation if ads endpoints are unavailable.
- Store secrets encrypted; never expose to the client.

## Implementation playbook (high-level)
1) Implement integrations (LinkedIn OAuth, Gemini API key storage).
2) Implement website ingestion -> editable Brand Brief.
3) Implement Blueprint-first campaign creation:
   - build JSON -> validate -> dry-run checks -> execute LinkedIn calls
4) Implement Content Studio:
   - LLM copy + Nano Banana images -> human review -> publish/schedule
5) Implement workers:
   - scheduled publishing
   - nightly metrics sync
   - guardrails + alerts
6) Implement observability + tests.

## References
- LinkedIn auth/token/scopes: `references/linkedin-auth.md`
- Campaign build workflow + endpoints: `references/linkedin-campaigns.md`
- Posts API: `references/linkedin-posts.md`
- Reporting: `references/linkedin-reporting.md`
- Nano Banana (Gemini image gen): `references/gemini-nano-banana.md`
- Data model: `references/data-model.md`
- API contracts: `references/api-contracts.md`
- Guardrails: `references/guardrails.md`
