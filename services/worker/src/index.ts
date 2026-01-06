import "dotenv/config";
import { Worker } from "bullmq";
import Redis from "ioredis";
import { db } from "@linkedin-agent/db";
import {
  LinkedInClient,
  LinkedInPostsClient,
  LinkedInReportingClient,
} from "@linkedin-agent/linkedin-sdk";
import { decrypt } from "@linkedin-agent/encryption";

const connection = new Redis(process.env.REDIS_URL!, {
  maxRetriesPerRequest: null,
});

/**
 * Publish Post Job Processor
 * Publishes scheduled LinkedIn posts
 */
const publishPostProcessor = async (job: any) => {
  console.log(`[publish-post] Processing job ${job.id}`);

  const { draftId, workspaceId, userId } = job.data;

  try {
    // Get post draft
    const draft = await db.postDraft.findUnique({
      where: { id: draftId },
    });

    if (!draft) {
      throw new Error(`Draft ${draftId} not found`);
    }

    if (draft.status === "PUBLISHED") {
      console.log(`[publish-post] Draft ${draftId} already published`);
      return;
    }

    // Get LinkedIn connection
    const linkedInConnection = await db.linkedInConnection.findFirst({
      where: { workspaceId },
    });

    if (!linkedInConnection) {
      throw new Error(`LinkedIn not connected for workspace ${workspaceId}`);
    }

    // Check if token is expired
    if (linkedInConnection.expiresAt && linkedInConnection.expiresAt < new Date()) {
      throw new Error("LinkedIn access token expired - requires re-authorization");
    }

    // Decrypt access token
    const accessToken = decrypt(linkedInConnection.accessTokenEnc);

    // Initialize LinkedIn clients
    const client = new LinkedInClient({ accessToken });
    const postsClient = new LinkedInPostsClient(client);

    // Publish post
    const post = await postsClient.createTextPost(draft.authorUrn, draft.text);

    // Update draft status
    await db.postDraft.update({
      where: { id: draftId },
      data: {
        status: "PUBLISHED",
        publishedAt: new Date(),
        metadata: {
          ...(draft.metadata as any),
          postUrn: post.id,
          publishedBy: "worker",
        },
      },
    });

    // Update publish job
    await db.publishJob.updateMany({
      where: {
        workspaceId,
        type: "ORGANIC_POST",
        payloadJson: {
          path: ["draftId"],
          equals: draftId,
        },
      },
      data: {
        status: "COMPLETED",
        completedAt: new Date(),
      },
    });

    // Log audit event
    await db.auditLog.create({
      data: {
        workspaceId,
        userId,
        action: "POST_PUBLISHED",
        details: {
          draftId,
          postUrn: post.id,
        },
      },
    });

    console.log(`[publish-post] Successfully published draft ${draftId} as post ${post.id}`);
  } catch (error) {
    console.error(`[publish-post] Error processing job ${job.id}:`, error);

    // Update job with error
    await db.publishJob.updateMany({
      where: {
        workspaceId,
        type: "ORGANIC_POST",
        payloadJson: {
          path: ["draftId"],
          equals: draftId,
        },
      },
      data: {
        status: "FAILED",
        lastError: error instanceof Error ? error.message : "Unknown error",
        attempts: { increment: 1 },
      },
    });

    throw error; // Re-throw for BullMQ retry logic
  }
};

/**
 * Metrics Sync Job Processor
 * Fetches LinkedIn ad analytics and stores daily metrics
 */
const metricsSyncProcessor = async (job: any) => {
  console.log(`[metrics-sync] Processing job ${job.id}`);

  const { workspaceId, campaignUrns } = job.data;

  try {
    // Get LinkedIn connection
    const linkedInConnection = await db.linkedInConnection.findFirst({
      where: { workspaceId },
    });

    if (!linkedInConnection) {
      throw new Error(`LinkedIn not connected for workspace ${workspaceId}`);
    }

    // Check if token is expired
    if (linkedInConnection.expiresAt && linkedInConnection.expiresAt < new Date()) {
      throw new Error("LinkedIn access token expired - requires re-authorization");
    }

    // Decrypt access token
    const accessToken = decrypt(linkedInConnection.accessTokenEnc);

    // Initialize LinkedIn clients
    const client = new LinkedInClient({ accessToken });
    const reportingClient = new LinkedInReportingClient(client);

    // Fetch last 90 days of metrics
    const metrics = await reportingClient.getCampaignMetricsLastNDays(campaignUrns, 90);

    console.log(`[metrics-sync] Fetched ${metrics.length} metric records`);

    // Store metrics in database
    for (const metric of metrics) {
      await db.metricsDaily.upsert({
        where: {
          workspaceId_date_entityType_entityUrn: {
            workspaceId,
            date: new Date(metric.date),
            entityType: "CAMPAIGN",
            entityUrn: metric.campaign,
          },
        },
        update: {
          metricsJson: metric.metrics,
        },
        create: {
          workspaceId,
          date: new Date(metric.date),
          entityType: "CAMPAIGN",
          entityUrn: metric.campaign,
          metricsJson: metric.metrics,
        },
      });
    }

    // Check guardrails
    const today = new Date().toISOString().split("T")[0];
    const todayMetrics = metrics.filter((m) => m.date === today);

    for (const metric of todayMetrics) {
      // Example guardrail: pause campaign if daily spend > $1000
      if (metric.metrics.spend > 1000) {
        console.warn(
          `[metrics-sync] Campaign ${metric.campaign} exceeded spend threshold ($${metric.metrics.spend})`
        );
        // Here you would call LinkedIn API to pause the campaign
        // const adsClient = new LinkedInAdsClient(client);
        // await adsClient.pauseCampaign(metric.campaign);
      }

      // Example guardrail: alert if CPA spike > 50%
      // (Would require comparing with historical baseline)
    }

    console.log(`[metrics-sync] Successfully synced metrics for ${campaignUrns.length} campaigns`);
  } catch (error) {
    console.error(`[metrics-sync] Error processing job ${job.id}:`, error);
    throw error; // Re-throw for BullMQ retry logic
  }
};

// Create workers
const publishWorker = new Worker("publish-jobs", publishPostProcessor, {
  connection,
  concurrency: 5,
  limiter: {
    max: 10,
    duration: 60000, // 10 jobs per minute
  },
});

const metricsWorker = new Worker("metrics-jobs", metricsSyncProcessor, {
  connection,
  concurrency: 2,
  limiter: {
    max: 5,
    duration: 60000, // 5 jobs per minute (LinkedIn rate limits)
  },
});

// Worker event handlers
publishWorker.on("completed", (job) => {
  console.log(`✅ [publish-jobs] Job ${job.id} completed`);
});

publishWorker.on("failed", (job, err) => {
  console.error(`❌ [publish-jobs] Job ${job?.id} failed:`, err.message);
});

metricsWorker.on("completed", (job) => {
  console.log(`✅ [metrics-jobs] Job ${job.id} completed`);
});

metricsWorker.on("failed", (job, err) => {
  console.error(`❌ [metrics-jobs] Job ${job?.id} failed:`, err.message);
});

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("Shutting down workers...");
  await publishWorker.close();
  await metricsWorker.close();
  await connection.quit();
  process.exit(0);
});

console.log("✅ Workers started:");
console.log("   - publish-jobs (concurrency: 5)");
console.log("   - metrics-jobs (concurrency: 2)");
console.log("   - Redis: " + process.env.REDIS_URL);
