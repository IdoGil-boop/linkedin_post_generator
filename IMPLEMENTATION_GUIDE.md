# LinkedIn Marketing Agent - Implementation Guide

This document provides implementation patterns and Next steps for completing the production SaaS application.

## ✅ Completed Components

### Infrastructure & Core Packages ✓

- **Monorepo Setup**: Turborepo with pnpm workspaces
- **Database**: Prisma schema with multi-tenant architecture, encrypted tokens, audit logging
- **LinkedIn SDK**: Complete implementation with ads, posts, and reporting modules
- **Gemini SDK**: Nano Banana image generation + content creation
- **Shared Schemas**: Zod validation for all API boundaries
- **Encryption**: AES-256-GCM for secure credential storage
- **Docker Compose**: Local dev environment (Postgres, Redis, MinIO)

## 🚧 Next Steps: Web Application

### 1. Next.js App Setup

Create `apps/web` with App Router:

```bash
cd apps
npx create-next-app@latest web \
  --typescript \
  --tailwind \
  --app \
  --src-dir \
  --import-alias "@/*"
```

Install dependencies:

```bash
cd web
pnpm add next-auth@beta @auth/prisma-adapter
pnpm add @linkedin-agent/db @linkedin-agent/shared @linkedin-agent/encryption
pnpm add @linkedin-agent/linkedin-sdk @linkedin-agent/gemini-sdk
pnpm add zod @t3-oss/env-nextjs
pnpm add -D @types/node
```

### 2. Auth.js Configuration

Create `apps/web/src/lib/auth.ts`:

```typescript
import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@linkedin-agent/db";

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: PrismaAdapter(db),
  providers: [
    // Email provider or OAuth providers for app login
    // NOT LinkedIn OAuth (that's for LinkedIn API access)
  ],
  session: { strategy: "database" },
  callbacks: {
    session: async ({ session, user }) => {
      session.user.id = user.id;
      return session;
    },
  },
});
```

### 3. LinkedIn OAuth Flow

#### `/api/integrations/linkedin/start` - Initiate OAuth

```typescript
// apps/web/src/app/api/integrations/linkedin/start/route.ts
import { auth } from "@/lib/auth";
import { db } from "@linkedin-agent/db";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { workspaceId } = await req.json();

  // Verify user has access to workspace
  const membership = await db.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: session.user.id } },
  });

  if (!membership) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  // Build LinkedIn OAuth URL
  const params = new URLSearchParams({
    response_type: "code",
    client_id: process.env.LINKEDIN_CLIENT_ID!,
    redirect_uri: `${process.env.NEXTAUTH_URL}/api/integrations/linkedin/callback`,
    scope: "r_basicprofile r_organization_social w_organization_social w_member_social rw_ads r_ads_reporting",
    state: JSON.stringify({ workspaceId, userId: session.user.id }),
  });

  return Response.json({
    authUrl: `https://www.linkedin.com/oauth/v2/authorization?${params}`,
  });
}
```

#### `/api/integrations/linkedin/callback` - OAuth Callback

```typescript
// apps/web/src/app/api/integrations/linkedin/callback/route.ts
import { auth } from "@/lib/auth";
import { db } from "@linkedin-agent/db";
import { encrypt } from "@linkedin-agent/encryption";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (!code || !state) {
    return Response.redirect(`${process.env.NEXTAUTH_URL}/error?message=oauth_failed`);
  }

  const { workspaceId, userId } = JSON.parse(state);

  // Exchange code for access token
  const tokenResponse = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      client_id: process.env.LINKEDIN_CLIENT_ID!,
      client_secret: process.env.LINKEDIN_CLIENT_SECRET!,
      redirect_uri: `${process.env.NEXTAUTH_URL}/api/integrations/linkedin/callback`,
    }),
  });

  const tokens = await tokenResponse.json();

  if (!tokens.access_token) {
    return Response.redirect(`${process.env.NEXTAUTH_URL}/error?message=token_exchange_failed`);
  }

  // Get LinkedIn member profile
  const profileResponse = await fetch("https://api.linkedin.com/v2/userinfo", {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  const profile = await profileResponse.json();

  // Store encrypted tokens
  await db.linkedInConnection.upsert({
    where: {
      workspaceId_memberUrn: {
        workspaceId,
        memberUrn: `urn:li:person:${profile.sub}`,
      },
    },
    update: {
      accessTokenEnc: encrypt(tokens.access_token),
      expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
      scopes: tokens.scope?.split(" ") || [],
      metadata: { profile },
    },
    create: {
      workspaceId,
      memberUrn: `urn:li:person:${profile.sub}`,
      accessTokenEnc: encrypt(tokens.access_token),
      expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
      scopes: tokens.scope?.split(" ") || [],
      metadata: { profile },
    },
  });

  // Log audit event
  await db.auditLog.create({
    data: {
      workspaceId,
      userId,
      action: "LINKEDIN_CONNECTED",
      details: { memberUrn: `urn:li:person:${profile.sub}` },
    },
  });

  return Response.redirect(`${process.env.NEXTAUTH_URL}/workspace/${workspaceId}/integrations`);
}
```

### 4. Campaign Blueprint API

```typescript
// apps/web/src/app/api/campaigns/blueprints/route.ts
import { auth } from "@/lib/auth";
import { db } from "@linkedin-agent/db";
import { CampaignBlueprintRequestSchema } from "@linkedin-agent/shared";
import { LinkedInClient, LinkedInAdsClient } from "@linkedin-agent/linkedin-sdk";
import { decrypt } from "@linkedin-agent/encryption";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { workspaceId, ...request } = CampaignBlueprintRequestSchema.parse(body);

  // Get LinkedIn connection for workspace
  const connection = await db.linkedInConnection.findFirst({
    where: { workspaceId },
  });

  if (!connection) {
    return Response.json({ error: "LinkedIn not connected" }, { status: 400 });
  }

  // Decrypt access token
  const accessToken = decrypt(connection.accessTokenEnc);

  // Initialize LinkedIn clients
  const linkedInClient = new LinkedInClient({ accessToken });
  const adsClient = new LinkedInAdsClient(linkedInClient);

  // Validate targeting
  const validation = await adsClient.validateTargeting({
    include: {
      and: request.targeting.map(facet => ({
        or: { [facet.type]: facet.values },
      })),
    },
  });

  if (!validation.valid) {
    return Response.json({ error: "Invalid targeting", details: validation.errors }, { status: 400 });
  }

  // Get bid guidance
  const bidGuidance = await adsClient.getBidGuidance({
    account: request.adAccountUrn,
    campaignType: request.objective,
    targetingCriteria: {
      include: {
        and: request.targeting.map(facet => ({
          or: { [facet.type]: facet.values },
        })),
      },
    },
  });

  // Create blueprint
  const blueprint = await db.campaignBlueprint.create({
    data: {
      workspaceId,
      objective: request.objective,
      targetingJson: request.targeting,
      budgetJson: request.budget,
      blueprintJson: {
        ...request,
        bidGuidance,
        validation,
      },
      status: "REVIEW",
    },
  });

  return Response.json({ blueprint });
}
```

### 5. Content Generation API

```typescript
// apps/web/src/app/api/content/generate/route.ts
import { GeminiClient, GeminiContentGenerator } from "@linkedin-agent/gemini-sdk";
import { GenerateContentRequestSchema } from "@linkedin-agent/shared";
import { db } from "@linkedin-agent/db";

