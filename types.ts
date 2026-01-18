export type ContentType = 'STORY' | 'POST';

export interface Profile {
  id: string;
  username: string;
  fullName: string;
  avatarUrl: string;
  status: 'ACTIVE' | 'PAUSED' | 'ERROR';
  frequency: number; // times per day
  lastScraped: string;
  categories: ContentType[];
  totalMedia: number;
  bio?: string;
  externalLink?: string;
  instagramId?: string;
  facebookId?: string;
  addedDate?: string;
  isVerified?: boolean;
  isPrivate?: boolean;
  storiesItems?: number;
  postsItems?: number;
  successRate?: number;
  monitoringDays?: number;
  createdAt?: string;
  followersCount?: number | null;
  followingCount?: number | null;
  postsCount?: number | null;
  engagementRate?: number | null;
}

export interface ExtractionLog {
  id: string;
  date: string;
  dateLabel: string | null;
  time: string;
  type: 'STORY' | 'POST';
  items: number;
  status: 'SUCCESS' | 'FALLBACK' | 'FAILED';
}

export type ApiCategory = 'STORY' | 'POST' | 'PROFILE';

export interface ApiConfig {
  id: string;
  name: string;
  category: ApiCategory;
  endpoint: string;
  priority: number;
  status: 'ONLINE' | 'OFFLINE' | 'DEGRADED';
  successRate: number;
  totalRequests: number;
  isFallback: boolean;
}

export interface StorageConfig {
  provider: 'R2' | 'AWS' | 'MINIO';
  endpoint: string;
  bucket: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicUrl: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  profile: string;
  action: string;
  status: 'SUCCESS' | 'FAILURE' | 'FALLBACK';
  details: string;
}

export type ViewState = 'DASHBOARD' | 'PROFILES' | 'PROFILE_DETAIL' | 'SETTINGS' | 'CONTENT' | 'ADD_PROFILE';

// Database Types (match Supabase tables)

export type ProfileStatus = 'ACTIVE' | 'PAUSED' | 'ERROR';
export type FrequencyLevel = 'HIGH' | 'MEDIUM' | 'LOW';
export type ExtractionType = 'STORY' | 'POST' | 'PROFILE';
export type ExtractionStatus = 'pending' | 'success' | 'fallback' | 'failed';

export interface DbProfile {
  id: string;
  username: string;
  status: ProfileStatus;
  content_formats: string[];
  frequency_stories: FrequencyLevel;
  frequency_posts: FrequencyLevel;
  frequency_profile: FrequencyLevel;
  instagram_id: string | null;
  facebook_id: string | null;
  full_name: string | null;
  bio: string | null;
  profile_pic_url: string | null;
  external_url: string | null;
  followers_count: number | null;
  following_count: number | null;
  posts_count: number | null;
  engagement_rate: number | null;
  is_verified: boolean;
  is_private: boolean;
  created_at: string;
  updated_at: string;
  last_synced_at: string | null;
  last_story_synced_at: string | null;
  last_posts_synced_at: string | null;
  last_story_extraction_started_at: string | null;
  last_post_extraction_started_at: string | null;
}

export interface DbExtractionLog {
  id: string;
  profile_id: string;
  extraction_date: string;
  extraction_time: string;
  extraction_type: ExtractionType | string;
  items_count: number;
  storage_path: string | null;
  status: ExtractionStatus;
  api_provider: string | null;
  error_message: string | null;
  created_at: string;
}

