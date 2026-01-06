# Quick Start Guide

This guide will get you running locally in under 5 minutes.

## Prerequisites Installed?

- ✅ Node.js >= 20.0.0
- ✅ pnpm >= 9.0.0
- ✅ Docker Desktop

## Step 1: Install Dependencies

```bash
pnpm install
```

This installs all packages in the monorepo (web app, SDKs, worker).

## Step 2: Start Infrastructure

```bash
pnpm docker:up
```

This starts:
- PostgreSQL on port 5432
- Redis on port 6379
- MinIO on ports 9000 (API) and 9001 (Console)

## Step 3: Configure Environment

```bash
cp .env.example .env
```

**Generate required secrets:**

```bash
# Generate NEXTAUTH_SECRET
openssl rand -base64 32

# Generate ENCRYPTION_KEY
openssl rand -hex 32
```

**Edit `.env` and add:**
- `NEXTAUTH_SECRET` - Paste the base64 string from above
- `ENCRYPTION_KEY` - Paste the hex string from above
- `LINKEDIN_CLIENT_ID` - Get from [LinkedIn Developer Portal](https://www.linkedin.com/developers/apps)
- `LINKEDIN_CLIENT_SECRET` - From same LinkedIn app
- `GEMINI_API_KEY` - Get from [Google AI Studio](https://aistudio.google.com/apikey)

**Optional:**
- `OPENAI_API_KEY` - For alternative content generation

## Step 4: Initialize Database

```bash
pnpm db:generate    # Generate Prisma client
pnpm db:push        # Push schema to database (development)
```

For production migrations:
```bash
pnpm db:migrate
```

## Step 5: Start Development Servers

**Terminal 1 - Web App:**
```bash
pnpm dev
```
Opens on http://localhost:3000

**Terminal 2 - Worker:**
```bash
pnpm worker:dev
```
Processes background jobs (publish posts, sync metrics)

## Step 6: Verify Everything Works

1. **Check web app**: http://localhost:3000
2. **Check MinIO console**: http://localhost:9001 (login: `minio` / `minio123`)
3. **Check database**: `pnpm db:studio` → http://localhost:5555

## LinkedIn App Setup

1. Go to [LinkedIn Developer Portal](https://www.linkedin.com/developers/apps)
2. Create new app
3. Add these **OAuth 2.0 scopes**:
   - `r_basicprofile`
   - `r_organization_social`
   - `w_organization_social`
   - `w_member_social`
   - `rw_ads`
   - `r_ads_reporting`

4. Add **Redirect URL**: `http://localhost:3000/api/integrations/linkedin/callback`
5. Copy Client ID & Secret to `.env`

## Common Issues

### "ENCRYPTION_KEY not set"
Run: `openssl rand -hex 32` and add to `.env`

### "Database connection failed"
Check Docker is running: `docker ps | grep postgres`

### "Redis connection failed"
Check Docker is running: `docker ps | grep redis`

### Port already in use
Kill the process or change ports in `docker-compose.yml`

## What's Next?

1. **Create a workspace**: `/api/workspaces` (or use Prisma Studio)
2. **Connect LinkedIn**: Navigate to workspace → Integrations → Connect LinkedIn
3. **Generate content**: Use `/api/content/generate` with a brand brief
4. **Schedule posts**: Use `/api/publish/schedule`

## Architecture Overview

```
apps/web/           → Next.js app (runs on :3000)
├── src/app/api/    → API routes (OAuth, campaigns, content)
└── src/lib/        → Auth, queue, env config

packages/
├── db/             → Prisma schema & client
├── linkedin-sdk/   → LinkedIn API wrapper
├── gemini-sdk/     → Gemini AI wrapper
├── shared/         → Zod schemas
└── encryption/     → Token encryption

services/worker/    → BullMQ worker (background jobs)
```

## Available Scripts

```bash
pnpm dev            # Start web app
pnpm worker:dev     # Start worker
pnpm docker:up      # Start infrastructure
pnpm docker:down    # Stop infrastructure
pnpm db:studio      # Open Prisma Studio
pnpm db:generate    # Generate Prisma client
pnpm db:migrate     # Run migrations
pnpm build          # Build all packages
pnpm test           # Run tests
```

## Production Deployment

See [IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md) for:
- Vercel deployment
- KMS integration
- Security hardening
- Monitoring setup

---

**Need help?** Check [README.md](./README.md) or [PROJECT_STATUS.md](./PROJECT_STATUS.md)
