import { Queue } from "bullmq";
import Redis from "ioredis";
import { env } from "./env";

const connection = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

export const publishQueue = new Queue("publish-jobs", { connection });
export const metricsQueue = new Queue("metrics-jobs", { connection });

export type PublishJobData = {
  workspaceId: string;
  draftId: string;
  userId: string;
};

export type MetricsJobData = {
  workspaceId: string;
  campaignUrns: string[];
};

export async function schedulePublishPost(data: PublishJobData, scheduledFor: Date) {
  return publishQueue.add("publish-post", data, {
    delay: scheduledFor.getTime() - Date.now(),
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 5000,
    },
  });
}

export async function scheduleMetricsSync(data: MetricsJobData) {
  return metricsQueue.add("sync-metrics", data, {
    repeat: {
      pattern: "0 0 * * *", // Daily at midnight
    },
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 10000,
    },
  });
}
