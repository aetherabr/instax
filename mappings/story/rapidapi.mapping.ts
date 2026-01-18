import type { ProviderMapping } from '../types';
import type { CanonicalStory } from '../canonical-schemas';

export const RAPIDAPI_STORY_MAPPING: ProviderMapping<CanonicalStory> = {
  providerId: 'rapidapi-instagram-scraper',
  providerName: 'RapidAPI Instagram Scraper',
  version: '1.0.0',
  extractionType: 'STORY',
  description: 'Maps RapidAPI Instagram Scraper API response to canonical story format',
  
  responseExtractor: {
    dataPath: 'data.items',
    fallbackPaths: ['stories', 'items', 'data'],
    isArray: true,
  },
  
  fieldMappings: {
    source_story_id: {
      sourcePath: 'id',
      fallbackPaths: ['pk'],
      transform: 'extractSourceId',
      required: true,
    },
    media_type: {
      sourcePath: 'media_type',
      transform: 'toNumber',
      defaultValue: null,
    },
    original_image_url: {
      sourcePath: 'image_url',
      fallbackPaths: ['image_versions.items.0.url', 'image_versions2.candidates.0.url'],
      transform: 'extractFirstImageUrl',
    },
    original_video_url: {
      sourcePath: 'video_url',
      fallbackPaths: ['video_versions.0.url'],
      transform: 'extractFirstVideoUrl',
    },
    original_thumbnail_url: {
      sourcePath: 'thumbnail_url',
      fallbackPaths: ['image_versions.items.1.url', 'image_versions.items.0.url'],
      transform: 'extractSecondImageUrl',
    },
    taken_at: {
      sourcePath: 'taken_at',
      fallbackPaths: ['taken_at_ts', 'device_timestamp'],
      transform: 'unixSecondsToIso',
    },
    expires_at: {
      sourcePath: 'expiring_at',
      transform: 'unixSecondsToIso',
    },
    code: {
      sourcePath: 'code',
      transform: 'toString',
    },
    taken_at_ts: {
      sourcePath: 'taken_at',
      fallbackPaths: ['taken_at_ts'],
      transform: 'toNumber',
    },
    is_paid_partnership: {
      sourcePath: 'is_paid_partnership',
      transform: 'toBoolean',
      defaultValue: false,
    },
    has_audio: {
      sourcePath: 'has_audio',
      transform: 'toBoolean',
    },
    audience: {
      sourcePath: 'audience',
      transform: 'toString',
    },
    accessibility_caption: {
      sourcePath: 'accessibility_caption',
      transform: 'toString',
    },
    video_duration: {
      sourcePath: 'video_duration',
      transform: 'toNumber',
    },
    imported_taken_at: {
      sourcePath: 'imported_taken_at',
      transform: 'unixSecondsToIso',
    },
    reel_mentions: {
      sourcePath: 'reel_mentions',
      transform: 'extractMentionUsers',
    },
    tagged_users: {
      sourcePath: 'tagged_users',
      transform: 'extractMentionUsers',
    },
    coauthor_producers: {
      sourcePath: 'coauthor_producers',
      transform: 'extractMentionUsers',
    },
    music_data: {
      sourcePath: 'story_music_stickers',
      transform: 'extractMusicData',
    },
    interactive_stickers: {
      sourcePath: '.',
      transform: 'extractInteractiveStickers',
    },
    discovery_stickers: {
      sourcePath: '.',
      transform: 'extractDiscoveryStickers',
    },
    commercial_data: {
      sourcePath: '.',
      transform: 'extractCommercialData',
    },
    raw_data: {
      sourcePath: '.',
      transform: 'passthrough',
    },
  },
  
  documentation: {
    apiEndpoint: 'https://instagram-scraper-api2.p.rapidapi.com/v1/stories',
    sampleResponseUrl: 'Configured in api_providers table',
    fieldNotes: {
      source_story_id: 'Primary identifier. Uses `id` field, falls back to `pk`',
      media_type: '1=image, 2=video',
      original_image_url: 'Extracted from image_versions.items[0].url or direct image_url',
      original_video_url: 'Extracted from video_versions[0].url or direct video_url',
      taken_at: 'Unix timestamp in seconds, converted to ISO string',
      expires_at: 'Instagram stories expire 24h after creation',
      code: 'Shortcode for public URL: instagram.com/stories/username/{code}',
      audience: 'Values: "besties", "close_friends", or null for public',
      music_data: 'Extracted from story_music_stickers array',
      interactive_stickers: 'Aggregated from story_polls, story_quizs, story_questions, story_countdowns, story_sliders',
      discovery_stickers: 'Aggregated from story_hashtags, story_locations, story_link_stickers',
      commercial_data: 'Aggregated from sponsor_tags, product_suggestions, story_cta, fundraiser_tag',
    },
  },
};
