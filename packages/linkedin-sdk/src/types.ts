/**
 * LinkedIn API types and interfaces
 */

export interface LinkedInAdAccount {
  id: string;
  name: string;
  type: string;
  status: string;
  currency?: string;
  reference: string;
  changeAuditStamps?: {
    created: { time: number };
    lastModified: { time: number };
  };
}

export interface LinkedInOrganization {
  id: string;
  localizedName: string;
  vanityName?: string;
  logoV2?: {
    original?: string;
  };
}

export interface LinkedInCampaignGroup {
  id: string;
  name: string;
  status: string;
  account: string;
  changeAuditStamps?: {
    created: { time: number };
    lastModified: { time: number };
  };
}

export interface LinkedInCampaign {
  id: string;
  name: string;
  type: string;
  status: string;
  account: string;
  campaignGroup?: string;
  objectiveType: string;
  costType: string;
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
    start: number;
    end?: number;
  };
  changeAuditStamps?: {
    created: { time: number };
    lastModified: { time: number };
  };
}

export interface LinkedInTargetingCriteria {
  include?: {
    and?: Array<{
      or: {
        [facetType: string]: string[];
      };
    }>;
  };
  exclude?: {
    or: {
      [facetType: string]: string[];
    };
  };
}

export interface LinkedInCreative {
  id: string;
  campaign: string;
  status: string;
  type: string;
  reference: string;
  changeAuditStamps?: {
    created: { time: number };
    lastModified: { time: number };
  };
}

export interface LinkedInPost {
  id: string;
  author: string;
  lifecycleState: string;
  visibility: string;
  publishedAt?: number;
  commentary?: string;
  content?: {
    media?: {
      id: string;
      title?: string;
    };
  };
}

export interface LinkedInAdAnalyticsResponse {
  elements: Array<{
    pivotValues: string[];
    [metric: string]: unknown;
  }>;
  paging?: {
    start: number;
    count: number;
    total: number;
  };
}
