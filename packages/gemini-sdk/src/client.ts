/**
 * Gemini API Client
 */

import { GoogleGenerativeAI } from '@google/generative-ai';

export interface GeminiClientConfig {
  apiKey: string;
}

/**
 * Base Gemini API client
 */
export class GeminiClient {
  private genAI: GoogleGenerativeAI;

  constructor(config: GeminiClientConfig) {
    this.genAI = new GoogleGenerativeAI(config.apiKey);
  }

  /**
   * Get a generative model instance
   */
  getModel(modelName: string) {
    return this.genAI.getGenerativeModel({ model: modelName });
  }

  /**
   * Generate content with a model
   */
  async generateContent(modelName: string, prompt: string) {
    const model = this.getModel(modelName);
    const result = await model.generateContent(prompt);
    return result.response;
  }

  /**
   * Generate structured JSON output
   */
  async generateStructuredContent<T>(
    modelName: string,
    prompt: string,
    schema?: unknown
  ): Promise<T> {
    const model = this.getModel(modelName);

    const generationConfig: { responseMimeType: string; responseSchema?: unknown } = {
      responseMimeType: 'application/json',
    };

    if (schema) {
      generationConfig.responseSchema = schema;
    }

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig,
    });

    const responseText = result.response.text();
    return JSON.parse(responseText) as T;
  }
}
