import { z } from 'zod';

export const CampaignObjectiveSchema = z.enum([
  'BRAND_AWARENESS',
  'WEBSITE_VISITS',
  'ENGAGEMENT',
  'VIDEO_VIEWS',
  'LEAD_GENERATION',
  'WEBSITE_CONVERSIONS',
  'JOB_APPLICANTS',
]);

export const TargetingFacetSchema = z.object({
  type: z.string(), // e.g., "LOCATION", "COMPANY_SIZE", "INDUSTRY"
  values: z.array(z.string()), // URNs or IDs
});

export const BudgetConfigSchema = z.object({
  dailyBudget: z.number().positive().optional(),
  totalBudget: z.number().positive().optional(),
  bidAmount: z.number().positive().optional(),
  bidType: z.enum(['CPM', 'CPC']).default('CPM'),
});

export const CampaignBlueprintRequestSchema = z.object({
  objective: CampaignObjectiveSchema,
  targeting: z.array(TargetingFacetSchema),
  budget: BudgetConfigSchema,
  adAccountUrn: z.string(),
  campaignGroupUrn: z.string().optional(),
  name: z.string().min(1).max(255),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

export const ExecuteCampaignRequestSchema = z.object({
  blueprintId: z.string(),
  confirm: z.boolean(),
});

export type CampaignObjective = z.infer<typeof CampaignObjectiveSchema>;
export type TargetingFacet = z.infer<typeof TargetingFacetSchema>;
export type BudgetConfig = z.infer<typeof BudgetConfigSchema>;
export type CampaignBlueprintRequest = z.infer<typeof CampaignBlueprintRequestSchema>;
export type ExecuteCampaignRequest = z.infer<typeof ExecuteCampaignRequestSchema>;
