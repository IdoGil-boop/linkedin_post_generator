import { z } from 'zod';

export const MetricsOverviewRequestSchema = z.object({
  startDate: z.string().date(),
  endDate: z.string().date(),
  entityType: z.enum(['CAMPAIGN', 'CREATIVE', 'POST']).optional(),
  entityUrn: z.string().optional(),
});

export const MetricsDataSchema = z.object({
  impressions: z.number().default(0),
  clicks: z.number().default(0),
  spend: z.number().default(0),
  conversions: z.number().default(0),
  ctr: z.number().default(0), // Click-through rate
  cpc: z.number().default(0), // Cost per click
  cpa: z.number().default(0), // Cost per acquisition
  roas: z.number().default(0), // Return on ad spend
});

export const MetricsOverviewResponseSchema = z.object({
  summary: MetricsDataSchema,
  daily: z.array(
    z.object({
      date: z.string(),
      metrics: MetricsDataSchema,
    })
  ),
  byEntity: z.array(
    z.object({
      entityUrn: z.string(),
      entityType: z.string(),
      metrics: MetricsDataSchema,
    })
  ),
});

export type MetricsOverviewRequest = z.infer<typeof MetricsOverviewRequestSchema>;
export type MetricsData = z.infer<typeof MetricsDataSchema>;
export type MetricsOverviewResponse = z.infer<typeof MetricsOverviewResponseSchema>;
