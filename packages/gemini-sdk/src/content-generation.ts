/**
 * Gemini Content Generation
 * For generating LinkedIn posts, ad copy, and marketing content
 */

import { GeminiClient } from './client';

export interface ContentGenerationRequest {
  prompt: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  systemInstruction?: string;
}

export interface LinkedInPostGenerationRequest {
  brandBrief: {
    valueProp?: string;
    audience?: string[];
    tone?: string;
    differentiators?: string[];
    ctas?: string[];
  };
  contentType: 'ORGANIC_POST' | 'AD_COPY';
  topic?: string;
  keywords?: string[];
  tone?: 'PROFESSIONAL' | 'CASUAL' | 'INSPIRATIONAL' | 'EDUCATIONAL';
  maxLength?: number;
  count?: number;
}

export interface GeneratedPost {
  text: string;
  hashtags?: string[];
  cta?: string;
  imagePrompt?: string; // Suggested image generation prompt
}

/**
 * Gemini Content Generation Client
 */
export class GeminiContentGenerator {
  private readonly defaultModel = 'gemini-2.0-flash-exp';

  constructor(private client: GeminiClient) {}

  /**
   * Generate text content
   */
  async generateContent(request: ContentGenerationRequest): Promise<string> {
    const model = request.model || this.defaultModel;
    const response = await this.client.generateContent(model, request.prompt);
    return response.text();
  }

  /**
   * Generate LinkedIn posts based on brand brief
   */
  async generateLinkedInPosts(
    request: LinkedInPostGenerationRequest
  ): Promise<GeneratedPost[]> {
    const count = request.count || 3;

    const prompt = this.buildLinkedInPostPrompt(request);

    const schema = {
      type: 'object',
      properties: {
        posts: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              text: { type: 'string' },
              hashtags: { type: 'array', items: { type: 'string' } },
              cta: { type: 'string' },
              imagePrompt: { type: 'string' },
            },
            required: ['text'],
          },
        },
      },
      required: ['posts'],
    };

    const result = await this.client.generateStructuredContent<{ posts: GeneratedPost[] }>(
      this.defaultModel,
      prompt,
      schema
    );

    return result.posts.slice(0, count);
  }

  /**
   * Build prompt for LinkedIn post generation
   */
  private buildLinkedInPostPrompt(request: LinkedInPostGenerationRequest): string {
    const { brandBrief, contentType, topic, keywords, tone, maxLength, count } = request;

    let prompt = `You are an expert LinkedIn marketing content creator.

Generate ${count || 3} ${contentType === 'ORGANIC_POST' ? 'organic LinkedIn posts' : 'LinkedIn ad copy variations'}.

Brand Information:
`;

    if (brandBrief.valueProp) {
      prompt += `- Value Proposition: ${brandBrief.valueProp}\n`;
    }

    if (brandBrief.audience && brandBrief.audience.length > 0) {
      prompt += `- Target Audience: ${brandBrief.audience.join(', ')}\n`;
    }

    if (brandBrief.tone) {
      prompt += `- Brand Tone: ${brandBrief.tone}\n`;
    }

    if (brandBrief.differentiators && brandBrief.differentiators.length > 0) {
      prompt += `- Key Differentiators: ${brandBrief.differentiators.join(', ')}\n`;
    }

    if (brandBrief.ctas && brandBrief.ctas.length > 0) {
      prompt += `- Suggested CTAs: ${brandBrief.ctas.join(', ')}\n`;
    }

    if (topic) {
      prompt += `\nTopic: ${topic}\n`;
    }

    if (keywords && keywords.length > 0) {
      prompt += `\nKeywords to include: ${keywords.join(', ')}\n`;
    }

    if (tone) {
      prompt += `\nDesired tone: ${tone}\n`;
    }

    if (maxLength) {
      prompt += `\nMaximum length: ${maxLength} characters\n`;
    }

    prompt += `
Requirements:
- Create engaging, professional content that resonates with the target audience
- Include relevant hashtags (3-5 per post)
- Suggest a clear call-to-action
- Provide an image generation prompt that complements the post
- Follow LinkedIn best practices
- Make each variation unique and compelling
${contentType === 'AD_COPY' ? '- Focus on conversion and driving action' : '- Focus on value and engagement'}

Return the posts in the specified JSON format.
`;

    return prompt;
  }

  /**
   * Generate ad copy variations
   */
  async generateAdCopy(
    brandBrief: LinkedInPostGenerationRequest['brandBrief'],
    objective: string,
    count: number = 3
  ): Promise<GeneratedPost[]> {
    return this.generateLinkedInPosts({
      brandBrief,
      contentType: 'AD_COPY',
      topic: objective,
      count,
    });
  }

  /**
   * Generate image prompts for existing posts
   */
  async generateImagePrompts(postTexts: string[]): Promise<string[]> {
    const prompt = `Generate creative, professional image generation prompts for the following LinkedIn posts.
Each prompt should describe a high-quality, professional image that complements the post content.

Posts:
${postTexts.map((text, i) => `${i + 1}. ${text}`).join('\n\n')}

Return a JSON array of image prompts (one per post).`;

    const schema = {
      type: 'object',
      properties: {
        prompts: {
          type: 'array',
          items: { type: 'string' },
        },
      },
      required: ['prompts'],
    };

    const result = await this.client.generateStructuredContent<{ prompts: string[] }>(
      this.defaultModel,
      prompt,
      schema
    );

    return result.prompts;
  }

  /**
   * Refine/improve existing content
   */
  async refineContent(
    content: string,
    instructions: string
  ): Promise<string> {
    const prompt = `Refine the following content based on these instructions:

Instructions: ${instructions}

Original content:
${content}

Return only the refined content, without any explanations.`;

    return this.generateContent({
      prompt,
      temperature: 0.7,
    });
  }
}
