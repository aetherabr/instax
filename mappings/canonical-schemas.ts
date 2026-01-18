import { z } from 'zod';

export const CanonicalProfileSchema = z.object({
  instagram_id: z.string().nullable().optional(),
  facebook_id: z.string().nullable().optional(),
  username: z.string().optional(),
  full_name: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  profile_pic_url: z.string().nullable().optional(),
  external_url: z.string().nullable().optional(),
  followers_count: z.number().nullable().optional(),
  following_count: z.number().nullable().optional(),
  posts_count: z.number().nullable().optional(),
  engagement_rate: z.number().nullable().optional(),
  is_verified: z.boolean().optional().default(false),
  is_private: z.boolean().optional().default(false),
  is_business_account: z.boolean().optional().default(false),
  category_name: z.string().nullable().optional(),
});

export type CanonicalProfile = z.infer<typeof CanonicalProfileSchema>;

export const MentionUserSchema = z.object({
  user_id: z.string().optional(),
  username: z.string().optional(),
  full_name: z.string().optional(),
  is_verified: z.boolean().optional(),
  position: z.object({
    x: z.number().optional(),
    y: z.number().optional(),
  }).optional(),
});

export const MusicDataSchema = z.object({
  sticker_id: z.string().optional(),
  music_asset_info: z.object({
    audio_id: z.string().optional(),
    title: z.string().optional(),
    display_artist: z.string().optional(),
    artist_id: z.string().optional(),
    ig_username: z.string().optional(),
    duration_in_ms: z.number().optional(),
    is_explicit: z.boolean().optional(),
    cover_artwork_uri: z.string().optional(),
  }).optional(),
  attribution: z.string().optional(),
  start_time_ms: z.number().optional(),
  end_time_ms: z.number().optional(),
});

export const InteractiveStickersSchema = z.object({
  polls: z.array(z.record(z.string(), z.unknown())).optional(),
  quizs: z.array(z.record(z.string(), z.unknown())).optional(),
  questions: z.array(z.record(z.string(), z.unknown())).optional(),
  countdowns: z.array(z.record(z.string(), z.unknown())).optional(),
  sliders: z.array(z.record(z.string(), z.unknown())).optional(),
});

export const DiscoveryStickersSchema = z.object({
  hashtags: z.array(z.record(z.string(), z.unknown())).optional(),
  locations: z.array(z.record(z.string(), z.unknown())).optional(),
  links: z.array(z.record(z.string(), z.unknown())).optional(),
});

export const CommercialDataSchema = z.object({
  sponsor_tags: z.array(z.record(z.string(), z.unknown())).optional(),
  product_suggestions: z.array(z.record(z.string(), z.unknown())).optional(),
  story_cta: z.array(z.record(z.string(), z.unknown())).optional(),
  fundraiser: z.object({
    has_standalone_fundraiser: z.boolean().optional(),
  }).optional(),
});

export const CanonicalStorySchema = z.object({
  source_story_id: z.string(),
  media_type: z.number().nullable().optional(),
  original_image_url: z.string().nullable().optional(),
  original_video_url: z.string().nullable().optional(),
  original_thumbnail_url: z.string().nullable().optional(),
  taken_at: z.string().nullable().optional(),
  expires_at: z.string().nullable().optional(),
  raw_data: z.record(z.string(), z.unknown()).nullable().optional(),
  code: z.string().nullable().optional(),
  taken_at_ts: z.number().nullable().optional(),
  is_paid_partnership: z.boolean().optional().default(false),
  has_audio: z.boolean().nullable().optional(),
  audience: z.string().nullable().optional(),
  accessibility_caption: z.string().nullable().optional(),
  video_duration: z.number().nullable().optional(),
  imported_taken_at: z.string().nullable().optional(),
  reel_mentions: z.array(MentionUserSchema).nullable().optional(),
  tagged_users: z.array(MentionUserSchema).nullable().optional(),
  coauthor_producers: z.array(MentionUserSchema).nullable().optional(),
  music_data: MusicDataSchema.nullable().optional(),
  interactive_stickers: InteractiveStickersSchema.nullable().optional(),
  discovery_stickers: DiscoveryStickersSchema.nullable().optional(),
  commercial_data: CommercialDataSchema.nullable().optional(),
});

export type CanonicalStory = z.infer<typeof CanonicalStorySchema>;
export type MentionUser = z.infer<typeof MentionUserSchema>;
export type MusicData = z.infer<typeof MusicDataSchema>;
export type InteractiveStickers = z.infer<typeof InteractiveStickersSchema>;
export type DiscoveryStickers = z.infer<typeof DiscoveryStickersSchema>;
export type CommercialData = z.infer<typeof CommercialDataSchema>;

export const CanonicalPostSchema = z.object({
  source_post_id: z.string(),
  media_type: z.number().nullable().optional(),
  caption: z.string().nullable().optional(),
  original_image_urls: z.array(z.string()).optional(),
  original_video_url: z.string().nullable().optional(),
  original_thumbnail_url: z.string().nullable().optional(),
  posted_at: z.string().nullable().optional(),
  likes_count: z.number().nullable().optional(),
  comments_count: z.number().nullable().optional(),
  views_count: z.number().nullable().optional(),
  location: z.string().nullable().optional(),
  raw_data: z.record(z.string(), z.unknown()).nullable().optional(),
});

export type CanonicalPost = z.infer<typeof CanonicalPostSchema>;
