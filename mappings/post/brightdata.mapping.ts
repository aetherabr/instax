import type { ProviderMapping } from '../types';
import type { CanonicalPost } from '../canonical-schemas';

export const BRIGHTDATA_POST_MAPPING: ProviderMapping<CanonicalPost> = {
  providerId: 'brightdata-posts',
  providerName: 'Bright Data Posts Scraper',
  version: '1.0.0',
  extractionType: 'POST',
  description: 'Bright Data Instagram Post Scraper with 72h lookback window',
  
  responseExtractor: {
    dataPath: '.',
    fallbackPaths: ['posts', 'items', 'data'],
    isArray: true
  },
  
  fieldMappings: {
    source_post_id: {
      sourcePath: 'id',
      fallbackPaths: ['pk', 'code', 'shortcode'],
      transform: 'toString',
      required: true
    },
    media_type: {
      sourcePath: 'media_type',
      fallbackPaths: ['type'],
      transform: 'toNumber',
      defaultValue: 1
    },
    caption: {
      sourcePath: 'caption',
      fallbackPaths: ['caption_text', 'description', 'text'],
      transform: 'toString'
    },
    original_image_urls: {
      sourcePath: 'images',
      fallbackPaths: ['display_url', 'image_url', 'image_versions.items'],
      transform: 'passthrough'
    },
    original_video_url: {
      sourcePath: 'video_url',
      fallbackPaths: ['video_versions.0.url'],
      transform: 'toString'
    },
    original_thumbnail_url: {
      sourcePath: 'thumbnail_url',
      fallbackPaths: ['display_url', 'image_url'],
      transform: 'toString'
    },
    posted_at: {
      sourcePath: 'taken_at',
      fallbackPaths: ['timestamp', 'created_at'],
      transform: 'unixSecondsToIso'
    },
    likes_count: {
      sourcePath: 'like_count',
      fallbackPaths: ['likes_count', 'edge_liked_by.count'],
      transform: 'toNumber'
    },
    comments_count: {
      sourcePath: 'comment_count',
      fallbackPaths: ['comments_count', 'edge_media_to_comment.count'],
      transform: 'toNumber'
    },
    views_count: {
      sourcePath: 'view_count',
      fallbackPaths: ['views_count', 'video_view_count', 'play_count'],
      transform: 'toNumber'
    },
    location: {
      sourcePath: 'location.name',
      fallbackPaths: ['location_name', 'location.city', 'location'],
      transform: 'toString'
    },
    raw_data: {
      sourcePath: '.',
      transform: 'passthrough'
    }
  },
  
  documentation: {
    apiEndpoint: 'https://api.brightdata.com/datasets/v3/scrape?dataset_id=gd_lk5ns7kz21pck8jpis',
    fieldNotes: {
      source_post_id: 'Primary ID from id, fallback to pk, code, or shortcode',
      posted_at: 'Unix timestamp in seconds, converted to ISO string',
      location: 'Extracted from location object or direct string',
      original_image_urls: 'Array of image URLs for carousel posts'
    }
  }
};
