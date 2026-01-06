/**
 * LinkedIn Reporting API
 * For fetching ad analytics and performance metrics
 *
 * IMPORTANT: adAnalytics has no pagination and watch URL length limits
 * Must request specific fields and use query tunneling for large requests
 */

import { LinkedInClient } from './client';
import type { LinkedInAdAnalyticsResponse } from './types';

export interface AdAnalyticsRequest {
  /**
   * Date range for analytics
   * Format: YYYY-MM-DD
   */
  dateRange: {
    start: string;
    end: string;
  };

  /**
   * Time granularity: DAILY, MONTHLY, YEARLY, ALL
   */
  timeGranularity: 'DAILY' | 'MONTHLY' | 'YEARLY' | 'ALL';

  /**
   * Pivot dimensions (what to group by)
   * Examples: CAMPAIGN, CREATIVE, ACCOUNT
   */
  pivot: string[];

  /**
   * Specific campaigns, creatives, or accounts to fetch
   */
  campaigns?: string[]; // Campaign URNs
  creatives?: string[]; // Creative URNs
  accounts?: string[]; // Account URNs

  /**
   * Metrics to fetch
   * Common metrics: impressions, clicks, costInLocalCurrency,
   * externalWebsiteConversions, externalWebsitePostClickConversions
   */
  fields: string[];
}

export interface ParsedMetrics {
  impressions: number;
  clicks: number;
  spend: number;
  conversions: number;
  videoViews?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  ctr: number; // Click-through rate
  cpc: number; // Cost per click
  cpm: number; // Cost per mille (thousand impressions)
  cpa: number; // Cost per acquisition
}

/**
 * LinkedIn Reporting API Client
 */
export class LinkedInReportingClient {
  constructor(private client: LinkedInClient) {}

