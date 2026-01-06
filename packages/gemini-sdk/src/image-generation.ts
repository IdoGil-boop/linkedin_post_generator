/**
 * Gemini Nano Banana Image Generation
 * Uses gemini-2.5-flash-image and gemini-3-pro-image-preview
 * All generated images include SynthID watermarking
 */

import { GeminiClient } from './client';

export type NanoBananaModel = 'gemini-2.5-flash-image' | 'gemini-3-pro-image-preview';

export interface GenerateImageRequest {
  prompt: string;
  model?: NanoBananaModel;
  negativePrompt?: string;
  aspectRatio?: '1:1' | '16:9' | '9:16' | '4:3' | '3:4';
  numberOfImages?: number; // 1-4
  safetySettings?: {
    harmCategory: string;
    threshold: string;
  }[];
}

export interface GeneratedImage {
  imageData: string; // Base64 encoded image data
  mimeType: string;
  synthIdWatermark: boolean; // Always true for Nano Banana
  prompt: string;
  model: string;
}

/**
 * Gemini Image Generation Client (Nano Banana)
 */
export class GeminiImageGenerator {
  constructor(private client: GeminiClient) {}

  /**
   * Generate images using Nano Banana models
   * Returns base64-encoded image data with SynthID watermark
   */
  async generateImages(request: GenerateImageRequest): Promise<GeneratedImage[]> {
    const model = request.model || 'gemini-2.5-flash-image';
    const numberOfImages = request.numberOfImages || 1;

    if (numberOfImages < 1 || numberOfImages > 4) {
      throw new Error('numberOfImages must be between 1 and 4');
    }

    // Build prompt with optional negative prompt and aspect ratio
    let fullPrompt = request.prompt;

    if (request.negativePrompt) {
      fullPrompt += `\n\nNegative prompt: ${request.negativePrompt}`;
    }

    if (request.aspectRatio) {
      fullPrompt += `\n\nAspect ratio: ${request.aspectRatio}`;
    }

    // Generate images
    const geminiModel = this.client.getModel(model);

    const generationConfig: {
      responseMimeType?: string;
      candidateCount?: number;
      safetySettings?: { category: string; threshold: string }[];
    } = {};

    if (numberOfImages > 1) {
      generationConfig.candidateCount = numberOfImages;
    }

    if (request.safetySettings) {
      generationConfig.safetySettings = request.safetySettings.map((setting) => ({
        category: setting.harmCategory,
        threshold: setting.threshold,
      }));
    }

    const result = await geminiModel.generateContent({
      contents: [
        {
          role: 'user',
          parts: [{ text: fullPrompt }],
        },
      ],
      generationConfig,
    });

    const response = result.response;
    const candidates = response.candidates || [];

    const images: GeneratedImage[] = [];

    for (const candidate of candidates) {
      // Extract image data from the candidate
      // Note: The actual structure may vary based on Gemini's response format
      const parts = candidate.content.parts;

      for (const part of parts) {
        if ('inlineData' in part && part.inlineData) {
          images.push({
            imageData: part.inlineData.data,
            mimeType: part.inlineData.mimeType || 'image/png',
            synthIdWatermark: true, // All Nano Banana images have SynthID
            prompt: request.prompt,
            model,
          });
        }
      }
    }

    if (images.length === 0) {
      throw new Error('No images were generated');
    }

    return images;
  }

  /**
   * Generate a single image (simplified helper)
   */
  async generateImage(prompt: string, model?: NanoBananaModel): Promise<GeneratedImage> {
    const images = await this.generateImages({
      prompt,
      model,
      numberOfImages: 1,
    });

    return images[0];
  }

  /**
   * Generate multiple variations of an image
   */
  async generateVariations(
    prompt: string,
    count: number,
    model?: NanoBananaModel
  ): Promise<GeneratedImage[]> {
    if (count > 4) {
      // Generate in batches if more than 4
      const batches = Math.ceil(count / 4);
      const allImages: GeneratedImage[] = [];

      for (let i = 0; i < batches; i++) {
        const batchCount = Math.min(4, count - i * 4);
        const images = await this.generateImages({
          prompt,
          model,
          numberOfImages: batchCount,
        });
        allImages.push(...images);
      }

      return allImages;
    }

    return this.generateImages({
      prompt,
      model,
      numberOfImages: count,
    });
  }

  /**
   * Convert base64 image data to Buffer
   */
  imageDataToBuffer(imageData: string): Buffer {
    return Buffer.from(imageData, 'base64');
  }

  /**
   * Get estimated image size in bytes
   */
  getImageSize(imageData: string): number {
    return Buffer.from(imageData, 'base64').length;
  }
}