export interface DbApiProvider {
  id: string;
  name: string;
  category: ApiCategory;
  priority: number;
  endpoint: string;
  api_key_env: string | null;
  api_key: string | null;
  rate_limit: number | null;
  success_rate: number;
  total_requests: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type ExtractionJobStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface DbExtractionJob {
  id: string;
  profile_id: string;
  provider_id: string | null;
  snapshot_id: string | null;
  status: ExtractionJobStatus;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
}

// Story types

// JSONB block types for structured sticker data
export interface MusicData {
  sticker_id?: string;
  music_asset_info?: {
    audio_id?: string;
    title?: string;
    display_artist?: string;
    artist_id?: string;
    ig_username?: string;
    duration_in_ms?: number;
    is_explicit?: boolean;
    cover_artwork_uri?: string;
  };
  attribution?: string;
  start_time_ms?: number;
  end_time_ms?: number;
}

export interface InteractiveStickers {
  polls?: Array<Record<string, unknown>>;
  quizs?: Array<Record<string, unknown>>;
  questions?: Array<Record<string, unknown>>;
  countdowns?: Array<Record<string, unknown>>;
  sliders?: Array<Record<string, unknown>>;
}

export interface DiscoveryStickers {
  hashtags?: Array<{ tag_name?: string; [key: string]: unknown }>;
  locations?: Array<{ location_id?: string; name?: string; [key: string]: unknown }>;
  links?: Array<{ url?: string; link_title?: string; [key: string]: unknown }>;
}

export interface CommercialData {
  sponsor_tags?: Array<Record<string, unknown>>;
  product_suggestions?: Array<Record<string, unknown>>;
  story_cta?: Array<{ links?: Array<{ webUri?: string; linkTitle?: string }> }>;
  fundraiser?: { has_standalone_fundraiser?: boolean };
}

export interface MentionUser {
  user_id?: string;
  username?: string;
  full_name?: string;
  is_verified?: boolean;
  position?: { x?: number; y?: number };
}

export interface DbStory {
  id: string;
  profile_id: string;
  source_story_id: string;
  media_type: number | null;
  image_url: string | null;
  video_url: string | null;
  thumbnail_url: string | null;
  taken_at: string | null;
  expires_at: string | null;
  first_seen_at: string;
  last_seen_at: string;
  raw_data: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
  // New simple columns
  code: string | null;
  taken_at_ts: number | null;
  is_paid_partnership: boolean;
  has_audio: boolean | null;
  audience: string | null;
  accessibility_caption: string | null;
  video_duration: number | null;
  imported_taken_at: string | null;
  // Independent mention columns
  reel_mentions: MentionUser[] | null;
  tagged_users: MentionUser[] | null;
  coauthor_producers: MentionUser[] | null;
  // Thematic JSONB blocks
  music_data: MusicData | null;
  interactive_stickers: InteractiveStickers | null;
  discovery_stickers: DiscoveryStickers | null;
  commercial_data: CommercialData | null;
}

export interface CreateStoryInput {
  profile_id: string;
  source_story_id: string;
  media_type?: number | null;
  image_url?: string | null;
  video_url?: string | null;
  thumbnail_url?: string | null;
  taken_at?: string | null;
  expires_at?: string | null;
  raw_data?: Record<string, unknown> | null;
  // New simple columns
  code?: string | null;
  taken_at_ts?: number | null;
  is_paid_partnership?: boolean;
  has_audio?: boolean | null;
  audience?: string | null;
  accessibility_caption?: string | null;
  video_duration?: number | null;
  imported_taken_at?: string | null;
  // Independent mention columns
  reel_mentions?: MentionUser[] | null;
  tagged_users?: MentionUser[] | null;
  coauthor_producers?: MentionUser[] | null;
  // Thematic JSONB blocks
  music_data?: MusicData | null;
  interactive_stickers?: InteractiveStickers | null;
  discovery_stickers?: DiscoveryStickers | null;
  commercial_data?: CommercialData | null;
}

// Input types for creating/updating records
export interface CreateProfileInput {
  username: string;
  content_formats: string[];
  frequency_stories: FrequencyLevel;
  frequency_posts: FrequencyLevel;
  frequency_profile: FrequencyLevel;
}

export interface UpdateProfileInput {
  username?: string;
  status?: ProfileStatus;
  content_formats?: string[];
  frequency_stories?: FrequencyLevel;
  frequency_posts?: FrequencyLevel;
  frequency_profile?: FrequencyLevel;
  instagram_id?: string | null;
  facebook_id?: string | null;
  full_name?: string | null;
  bio?: string | null;
  profile_pic_url?: string | null;
  external_url?: string | null;
  followers_count?: number | null;
  following_count?: number | null;
  posts_count?: number | null;
  engagement_rate?: number | null;
  is_verified?: boolean;
  is_private?: boolean;
  last_synced_at?: string | null;
  last_story_synced_at?: string | null;
  last_posts_synced_at?: string | null;
}

export interface CreateExtractionLogInput {
  profile_id: string;
  extraction_date: string;
  extraction_time: string;
  extraction_type: ExtractionType | string;
  items_count: number;
  storage_path?: string | null;
  status: ExtractionStatus;
  api_provider?: string | null;
  error_message?: string | null;
}

export interface CreateApiProviderInput {
  name: string;
  category: ApiCategory;
  priority: number;
  endpoint: string;
  api_key_env?: string | null;
  api_key?: string | null;
  rate_limit?: number | null;
  is_active?: boolean;
}

export interface UpdateApiProviderInput {
  name?: string;
  category?: ApiCategory;
  priority?: number;
  endpoint?: string;
  api_key_env?: string | null;
  api_key?: string | null;
  rate_limit?: number | null;
  success_rate?: number;
  total_requests?: number;
  is_active?: boolean;
}

export interface CreateExtractionJobInput {
  profile_id: string;
  provider_id?: string | null;
  snapshot_id?: string | null;
  status?: ExtractionJobStatus;
}

export interface UpdateExtractionJobInput {
  snapshot_id?: string | null;
  status?: ExtractionJobStatus;
  error_message?: string | null;
  completed_at?: string | null;
}

// Storage Configuration Types
export type StorageCategory = 'STORY' | 'POST' | 'PROFILE';
export type StorageProvider = 'R2' | 'AWS' | 'MINIO' | 'BACKBLAZE' | 'WASABI';

export interface DbStorageConfig {
  id: string;
  category: StorageCategory;
  provider: StorageProvider;
  name: string;
  endpoint: string;
  bucket: string;
  region: string | null;
  access_key_id: string | null;
  secret_access_key: string | null;
  public_base_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateStorageConfigInput {
  category: StorageCategory;
  provider: StorageProvider;
  name: string;
  endpoint: string;
  bucket: string;
  region?: string | null;
  access_key_id?: string | null;
  secret_access_key?: string | null;
  public_base_url?: string | null;
  is_active?: boolean;
}

export interface UpdateStorageConfigInput {
  provider?: StorageProvider;
  name?: string;
  endpoint?: string;
  bucket?: string;
  region?: string | null;
  access_key_id?: string | null;
  secret_access_key?: string | null;
  public_base_url?: string | null;
  is_active?: boolean;
}

// Post types
export interface DbPost {
  id: string;
  profile_id: string;
  source_post_id: string;
  url: string | null;
  extraction_timestamp: string | null;
  media_type: number | null;
  content_type: string | null;
  product_type: string | null;
  caption: string | null;
  image_urls: string[] | null;
  video_url: string[] | null;
  thumbnail_url: string | null;
  audio: string | null;
  posted_at: string | null;
  likes_count: number | null;
  comments_count: number | null;
  views_count: number | null;
  video_play_count: number | null;
  location: string | null;
  shortcode: string | null;
  is_sponsored: boolean;
  is_paid_partnership: boolean;
  is_verified: boolean;
  has_audio: boolean | null;
  video_duration: number | null;
  tagged_users: MentionUser[] | null;
  hashtags: string[] | null;
  mentioned_users: MentionUser[] | null;
  music_data: MusicData | null;
  user_posted: string | null;
  user_posted_id: string | null;
  profile_url: string | null;
  coauthor_producers: Record<string, unknown>[] | null;
  partnership_details: Record<string, unknown> | null;
  latest_comments: Record<string, unknown>[] | null;
  db_source: string | null;
  raw_data: Record<string, unknown> | null;
  first_seen_at: string;
  last_seen_at: string;
  created_at: string;
  updated_at: string;
}

export interface CreatePostInput {
  profile_id: string;
  source_post_id: string;
  url?: string | null;
  extraction_timestamp?: string | null;
  media_type?: number | null;
  content_type?: string | null;
  product_type?: string | null;
  caption?: string | null;
  image_urls?: string[] | null;
  video_url?: string[] | null;
  thumbnail_url?: string | null;
  audio?: string | null;
  posted_at?: string | null;
  likes_count?: number | null;
  comments_count?: number | null;
  views_count?: number | null;
  video_play_count?: number | null;
  location?: string | null;
  shortcode?: string | null;
  is_sponsored?: boolean;
  is_paid_partnership?: boolean;
  is_verified?: boolean;
  has_audio?: boolean | null;
  video_duration?: number | null;
  tagged_users?: MentionUser[] | null;
  hashtags?: string[] | null;
  mentioned_users?: MentionUser[] | null;
  music_data?: MusicData | null;
  user_posted?: string | null;
  user_posted_id?: string | null;
  profile_url?: string | null;
  coauthor_producers?: Record<string, unknown>[] | null;
  partnership_details?: Record<string, unknown> | null;
  latest_comments?: Record<string, unknown>[] | null;
  db_source?: string | null;
  raw_data?: Record<string, unknown> | null;
}