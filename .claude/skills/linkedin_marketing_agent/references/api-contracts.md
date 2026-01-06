# API contracts (minimal)

POST /api/onboard/scan-site
  in: { siteUrl }
  out: { brandBriefId, extracted }

POST /api/campaigns/blueprints
  in: { objective, targeting, budget, schedule, brandBriefId }
  out: { blueprintId, blueprintJson }

POST /api/campaigns/execute
  in: { blueprintId }
  out: { executionId, status }

POST /api/content/generate
  in: { brandBriefId, objective, offer, audience, channels:["organic","ads"], count }
  out: { postDraftIds, imagePrompts }

POST /api/assets/generate-image
  in: { prompt, stylePresetId?, count }
  out: { assetIds }

POST /api/publish/schedule
  in: { postDraftId, runAt }
  out: { jobId }

GET /api/metrics/overview?range=30d
  out: { spend, impressions, clicks, ctr, cpc, cpa, bestCreatives[] }