export async function POST(req: Request) {
  const body = await req.json();
  const request = GenerateContentRequestSchema.parse(body);

  // Get brand brief
  const brandBrief = await db.brandBrief.findUnique({
    where: { id: request.brandBriefId },
  });

  if (!brandBrief) {
    return Response.json({ error: "Brand brief not found" }, { status: 404 });
  }

  // Get Gemini connection
  const geminiConnection = await db.geminiConnection.findUnique({
    where: { workspaceId: brandBrief.workspaceId },
  });

  if (!geminiConnection) {
    // Fall back to server-side API key
    if (!process.env.GEMINI_API_KEY) {
      return Response.json({ error: "Gemini not configured" }, { status: 400 });
    }
  }

  const apiKey = geminiConnection
    ? decrypt(geminiConnection.apiKeyEnc)
    : process.env.GEMINI_API_KEY!;

  const client = new GeminiClient({ apiKey });
  const contentGen = new GeminiContentGenerator(client);

  // Generate posts
  const posts = await contentGen.generateLinkedInPosts({
    brandBrief: brandBrief.extractedJson as any,
    contentType: request.contentType,
    tone: request.tone,
    keywords: request.keywords,
    maxLength: request.maxLength,
    count: request.count,
  });

  return Response.json({ posts });
}
```

## 🔧 Worker Service Implementation

### Setup BullMQ Worker

Create `services/worker/package.json`:

```json
{
  "name": "@linkedin-agent/worker",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js"
  },
  "dependencies": {
    "@linkedin-agent/db": "workspace:*",
    "@linkedin-agent/linkedin-sdk": "workspace:*",
    "@linkedin-agent/shared": "workspace:*",
    "@linkedin-agent/encryption": "workspace:*",
    "bullmq": "^5.34.0",
    "ioredis": "^5.4.1"
  },
  "devDependencies": {
    "tsx": "^4.19.2",
    "typescript": "^5.7.2"
  }
}
```

Create `services/worker/src/index.ts`:

```typescript
import { Worker, Queue } from 'bullmq';
import Redis from 'ioredis';
import { db } from '@linkedin-agent/db';
import { LinkedInClient, LinkedInPostsClient } from '@linkedin-agent/linkedin-sdk';
import { decrypt } from '@linkedin-agent/encryption';

const connection = new Redis(process.env.REDIS_URL!);