  /**
   * Get ad analytics
   * NOTE: No pagination support - must request specific fields
   */
  async getAdAnalytics(request: AdAnalyticsRequest): Promise<LinkedInAdAnalyticsResponse> {
    // Build query parameters
    const queryParams: Record<string, string> = {
      q: 'analytics',
      'dateRange.start.day': request.dateRange.start.split('-')[2],
      'dateRange.start.month': request.dateRange.start.split('-')[1],
      'dateRange.start.year': request.dateRange.start.split('-')[0],
      'dateRange.end.day': request.dateRange.end.split('-')[2],
      'dateRange.end.month': request.dateRange.end.split('-')[1],
      'dateRange.end.year': request.dateRange.end.split('-')[0],
      timeGranularity: request.timeGranularity,
      pivot: request.pivot.join(','),
      fields: request.fields.join(','),
    };

    // Add campaigns/creatives/accounts if specified
    if (request.campaigns && request.campaigns.length > 0) {
      queryParams.campaigns = `List(${request.campaigns.join(',')})`;
    }
    if (request.creatives && request.creatives.length > 0) {
      queryParams.creatives = `List(${request.creatives.join(',')})`;
    }
    if (request.accounts && request.accounts.length > 0) {
      queryParams.accounts = `List(${request.accounts.join(',')})`;
    }

    // Check URL length and warn (LinkedIn has URL length limits)
    const url = new URL('https://api.linkedin.com/rest/adAnalytics');
    Object.entries(queryParams).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });

    if (url.toString().length > 2000) {
      console.warn(
        'Warning: Analytics request URL is very long. Consider using query tunneling or reducing the number of entities.'
      );
    }

    return this.client.get<LinkedInAdAnalyticsResponse>('/rest/adAnalytics', queryParams);
  }

  /**
   * Get campaign analytics for a date range
   */
  async getCampaignAnalytics(
    campaignUrns: string[],
    dateRange: { start: string; end: string },
    timeGranularity: 'DAILY' | 'MONTHLY' | 'YEARLY' | 'ALL' = 'DAILY'
  ): Promise<LinkedInAdAnalyticsResponse> {
    return this.getAdAnalytics({
      dateRange,
      timeGranularity,
      pivot: ['CAMPAIGN'],
      campaigns: campaignUrns,
      fields: [
        'impressions',
        'clicks',
        'costInLocalCurrency',
        'externalWebsiteConversions',
        'externalWebsitePostClickConversions',
        'videoViews',
        'likes',
        'comments',
        'shares',
      ],
    });
  }

  /**
   * Get creative analytics for a date range
   */
  async getCreativeAnalytics(
    creativeUrns: string[],
    dateRange: { start: string; end: string },
    timeGranularity: 'DAILY' | 'MONTHLY' | 'YEARLY' | 'ALL' = 'DAILY'
  ): Promise<LinkedInAdAnalyticsResponse> {
    return this.getAdAnalytics({
      dateRange,
      timeGranularity,
      pivot: ['CREATIVE'],
      creatives: creativeUrns,
      fields: [
        'impressions',
        'clicks',
        'costInLocalCurrency',
        'externalWebsiteConversions',
        'videoViews',
        'likes',
        'comments',
        'shares',
      ],
    });
  }

  /**
   * Get account-level analytics
   */
  async getAccountAnalytics(
    accountUrns: string[],
    dateRange: { start: string; end: string },
    timeGranularity: 'DAILY' | 'MONTHLY' | 'YEARLY' | 'ALL' = 'DAILY'
  ): Promise<LinkedInAdAnalyticsResponse> {
    return this.getAdAnalytics({
      dateRange,
      timeGranularity,
      pivot: ['ACCOUNT'],
      accounts: accountUrns,
      fields: [
        'impressions',
        'clicks',
        'costInLocalCurrency',
        'externalWebsiteConversions',
        'externalWebsitePostClickConversions',
      ],
    });
  }

  /**
   * Parse analytics response into structured metrics
   */
  parseMetrics(response: LinkedInAdAnalyticsResponse): ParsedMetrics[] {
    return response.elements.map((element) => {
      const impressions = Number(element.impressions || 0);
      const clicks = Number(element.clicks || 0);
      const spend = Number(element.costInLocalCurrency || 0);
      const conversions = Number(
        element.externalWebsiteConversions ||
          element.externalWebsitePostClickConversions ||
          0
      );

      return {
        impressions,
        clicks,
        spend,
        conversions,
        videoViews: element.videoViews ? Number(element.videoViews) : undefined,
        likes: element.likes ? Number(element.likes) : undefined,
        comments: element.comments ? Number(element.comments) : undefined,
        shares: element.shares ? Number(element.shares) : undefined,
        ctr: impressions > 0 ? (clicks / impressions) * 100 : 0,
        cpc: clicks > 0 ? spend / clicks : 0,
        cpm: impressions > 0 ? (spend / impressions) * 1000 : 0,
        cpa: conversions > 0 ? spend / conversions : 0,
      };
    });
  }

  /**
   * Get last N days of campaign metrics
   */
  async getCampaignMetricsLastNDays(
    campaignUrns: string[],
    days: number
  ): Promise<{ campaign: string; date: string; metrics: ParsedMetrics }[]> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const formatDate = (date: Date): string => {
      return date.toISOString().split('T')[0];
    };

    const response = await this.getCampaignAnalytics(
      campaignUrns,
      {
        start: formatDate(startDate),
        end: formatDate(endDate),
      },
      'DAILY'
    );

    const results: { campaign: string; date: string; metrics: ParsedMetrics }[] = [];

    for (const element of response.elements) {
      // pivotValues contains [campaign, date] when pivoting by CAMPAIGN with DAILY granularity
      const campaign = element.pivotValues[0];
      const dateValue = element.pivotValues[1];

      const metrics = this.parseMetrics({ elements: [element] })[0];

      results.push({
        campaign,
        date: dateValue,
        metrics,
      });
    }

    return results;
  }

  /**
   * Batch fetch analytics with chunking to avoid URL length limits
   * Splits large requests into smaller chunks
   */
  async batchGetCampaignAnalytics(
    campaignUrns: string[],
    dateRange: { start: string; end: string },
    chunkSize: number = 10
  ): Promise<LinkedInAdAnalyticsResponse> {
    const chunks: string[][] = [];
    for (let i = 0; i < campaignUrns.length; i += chunkSize) {
      chunks.push(campaignUrns.slice(i, i + chunkSize));
    }

    const responses = await Promise.all(
      chunks.map((chunk) => this.getCampaignAnalytics(chunk, dateRange, 'DAILY'))
    );

    // Merge all responses
    const merged: LinkedInAdAnalyticsResponse = {
      elements: responses.flatMap((r) => r.elements),
    };

    return merged;
  }
}
