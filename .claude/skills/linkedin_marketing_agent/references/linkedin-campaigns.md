# LinkedIn Campaign Build Workflow (key endpoints seen in official docs)

## Required headers
- Linkedin-Version: YYYYMM
- X-Restli-Protocol-Version: 2.0.0
- Authorization: Bearer <token>

## Typical “build campaign” steps (Blueprint-first)
1) (Optional) Create Ad Account
   POST https://api.linkedin.com/rest/adAccounts

2) Create Campaign Group (optional)
   POST https://api.linkedin.com/rest/adAccounts/{adAccountID}/adCampaignGroups

3) Discover targeting facets
   GET  https://api.linkedin.com/rest/adTargetingFacets

4) Discover targeting entities for a facet
   GET  https://api.linkedin.com/rest/adTargetingEntities?q=adTargetingFacet&queryVersion=QUERY_USES_URNS&facet=urn:li:adTargetingFacet:<facetName>

5) Validate audience size (must be >= 300)
   GET  https://api.linkedin.com/rest/audienceCounts?q=targetingCriteria&...

6) Get bid/budget guidance
   GET  https://api.linkedin.com/rest/adBudgetPricing?account=urn:li:sponsoredAccount:<id>&q=criteria&...

7) Create campaign
   POST https://api.linkedin.com/rest/adAccounts/{adAccountID}/adCampaigns

## App behavior recommendations
- Cache facets/entities in Redis with a long TTL (e.g., 7–30 days).
- Always re-check audienceCounts after user edits.
- Keep a strict “Campaign Blueprint” JSON that you validate before executing.

