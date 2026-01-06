# LinkedIn Marketing Agent - Production SaaS

A production-grade SaaS application that automates LinkedIn marketing campaigns with AI-powered content generation, "Nano Banana" image creation, and intelligent performance monitoring.

## 🎯 Features

- **🔗 LinkedIn Integration**: Full OAuth flow with campaign creation, organic posting, and metrics reporting
- **🎨 Nano Banana Image Generation**: AI-powered images using Gemini (`gemini-2.5-flash-image`, `gemini-3-pro-image-preview`) with SynthID watermarking
- **📝 AI Content Generation**: Automated LinkedIn posts and ad copy using Gemini LLMs
- **📊 Campaign Builder**: Step-by-step wizard for creating LinkedIn ad campaigns with targeting and budget optimization
- **📅 Content Scheduler**: Schedule organic posts and ad campaigns with intelligent queue management
- **📈 Analytics Dashboard**: Real-time performance metrics with guardrails for budget control
- **🏢 Multi-Tenant Architecture**: Workspace-based isolation with role-based access control
- **🔐 Enterprise Security**: Encrypted token storage, audit logging, and compliance-ready infrastructure

## 🏗️ Architecture

### Monorepo Structure

```
linkedin-marketing-agent/
├── apps/
│   └── web/                    # Next.js application (App Router)
├── packages/
│   ├── db/                     # Prisma schema + database client
│   ├── linkedin-sdk/           # LinkedIn API client (ads, posts, reporting)
│   ├── gemini-sdk/             # Gemini API client (image gen, content gen)
│   ├── shared/                 # Shared Zod schemas and types
│   └── encryption/             # AES-256-GCM encryption utilities
├── services/
│   └── worker/                 # BullMQ job processor (Redis-backed)
├── docker-compose.yml          # Local dev stack (Postgres, Redis, MinIO)
└── turbo.json                  # Turborepo configuration
```

### Tech Stack

- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Next.js API Routes, Auth.js (NextAuth)
- **Database**: PostgreSQL with Prisma ORM
- **Queue**: BullMQ with Redis
- **Storage**: S3-compatible (MinIO locally, R2/S3 in production)
- **AI/ML**: Gemini API (Google), OpenAI (optional)
- **Observability**: PostHog (optional), structured logging

## 🚀 Quick Start

### Prerequisites

- Node.js >= 20.0.0
- pnpm >= 9.0.0
- Docker and Docker Compose

### Local Development

#### **Automated Setup (Recommended)**

```bash
./start.sh
```

This script will:
- ✅ Check prerequisites (Node.js, pnpm, Docker)
- ✅ Install dependencies
- ✅ Generate secure secrets (NEXTAUTH_SECRET, ENCRYPTION_KEY)
- ✅ Start Docker containers (Postgres, Redis, MinIO)
- ✅ Initialize database with Prisma
- ✅ Start web app and worker in background
- ✅ Display all service URLs and logs

**To stop all services:**
```bash
./stop.sh
```

#### **Manual Setup**

1. **Clone and install dependencies**:
   ```bash
   git clone <repo-url>
   cd linkedin-marketing-agent
   pnpm install
   ```

2. **Start infrastructure services**:
   ```bash
   pnpm docker:up
   ```
   This starts PostgreSQL (5432), Redis (6379), and MinIO (9000/9001).

3. **Configure environment**:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your credentials:
   - `LINKEDIN_CLIENT_ID` + `LINKEDIN_CLIENT_SECRET` (from [LinkedIn Developer Portal](https://www.linkedin.com/developers/))
   - `GEMINI_API_KEY` (from [Google AI Studio](https://aistudio.google.com/))
   - `OPENAI_API_KEY` (optional, for content generation)
   - `NEXTAUTH_SECRET` (generate: `openssl rand -base64 32`)
   - `ENCRYPTION_KEY` (generate: `openssl rand -hex 32`)

4. **Initialize database**:
   ```bash
   pnpm db:generate    # Generate Prisma client
   pnpm db:push        # Push schema to database
   ```

5. **Start development servers**:
   ```bash
   pnpm dev
   ```
   - Web app: http://localhost:3000
   - MinIO console: http://localhost:9001 (credentials: `minio` / `minio123`)
   - Prisma Studio: `pnpm db:studio` → http://localhost:5555

6. **Start worker (in another terminal)**:
   ```bash
   pnpm worker:dev
   ```

## 📋 LinkedIn API Setup

### Required Scopes

Your LinkedIn app must request these OAuth scopes:

- `r_basicprofile` - Read basic profile
- `r_organization_social` - Read organization posts
- `w_organization_social` - Create organization posts
- `w_member_social` - Create member posts
- `rw_ads` - Create and manage ads
- `r_ads_reporting` - Read ad analytics

### 3-Legged OAuth Flow

LinkedIn requires **3-legged OAuth** for marketing use cases. The app implements:

1. User initiates LinkedIn connection
2. Redirect to LinkedIn authorization URL
3. User grants permissions
4. LinkedIn redirects to callback with authorization code
5. Exchange code for access token (60-day lifetime)
6. Store encrypted tokens in database

**Important**: Programmatic refresh tokens are limited to approved partners. The app gracefully handles re-authorization when tokens expire.

### API Version Headers

All LinkedIn API calls include required headers per LinkedIn's versioning policy:

```typescript
{
  "Authorization": "Bearer {access_token}",
  "LinkedIn-Version": "202501",        // YYYYMM format
  "X-Restli-Protocol-Version": "2.0.0"
}
```

For complete implementation details and remaining sections, see the full documentation in the repository.

## 📚 Package Documentation

### Core Packages

- **[@linkedin-agent/db](packages/db)**: Prisma schema with multi-tenant support
- **[@linkedin-agent/linkedin-sdk](packages/linkedin-sdk)**: Type-safe LinkedIn API client
- **[@linkedin-agent/gemini-sdk](packages/gemini-sdk)**: Nano Banana image generation
- **[@linkedin-agent/shared](packages/shared)**: Zod schemas for API validation
- **[@linkedin-agent/encryption](packages/encryption)**: AES-256-GCM token encryption

## 🔐 Security

All sensitive credentials encrypted at rest using AES-256-GCM with envelope encryption pattern. Production deployments should use KMS (AWS/GCP/Azure) for key management.

## 📄 License

MIT (c) 2025
