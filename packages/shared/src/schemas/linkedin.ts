import { z } from 'zod';

/**
 * LinkedIn API response schemas
 */

export const LinkedInAdAccountSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  status: z.string(),
  currency: z.string().optional(),
  urn: z.string(),
});

export const LinkedInOrganizationSchema = z.object({
  id: z.string(),
  name: z.string(),
  vanityName: z.string().optional(),
  logoUrl: z.string().optional(),
  urn: z.string(),
});

export const LinkedInTargetingFacetResponseSchema = z.object({
  facet: z.string(),
  displayName: z.string(),
  facetValues: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      count: z.number().optional(),
    })
  ),
});

export const LinkedInAudienceSizeSchema = z.object({
  total: z.number(),
  targetingCriteria: z.record(z.unknown()),
});

export const LinkedInBidGuidanceSchema = z.object({
  minBid: z.number(),
  maxBid: z.number(),
  suggestedBid: z.number(),
  currency: z.string(),
});

export type LinkedInAdAccount = z.infer<typeof LinkedInAdAccountSchema>;
export type LinkedInOrganization = z.infer<typeof LinkedInOrganizationSchema>;
export type LinkedInTargetingFacetResponse = z.infer<typeof LinkedInTargetingFacetResponseSchema>;
export type LinkedInAudienceSize = z.infer<typeof LinkedInAudienceSizeSchema>;
export type LinkedInBidGuidance = z.infer<typeof LinkedInBidGuidanceSchema>;
