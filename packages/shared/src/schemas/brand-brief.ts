import { z } from 'zod';

export const BrandBriefExtractedSchema = z.object({
  valueProp: z.string().optional(),
  audience: z.array(z.string()).optional(),
  tone: z.string().optional(),
  differentiators: z.array(z.string()).optional(),
  ctas: z.array(z.string()).optional(),
  keyOffers: z.array(z.string()).optional(),
  industry: z.string().optional(),
  productCategories: z.array(z.string()).optional(),
});

export const ScanSiteRequestSchema = z.object({
  siteUrl: z.string().url(),
  maxPages: z.number().min(1).max(20).default(5),
});

export const ScanSiteResponseSchema = z.object({
  brandBriefId: z.string(),
  extractedData: BrandBriefExtractedSchema,
});

export type BrandBriefExtracted = z.infer<typeof BrandBriefExtractedSchema>;
export type ScanSiteRequest = z.infer<typeof ScanSiteRequestSchema>;
export type ScanSiteResponse = z.infer<typeof ScanSiteResponseSchema>;
