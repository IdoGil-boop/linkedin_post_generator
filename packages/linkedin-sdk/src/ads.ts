/**
 * LinkedIn Ads API
 * Implements campaign creation workflow per LinkedIn Marketing API docs
 */

import { LinkedInClient } from './client';
import type {
  LinkedInAdAccount,
  LinkedInCampaign,
  LinkedInCampaignGroup,
  LinkedInTargetingCriteria,
} from './types';

export interface CreateCampaignGroupRequest {
  account: string; // URN format: urn:li:sponsoredAccount:123
  name: string;
  status?: 'ACTIVE' | 'PAUSED' | 'ARCHIVED';
}

export interface CreateCampaignRequest {
  account: string; // URN format
  name: string;
  type: 'TEXT_AD' | 'SPONSORED_UPDATES' | 'SPONSORED_INMAILS' | 'DYNAMIC';
  objectiveType:
    | 'BRAND_AWARENESS'
    | 'WEBSITE_VISITS'
    | 'ENGAGEMENT'
    | 'VIDEO_VIEWS'
    | 'LEAD_GENERATION'
    | 'WEBSITE_CONVERSIONS'
    | 'JOB_APPLICANTS';
  costType: 'CPM' | 'CPC';
  status?: 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'CANCELED' | 'ARCHIVED';
  campaignGroup?: string; // URN format
  dailyBudget?: {
    amount: string;
    currencyCode: string;
  };
  totalBudget?: {
    amount: string;
    currencyCode: string;
  };
  unitCost?: {
    amount: string;
    currencyCode: string;
  };
  runSchedule?: {
    start: number; // Unix timestamp (milliseconds)
    end?: number;
  };
  targetingCriteria?: LinkedInTargetingCriteria;
}

export interface TargetingFacetsRequest {
  facets: string[]; // e.g., ["LOCATION", "INDUSTRY", "COMPANY_SIZE"]
  locale?: string;
}

export interface TargetingFacet {
  facet: string;
  displayName: string;
  facetUrns: string[];
}

export interface AudienceCountRequest {
  targetingCriteria: LinkedInTargetingCriteria;
}

export interface AudienceCountResponse {
  targetingCriteria: LinkedInTargetingCriteria;
  audienceSize: number;
}

export interface BidGuidanceRequest {
  account: string;
  campaignType: string;
  targetingCriteria?: LinkedInTargetingCriteria;
}

export interface BidGuidanceResponse {
  minBid: { amount: string; currencyCode: string };
  maxBid: { amount: string; currencyCode: string };
  suggestedBid: { amount: string; currencyCode: string };
}

/**
 * LinkedIn Ads API Client
 */
export class LinkedInAdsClient {
  constructor(private client: LinkedInClient) {}

  /**
   * Get ad accounts for the authenticated user
   */
  async getAdAccounts(params?: { start?: number; count?: number }): Promise<LinkedInAdAccount[]> {
    const response = await this.client.get<{ elements: LinkedInAdAccount[] }>(
      '/rest/adAccounts',
      params
    );
    return response.elements || [];
  }

  /**
   * Get a specific ad account by URN
   */
  async getAdAccount(accountUrn: string): Promise<LinkedInAdAccount> {
    const accountId = accountUrn.split(':').pop();
    return this.client.get<LinkedInAdAccount>(`/rest/adAccounts/${accountId}`);
  }

  /**
   * Create a campaign group (optional step before creating campaigns)
   */
  async createCampaignGroup(request: CreateCampaignGroupRequest): Promise<LinkedInCampaignGroup> {
    return this.client.post<LinkedInCampaignGroup>('/rest/adCampaignGroups', request);
  }

  /**
   * Create a campaign
   */
  async createCampaign(request: CreateCampaignRequest): Promise<LinkedInCampaign> {
    return this.client.post<LinkedInCampaign>('/rest/adCampaigns', request);
  }

  /**
   * Get campaigns for an ad account
   */
  async getCampaigns(
    accountUrn: string,
    params?: { start?: number; count?: number; status?: string }
  ): Promise<LinkedInCampaign[]> {
    const response = await this.client.get<{ elements: LinkedInCampaign[] }>(
      '/rest/adCampaigns',
      {
        account: accountUrn,
        ...params,
      }
    );
    return response.elements || [];
  }

  /**
   * Update campaign (e.g., pause, change budget)
   */
  async updateCampaign(campaignUrn: string, updates: Partial<CreateCampaignRequest>): Promise<LinkedInCampaign> {
    const campaignId = campaignUrn.split(':').pop();
    return this.client.patch<LinkedInCampaign>(`/rest/adCampaigns/${campaignId}`, updates);
  }

  /**
   * Pause a campaign
   */
  async pauseCampaign(campaignUrn: string): Promise<LinkedInCampaign> {
    return this.updateCampaign(campaignUrn, { status: 'PAUSED' });
  }

  /**
   * Get available targeting facets
   * These are the dimensions available for targeting (e.g., location, industry, job title)
   */
  async getTargetingFacets(request?: TargetingFacetsRequest): Promise<TargetingFacet[]> {
    const response = await this.client.get<{ elements: TargetingFacet[] }>(
      '/rest/adTargetingFacets',
      request as Record<string, string | number | boolean>
    );
    return response.elements || [];
  }

  /**
   * Search targeting entities (e.g., specific locations, companies)
   * This is used to find URNs for specific targeting values
   */
  async searchTargetingEntities(
    facet: string,
    query: string,
    params?: { start?: number; count?: number }
  ): Promise<unknown[]> {
    const response = await this.client.get<{ elements: unknown[] }>(
      '/rest/adTargetingEntities',
      {
        facet,
        query,
        ...params,
      }
    );
    return response.elements || [];
  }

  /**
   * Get audience size estimate for targeting criteria
   * LinkedIn requires at least 300 members in the audience
   */
  async getAudienceCount(request: AudienceCountRequest): Promise<AudienceCountResponse> {
    return this.client.post<AudienceCountResponse>('/rest/adTargetingAudienceCounts', request);
  }

  /**
   * Get bid guidance (min, max, suggested bid prices)
   */
  async getBidGuidance(request: BidGuidanceRequest): Promise<BidGuidanceResponse> {
    return this.client.post<BidGuidanceResponse>('/rest/adCampaignBidPricing', request);
  }

  /**
   * Validate targeting criteria
   * Returns validation errors if any
   */
  async validateTargeting(targetingCriteria: LinkedInTargetingCriteria): Promise<{ valid: boolean; errors?: string[] }> {
    try {
      const audienceCount = await this.getAudienceCount({ targetingCriteria });

      if (audienceCount.audienceSize < 300) {
        return {
          valid: false,
          errors: [`Audience size (${audienceCount.audienceSize}) is below minimum of 300`],
        };
      }

      return { valid: true };
    } catch (error) {
      return {
        valid: false,
        errors: [error instanceof Error ? error.message : 'Unknown validation error'],
      };
    }
  }
}
