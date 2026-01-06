# LinkedIn Auth & Access (implementation notes)

## OAuth
- Use 3-legged Authorization Code Flow for user/member authorization.
- Marketing use cases require member consent; request the minimum scopes needed.

## Common scopes (pick the minimum you need)
- rw_ads: manage/read ad accounts + campaigns (ads)
- r_ads_reporting: reporting access
- w_organization_social / r_organization_social: posting & reading for org pages
- w_member_social: post on behalf of a member

## Token lifecycle / UX
- Access tokens are typically valid ~60 days.
- Refresh tokens can be ~1 year when available.
- Programmatic refresh tokens are only enabled for some partners; always support re-auth flows.
- Build “token expiring soon” alerts + in-app reconnect CTA.

## Engineering checklist
- Encrypt tokens at rest.
- Store expires_at.
- Implement refresh-if-possible else reauth.
- Implement per-workspace integration records.

