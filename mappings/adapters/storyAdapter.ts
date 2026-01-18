import { createTransformPipeline } from '../transformer';
import { getStoryMapping } from '../registry';
import { CanonicalStorySchema, type CanonicalStory } from '../canonical-schemas';
import type { CreateStoryInput, MusicData, InteractiveStickers, DiscoveryStickers, CommercialData, MentionUser } from '../../types';

export interface AdaptedStory extends CanonicalStory {
  profile_id: string;
  image_url: string | null;
  video_url: string | null;
  thumbnail_url: string | null;
  first_seen_at: string;
  last_seen_at: string;
}

export interface StoryAdapterResult {
  success: boolean;
  stories: AdaptedStory[];
  errors: Array<{
    index: number;
    message: string;
  }>;
  warnings: string[];
}

export function adaptStoryResponse(
  apiResponse: unknown,
  profileId: string,
  providerId?: string
): StoryAdapterResult {
  const mapping = getStoryMapping(providerId || 'rapidapi-instagram-scraper');
  
  if (!mapping) {
    return {
      success: false,
      stories: [],
      errors: [{ index: -1, message: 'No mapping found for provider' }],
      warnings: [],
    };
  }
  
  const pipeline = createTransformPipeline(mapping, CanonicalStorySchema);
  const { items, errors } = pipeline.transform(apiResponse);
  
  const now = new Date().toISOString();
  
  const adaptedStories: AdaptedStory[] = items.map((story) => {
    const canonicalStory = story as CanonicalStory;
    return {
      ...canonicalStory,
      profile_id: profileId,
      image_url: null as string | null,
      video_url: null as string | null,
      thumbnail_url: null as string | null,
      first_seen_at: now,
      last_seen_at: now,
    };
  });
  
  return {
    success: errors.length === 0,
    stories: adaptedStories,
    errors: errors.map(e => ({
      index: e.index,
      message: e.errors?.map(err => `${err.field}: ${err.message}`).join(', ') || 'Unknown error',
    })),
    warnings: [],
  };
}

export function canonicalToCreateStoryInput(
  canonical: AdaptedStory,
  uploadedUrls: { imageUrl?: string | null; videoUrl?: string | null; thumbnailUrl?: string | null }
): CreateStoryInput {
  return {
    profile_id: canonical.profile_id,
    source_story_id: canonical.source_story_id,
    media_type: canonical.media_type ?? null,
    image_url: uploadedUrls.imageUrl ?? null,
    video_url: uploadedUrls.videoUrl ?? null,
    thumbnail_url: uploadedUrls.thumbnailUrl ?? null,
    taken_at: canonical.taken_at ?? null,
    expires_at: canonical.expires_at ?? null,
    raw_data: canonical.raw_data ?? null,
    code: canonical.code ?? null,
    taken_at_ts: canonical.taken_at_ts ?? null,
    is_paid_partnership: canonical.is_paid_partnership ?? false,
    has_audio: canonical.has_audio ?? null,
    audience: canonical.audience ?? null,
    accessibility_caption: canonical.accessibility_caption ?? null,
    video_duration: canonical.video_duration ?? null,
    imported_taken_at: canonical.imported_taken_at ?? null,
    reel_mentions: canonical.reel_mentions as MentionUser[] | null,
    tagged_users: canonical.tagged_users as MentionUser[] | null,
    coauthor_producers: canonical.coauthor_producers as MentionUser[] | null,
    music_data: canonical.music_data as MusicData | null,
    interactive_stickers: canonical.interactive_stickers as InteractiveStickers | null,
    discovery_stickers: canonical.discovery_stickers as DiscoveryStickers | null,
    commercial_data: canonical.commercial_data as CommercialData | null,
  };
}

export function getOriginalMediaUrls(canonical: CanonicalStory): {
  imageUrl: string | null;
  videoUrl: string | null;
  thumbnailUrl: string | null;
} {
  return {
    imageUrl: canonical.original_image_url ?? null,
    videoUrl: canonical.original_video_url ?? null,
    thumbnailUrl: canonical.original_thumbnail_url ?? null,
  };
}
