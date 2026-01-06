/**
 * LinkedIn API Client
 * Implements required headers and retry logic per LinkedIn API requirements
 */

export interface LinkedInClientConfig {
  accessToken: string;
  apiVersion?: string; // Default: current YYYYMM format
  maxRetries?: number;
  retryDelay?: number; // milliseconds
}

export interface LinkedInApiError {
  status: number;
  code?: string;
  message: string;
  details?: unknown;
}

/**
 * Base LinkedIn API client with required headers
 * All LinkedIn API calls require:
 * - Authorization: Bearer {token}
 * - LinkedIn-Version: YYYYMM (for versioned endpoints)
 * - X-Restli-Protocol-Version: 2.0.0 (for REST.li endpoints)
 */
export class LinkedInClient {
  private readonly accessToken: string;
  private readonly apiVersion: string;
  private readonly baseUrl = 'https://api.linkedin.com';
  private readonly maxRetries: number;
  private readonly retryDelay: number;

  constructor(config: LinkedInClientConfig) {
    this.accessToken = config.accessToken;
    this.apiVersion = config.apiVersion || this.getCurrentVersion();
    this.maxRetries = config.maxRetries ?? 3;
    this.retryDelay = config.retryDelay ?? 1000;
  }

  /**
   * Get current LinkedIn API version in YYYYMM format
   */
  private getCurrentVersion(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${year}${month}`;
  }

  /**
   * Build headers required for LinkedIn API calls
   */
  private buildHeaders(additionalHeaders?: Record<string, string>): HeadersInit {
    return {
      'Authorization': `Bearer ${this.accessToken}`,
      'LinkedIn-Version': this.apiVersion,
      'X-Restli-Protocol-Version': '2.0.0',
      'Content-Type': 'application/json',
      ...additionalHeaders,
    };
  }

  /**
   * Check if error is retryable (5xx, rate limit, network errors)
   */
  private isRetryable(status: number): boolean {
    return status >= 500 || status === 429;
  }

  /**
   * Calculate exponential backoff delay
   */
  private getBackoffDelay(attempt: number, baseDelay: number): number {
    return baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
  }

  /**
   * Make HTTP request with retry logic
   */
  async request<T>(
    method: string,
    path: string,
    options?: {
      body?: unknown;
      headers?: Record<string, string>;
      queryParams?: Record<string, string | number | boolean>;
    }
  ): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`);

    // Add query parameters
    if (options?.queryParams) {
      Object.entries(options.queryParams).forEach(([key, value]) => {
        url.searchParams.append(key, String(value));
      });
    }

    let lastError: LinkedInApiError | null = null;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        const response = await fetch(url.toString(), {
          method,
          headers: this.buildHeaders(options?.headers),
          body: options?.body ? JSON.stringify(options.body) : undefined,
        });

        // Handle successful responses
        if (response.ok) {
          // Some endpoints return 204 No Content
          if (response.status === 204) {
            return {} as T;
          }
          return (await response.json()) as T;
        }

        // Parse error response
        let errorDetails: unknown;
        try {
          errorDetails = await response.json();
        } catch {
          errorDetails = await response.text();
        }

        lastError = {
          status: response.status,
          message: response.statusText,
          details: errorDetails,
        };

        // Retry logic
        if (this.isRetryable(response.status) && attempt < this.maxRetries) {
          const delay = this.getBackoffDelay(attempt, this.retryDelay);
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }

        // Non-retryable error or max retries reached
        throw new Error(
          `LinkedIn API error (${response.status}): ${JSON.stringify(errorDetails)}`
        );
      } catch (error) {
        // Network errors
        if (attempt < this.maxRetries) {
          const delay = this.getBackoffDelay(attempt, this.retryDelay);
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }

        if (error instanceof Error) {
          throw error;
        }

        throw new Error('Unknown error occurred');
      }
    }

    throw new Error(
      `Max retries (${this.maxRetries}) exceeded. Last error: ${lastError?.message}`
    );
  }

  /**
   * GET request
   */
  async get<T>(path: string, queryParams?: Record<string, string | number | boolean>): Promise<T> {
    return this.request<T>('GET', path, { queryParams });
  }

  /**
   * POST request
   */
  async post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('POST', path, { body });
  }

  /**
   * PUT request
   */
  async put<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('PUT', path, { body });
  }

  /**
   * PATCH request
   */
  async patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('PATCH', path, { body });
  }

  /**
   * DELETE request
   */
  async delete<T>(path: string): Promise<T> {
    return this.request<T>('DELETE', path);
  }
}
