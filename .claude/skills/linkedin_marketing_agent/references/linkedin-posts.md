# LinkedIn Posts API (organic + sponsored posts)

## Notes
- Posts API replaces the older ugcPosts API.
- Supports various content types for organic/sponsored posts.

## Required headers
- Linkedin-Version: YYYYMM
- X-Restli-Protocol-Version: 2.0.0
- Authorization: Bearer <token>

## Permissions (pick minimum needed)
- w_organization_social for org posting
- w_member_social for member posting

## Implementation tips
- Store draft posts in DB with: author URN, commentary, content type, landing URL, hashtags.
- Publishing is a worker job: idempotent (dedupe by (workspace_id, draft_id)).
- Targeted organic posts also require audience size > 300 (validate before publish).

