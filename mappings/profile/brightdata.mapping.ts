import type { ProviderMapping } from '../types';
import type { CanonicalProfile } from '../canonical-schemas';

export const BRIGHTDATA_PROFILE_MAPPING: ProviderMapping<CanonicalProfile> = {
  providerId: 'brightdata-instagram-scraper',
  providerName: 'Bright Data Instagram Profile Scraper',
  version: '1.0.0',
  extractionType: 'PROFILE',
  description: 'Maps Bright Data API response to canonical profile format',
  
  responseExtractor: {
    dataPath: '.',
    fallbackPaths: ['data', 'results'],
    isArray: true,
  },
  
  fieldMappings: {
    instagram_id: {
      sourcePath: 'id',
      fallbackPaths: ['pk', 'user_id'],
      transform: 'toString',
    },
    facebook_id: {
      sourcePath: 'fbid',
      fallbackPaths: ['facebook_id'],
      transform: 'toString',
    },
    username: {
      sourcePath: 'username',
      fallbackPaths: ['account'],
      transform: 'toString',
    },
    full_name: {
      sourcePath: 'full_name',
      fallbackPaths: ['name'],
      transform: 'toString',
    },
    bio: {
      sourcePath: 'biography',
      fallbackPaths: ['bio'],
      transform: 'toString',
    },
    profile_pic_url: {
      sourcePath: 'profile_pic_url_hd',
      fallbackPaths: ['profile_pic_url', 'profile_image', 'avatar_url'],
      transform: 'toString',
    },
    external_url: {
      sourcePath: 'external_url',
      fallbackPaths: ['website', 'url'],
      transform: 'toString',
    },
    followers_count: {
      sourcePath: 'followers',
      fallbackPaths: ['follower_count', 'followers_count', 'edge_followed_by.count'],
      transform: 'toNumber',
    },
    following_count: {
      sourcePath: 'following',
      fallbackPaths: ['following_count', 'edge_follow.count'],
      transform: 'toNumber',
    },
    posts_count: {
      sourcePath: 'posts_count',
      fallbackPaths: ['media_count', 'edge_owner_to_timeline_media.count'],
      transform: 'toNumber',
    },
    engagement_rate: {
      sourcePath: 'avg_engagement',
      fallbackPaths: ['engagement_rate'],
      transform: 'toNumber',
    },
    is_verified: {
      sourcePath: 'is_verified',
      transform: 'toBoolean',
      defaultValue: false,
    },
    is_private: {
      sourcePath: 'is_private',
      transform: 'toBoolean',
      defaultValue: false,
    },
    is_business_account: {
      sourcePath: 'is_business_account',
      fallbackPaths: ['is_professional_account'],
      transform: 'toBoolean',
      defaultValue: false,
    },
    category_name: {
      sourcePath: 'category_name',
      fallbackPaths: ['category', 'business_category_name'],
      transform: 'toString',
    },
  },
  
  documentation: {
    apiEndpoint: 'https://api.brightdata.com/datasets/v3/trigger',
    sampleResponseUrl: 'Dataset ID: gd_l1vikfch901nx3by4',
    fieldNotes: {
      instagram_id: 'Primary Instagram user ID. Uses `id` or `pk` field',
      facebook_id: 'Linked Facebook ID (fbid)',
      profile_pic_url: 'Prefers HD version (profile_pic_url_hd), falls back to standard',
      followers_count: 'May be in `followers`, `follower_count`, or GraphQL format',
      following_count: 'May be in `following`, `following_count`, or GraphQL format',
      posts_count: 'May be in `posts_count`, `media_count`, or GraphQL format',
      engagement_rate: 'Average engagement percentage (avg_engagement)',
      is_business_account: 'True if business or professional account',
    },
  },
};
