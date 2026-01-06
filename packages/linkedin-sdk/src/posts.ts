/**
 * LinkedIn Posts API
 * For creating organic posts and managing sponsored content
 */

import { LinkedInClient } from './client';
import type { LinkedInPost } from './types';

export interface CreatePostRequest {
  author: string; // URN: urn:li:person:ABC or urn:li:organization:123
  commentary?: string; // Main text content
  visibility: 'PUBLIC' | 'CONNECTIONS' | 'LOGGED_IN' | 'CONTAINER';
  distribution?: {
    feedDistribution: 'MAIN_FEED' | 'NONE';
    targetEntities?: string[];
    thirdPartyDistributionChannels?: string[];
  };
  content?: {
    media?: {
      title?: string;
      id: string; // Asset URN
    };
    article?: {
      source: string; // URL
      title?: string;
      description?: string;
      thumbnail?: string; // Asset URN
    };
  };
  lifecycleState?: 'PUBLISHED' | 'DRAFT';
  isReshareDisabledByAuthor?: boolean;
}

export interface UpdatePostRequest {
  commentary?: string;
  visibility?: 'PUBLIC' | 'CONNECTIONS' | 'LOGGED_IN' | 'CONTAINER';
  lifecycleState?: 'PUBLISHED' | 'DRAFT' | 'DELETED';
}

export interface RegisterUploadRequest {
  owner: string; // Organization or person URN
  recipes?: string[];
  serviceRelationships?: Array<{
    relationshipType: 'OWNER';
    identifier: 'urn:li:userGeneratedContent';
  }>;
  supportedUploadMechanism?: string[];
}

export interface RegisterUploadResponse {
  value: {
    uploadMechanism: {
      'com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest': {
        uploadUrl: string;
        headers: Record<string, string>;
      };
    };
    asset: string; // Asset URN
    mediaArtifact: string;
  };
}

/**
 * LinkedIn Posts API Client
 */
export class LinkedInPostsClient {
  constructor(private client: LinkedInClient) {}

  /**
   * Create an organic post
   */
  async createPost(request: CreatePostRequest): Promise<LinkedInPost> {
    return this.client.post<LinkedInPost>('/rest/posts', request);
  }

  /**
   * Get a post by URN
   */
  async getPost(postUrn: string): Promise<LinkedInPost> {
    const postId = postUrn.split(':').pop();
    return this.client.get<LinkedInPost>(`/rest/posts/${postId}`);
  }

  /**
   * Update a post
   */
  async updatePost(postUrn: string, updates: UpdatePostRequest): Promise<LinkedInPost> {
    const postId = postUrn.split(':').pop();
    return this.client.patch<LinkedInPost>(`/rest/posts/${postId}`, updates);
  }

  /**
   * Delete a post
   */
  async deletePost(postUrn: string): Promise<void> {
    const postId = postUrn.split(':').pop();
    await this.client.delete<void>(`/rest/posts/${postId}`);
  }

  /**
   * Get posts by author
   */
  async getPostsByAuthor(
    authorUrn: string,
    params?: { start?: number; count?: number }
  ): Promise<LinkedInPost[]> {
    const response = await this.client.get<{ elements: LinkedInPost[] }>('/rest/posts', {
      author: authorUrn,
      ...params,
    });
    return response.elements || [];
  }

  /**
   * Register an upload for media (images/videos)
   * Step 1: Register the upload to get an upload URL
   */
  async registerUpload(request: RegisterUploadRequest): Promise<RegisterUploadResponse> {
    return this.client.post<RegisterUploadResponse>('/rest/images?action=initializeUpload', request);
  }

  /**
   * Upload media to LinkedIn
   * Step 2: Upload the binary data to the URL from registerUpload
   */
  async uploadMedia(uploadUrl: string, mediaData: Buffer, headers: Record<string, string>): Promise<void> {
    const response = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        ...headers,
        'Content-Type': 'application/octet-stream',
      },
      body: mediaData,
    });

    if (!response.ok) {
      throw new Error(`Media upload failed: ${response.statusText}`);
    }
  }

  /**
   * Complete media upload workflow
   * Helper that combines register + upload steps
   */
  async uploadMediaComplete(
    ownerUrn: string,
    mediaData: Buffer
  ): Promise<string> {
    // Step 1: Register upload
    const registration = await this.registerUpload({
      owner: ownerUrn,
      serviceRelationships: [
        {
          relationshipType: 'OWNER',
          identifier: 'urn:li:userGeneratedContent',
        },
      ],
    });

    // Step 2: Upload media
    const uploadInfo =
      registration.value.uploadMechanism['com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest'];
    await this.uploadMedia(uploadInfo.uploadUrl, mediaData, uploadInfo.headers);

    // Step 3: Return asset URN
    return registration.value.asset;
  }

  /**
   * Create a text-only post (simplified helper)
   */
  async createTextPost(authorUrn: string, text: string): Promise<LinkedInPost> {
    return this.createPost({
      author: authorUrn,
      commentary: text,
      visibility: 'PUBLIC',
      distribution: {
        feedDistribution: 'MAIN_FEED',
      },
      lifecycleState: 'PUBLISHED',
    });
  }

  /**
   * Create a post with an image (simplified helper)
   */
  async createImagePost(
    authorUrn: string,
    text: string,
    imageAssetUrn: string,
    imageTitle?: string
  ): Promise<LinkedInPost> {
    return this.createPost({
      author: authorUrn,
      commentary: text,
      visibility: 'PUBLIC',
      distribution: {
        feedDistribution: 'MAIN_FEED',
      },
      content: {
        media: {
          title: imageTitle,
          id: imageAssetUrn,
        },
      },
      lifecycleState: 'PUBLISHED',
    });
  }

  /**
   * Create a post with a link (simplified helper)
   */
  async createLinkPost(
    authorUrn: string,
    text: string,
    linkUrl: string,
    linkTitle?: string,
    linkDescription?: string
  ): Promise<LinkedInPost> {
    return this.createPost({
      author: authorUrn,
      commentary: text,
      visibility: 'PUBLIC',
      distribution: {
        feedDistribution: 'MAIN_FEED',
      },
      content: {
        article: {
          source: linkUrl,
          title: linkTitle,
          description: linkDescription,
        },
      },
      lifecycleState: 'PUBLISHED',
    });
  }
}