// Define job processors
const publishPostProcessor = async (job: any) => {
  const { draftId, workspaceId } = job.data;

  const draft = await db.postDraft.findUnique({ where: { id: draftId } });
  if (!draft) throw new Error('Draft not found');

  const linkedInConnection = await db.linkedInConnection.findFirst({
    where: { workspaceId },
  });
  if (!linkedInConnection) throw new Error('LinkedIn not connected');

  const accessToken = decrypt(linkedInConnection.accessTokenEnc);
  const client = new LinkedInClient({ accessToken });
  const postsClient = new LinkedInPostsClient(client);

  const post = await postsClient.createTextPost(draft.authorUrn, draft.text);

  await db.postDraft.update({
    where: { id: draftId },
    data: { status: 'PUBLISHED', publishedAt: new Date(), metadata: { post } },
  });

  await db.auditLog.create({
    data: {
      workspaceId,
      userId: '', // Should track from job context
      action: 'POST_PUBLISHED',
      details: { draftId, postUrn: post.id },
    },
  });
};

const metricsSyncProcessor = async (job: any) => {
  const { workspaceId, campaignUrns } = job.data;

  const linkedInConnection = await db.linkedInConnection.findFirst({
    where: { workspaceId },
  });
  if (!linkedInConnection) throw new Error('LinkedIn not connected');

  const accessToken = decrypt(linkedInConnection.accessTokenEnc);
  const client = new LinkedInClient({ accessToken });
  const reportingClient = new LinkedInReportingClient(client);

  const metrics = await reportingClient.getCampaignMetricsLastNDays(campaignUrns, 90);

  for (const metric of metrics) {
    await db.metricsDaily.upsert({
      where: {
        workspaceId_date_entityType_entityUrn: {
          workspaceId,
          date: new Date(metric.date),
          entityType: 'CAMPAIGN',
          entityUrn: metric.campaign,
        },
      },
      update: { metricsJson: metric.metrics },
      create: {
        workspaceId,
        date: new Date(metric.date),
        entityType: 'CAMPAIGN',
        entityUrn: metric.campaign,
        metricsJson: metric.metrics,
      },
    });
  }

  // Check guardrails
  for (const metric of metrics) {
    if (metric.metrics.spend > 1000) { // Example threshold
      // Pause campaign logic here
    }
  }
};

// Create workers
const publishWorker = new Worker('publish-jobs', publishPostProcessor, { connection });
const metricsWorker = new Worker('metrics-jobs', metricsSyncProcessor, { connection });

console.log('✅ Workers started');
```

## 🎨 Frontend Components (shadcn/ui)

Use the frontend-design skill to generate production-grade UI components:

```bash
# Example command after setting up Next.js app
/frontend-design
```

Key pages to implement:
1. **Dashboard** (`/workspace/[id]`) - Overview with metrics
2. **Integrations** (`/workspace/[id]/integrations`) - Connect LinkedIn/Gemini
3. **Campaign Wizard** (`/workspace/[id]/campaigns/new`) - Multi-step form
4. **Content Studio** (`/workspace/[id]/content`) - Post generator + scheduler
5. **Analytics** (`/workspace/[id]/analytics`) - Charts + performance data

## 📦 Deployment Checklist

### Environment Variables (Production)

- **KMS Integration**: Replace `ENCRYPTION_KEY` with KMS-managed keys
- **Managed Database**: Vercel Postgres, Neon, or AWS RDS
- **Managed Redis**: Upstash, Redis Cloud
- **Object Storage**: Vercel Blob, Cloudflare R2, AWS S3
- **Secrets Management**: Vercel Environment Variables, AWS Secrets Manager

### Performance Optimizations

- Enable Next.js caching strategies
- Use ISR (Incremental Static Regeneration) for analytics pages
- Implement React Server Components for data fetching
- Add rate limiting middleware
- Enable Vercel Edge Functions for OAuth callbacks

### Monitoring

- Set up PostHog for analytics
- Add Sentry for error tracking
- Implement structured logging (Winston/Pino)
- Create alerts for:
  - OAuth token expiration
  - Campaign overspend
  - API rate limits hit

## 🔒 Production Security Hardening

1. **Rotate encryption keys** using KMS with versioning
2. **Implement CSP headers** in `next.config.js`
3. **Add rate limiting** per workspace (not just per IP)
4. **Enable HTTPS-only** cookies for Auth.js
5. **Audit log retention** policy (90 days GDPR compliance)
6. **Two-factor authentication** for workspace owners
7. **IP allowlisting** for admin actions

## 📚 Additional Resources

- **Next.js App Router**: https://nextjs.org/docs/app
- **Auth.js v5**: https://authjs.dev/
- **shadcn/ui**: https://ui.shadcn.com/
- **BullMQ**: https://docs.bullmq.io/
- **Prisma Best Practices**: https://www.prisma.io/docs/guides/performance-and-optimization

---

This implementation guide provides the patterns and structure needed to complete the production SaaS. The foundation is solid—now it's a matter of implementing each API endpoint and UI component following these established patterns.
