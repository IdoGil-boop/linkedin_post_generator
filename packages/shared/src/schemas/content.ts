import { z } from 'zod';

export const GenerateContentRequestSchema = z.object({
  brandBriefId: z.string(),
  contentType: z.enum(['ORGANIC_POST', 'AD_COPY']),
  count: z.number().min(1).max(10).default(3),
  tone: z.enum(['PROFESSIONAL', 'CASUAL', 'INSPIRATIONAL', 'EDUCATIONAL']).optional(),
  keywords: z.array(z.string()).optional(),
  maxLength: z.number().positive().optional(),
});

export const GenerateImageRequestSchema = z.object({
  prompt: z.string().min(1).max(2000),
  model: z.enum(['gemini-2.5-flash-image', 'gemini-3-pro-image-preview']).default('gemini-2.5-flash-image'),
  width: z.number().positive().optional(),
  height: z.number().positive().optional(),
  count: z.number().min(1).max(5).default(1),
});

export const PostDraftSchema = z.object({
  text: z.string().min(1).max(3000),
  landingUrl: z.string().url().optional(),
  hashtags: z.array(z.string()).optional(),
  imageUrls: z.array(z.string()).optional(),
});

export const SchedulePostRequestSchema = z.object({
  authorUrn: z.string(),
  draft: PostDraftSchema,
  scheduledFor: z.string().datetime(),
});

export const PublishPostRequestSchema = z.object({
  authorUrn: z.string(),
  draft: PostDraftSchema,
});

export type GenerateContentRequest = z.infer<typeof GenerateContentRequestSchema>;
export type GenerateImageRequest = z.infer<typeof GenerateImageRequestSchema>;
export type PostDraft = z.infer<typeof PostDraftSchema>;
export type SchedulePostRequest = z.infer<typeof SchedulePostRequestSchema>;
export type PublishPostRequest = z.infer<typeof PublishPostRequestSchema>;
