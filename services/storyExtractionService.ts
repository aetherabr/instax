import { createExtractionJob, updateExtractionJob } from './extractionJobService';
import { updateProfile } from './profileService';
import { createLog } from './extractionLogService';
import { uploadStoryImage, uploadStoryVideo, uploadStoryThumbnail } from './r2StorageService';
import { supabase } from '../lib/supabase';
import type { 
  DbExtractionJob, UpdateProfileInput, CreateExtractionLogInput, DbStory, CreateStoryInput,
  MusicData, InteractiveStickers, DiscoveryStickers, CommercialData, MentionUser
} from '../types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://nnuhldbqczuszwgwsysd.supabase.co';
const EDGE_FUNCTION_URL = `${SUPABASE_URL}/functions/v1/rapidapi-stories-proxy`;

interface StoryProviderInfo {
  id: string;
  name: string;
}

interface StoryItem {
  id?: string;
  pk?: string;
  code?: string;
  taken_at?: number;
  taken_at_ts?: number;
  taken_at_date?: string;
  expiring_at?: number;
  device_timestamp?: number;
  media_type?: number;
  image_url?: string;
  video_url?: string;
  thumbnail_url?: string;
  image_versions?: {
    items?: Array<{ url?: string; width?: number; height?: number }>;
  };
  video_versions?: Array<{ url?: string; width?: number; height?: number }>;
  is_paid_partnership?: boolean;
  has_audio?: boolean;
  audience?: string;
  accessibility_caption?: string;
  video_duration?: number;
  imported_taken_at?: number;
  reel_mentions?: Array<Record<string, unknown>>;
  tagged_users?: Array<Record<string, unknown>>;
  coauthor_producers?: Array<Record<string, unknown>>;
  story_music_stickers?: Array<Record<string, unknown>>;
  story_polls?: Array<Record<string, unknown>>;
  story_quizs?: Array<Record<string, unknown>>;
  story_questions?: Array<Record<string, unknown>>;
  story_countdowns?: Array<Record<string, unknown>>;
  story_sliders?: Array<Record<string, unknown>>;
  story_hashtags?: Array<Record<string, unknown>>;
  story_locations?: Array<Record<string, unknown>>;
  story_link_stickers?: Array<Record<string, unknown>>;
  sponsor_tags?: Array<Record<string, unknown>>;
  product_suggestions?: Array<Record<string, unknown>>;
  story_cta?: Array<Record<string, unknown>>;
  fundraiser_tag?: Record<string, unknown>;
  [key: string]: unknown;
}

interface StoryApiResponse {
  stories?: StoryItem[];
  items?: StoryItem[];
  data?: StoryItem[];
  [key: string]: unknown;
}

export async function getStoryProviderInfo(): Promise<StoryProviderInfo | null> {
  if (!supabase) return null;
  
  const { data, error } = await supabase
    .from('api_providers')
    .select('id, name')
    .eq('category', 'STORY')
    .eq('is_active', true)
    .order('priority', { ascending: true })
    .limit(1)
    .single();
  
  if (error || !data) return null;
  return { id: data.id, name: data.name };
}

export async function triggerStoryExtraction(username: string, profileId: string, updateScheduleTimestamp: boolean = true): Promise<DbExtractionJob | null> {
  const providerInfo = await getStoryProviderInfo();
  
  if (!providerInfo) {
    console.error('No active STORY provider found');
    return null;
  }

  if (supabase) {
    await supabase
      .from('profiles')
      .update({ last_story_extraction_started_at: new Date().toISOString() })
      .eq('id', profileId);
  }

  try {
    const response = await fetch(EDGE_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ username })
    });

    const data = await response.json();

    if (!response.ok || data.error) {
      console.error('RapidAPI story extraction failed:', data.error || data);
      
      const job = await createExtractionJob({
        profile_id: profileId,
        provider_id: providerInfo.id,
        status: 'failed'
      });
      
      await updateExtractionJob(job.id, {
        error_message: data.error || `API Error: ${response.status}`,
        completed_at: new Date().toISOString()
      });
      
      return job;
    }

    const job = await createExtractionJob({
      profile_id: profileId,
      provider_id: providerInfo.id,
      status: 'processing'
    });

    try {
      console.log('[StoryExtraction] API Response received. Top-level keys:', Object.keys(data));
      if (data.data) {
        console.log('[StoryExtraction] data.data keys:', Object.keys(data.data));
        if (data.data.items) {
          console.log('[StoryExtraction] data.data.items length:', data.data.items.length);
        }
      }
      
      const stories = extractStoriesFromResponse(data);
      console.log('[StoryExtraction] Extracted stories count:', stories.length);
      await processStoryResults(job, stories, providerInfo.name, updateScheduleTimestamp);
      return job;
    } catch (processError) {
      console.error('Error processing story results:', processError);
      await updateExtractionJob(job.id, {
        status: 'failed',
        error_message: processError instanceof Error ? processError.message : 'Failed to process stories',
        completed_at: new Date().toISOString()
      });
      return job;
    }
  } catch (error) {
    console.error('Error triggering story extraction:', error);
    
    const providerInfo = await getStoryProviderInfo();
    if (!providerInfo) return null;
    
    const job = await createExtractionJob({
      profile_id: profileId,
      provider_id: providerInfo.id,
      status: 'failed'
    });
    
    await updateExtractionJob(job.id, {
      error_message: error instanceof Error ? error.message : 'Unknown error',
      completed_at: new Date().toISOString()
    });
    
    return job;
  }
}

function extractStoriesFromResponse(response: StoryApiResponse): StoryItem[] {
  // Handle response wrapped in "data" object (RapidAPI format)
  if (response.data && typeof response.data === 'object' && !Array.isArray(response.data)) {
    const dataObj = response.data as StoryApiResponse;
    if (dataObj.items && Array.isArray(dataObj.items)) {
      console.log(`[StoryExtraction] Found ${dataObj.items.length} stories in data.items`);
      return dataObj.items;
    }
  }
  
  if (Array.isArray(response)) {
    console.log(`[StoryExtraction] Found ${response.length} stories as array`);
    return response;
  }
  if (response.stories && Array.isArray(response.stories)) {
    console.log(`[StoryExtraction] Found ${response.stories.length} stories in stories`);
    return response.stories;
  }
  if (response.items && Array.isArray(response.items)) {
    console.log(`[StoryExtraction] Found ${response.items.length} stories in items`);
    return response.items;
  }
  if (response.data && Array.isArray(response.data)) {
    console.log(`[StoryExtraction] Found ${response.data.length} stories in data array`);
    return response.data;
  }
  
  console.log('[StoryExtraction] No stories found in response. Keys:', Object.keys(response));
  return [];
}

async function getProviderNameById(providerId: string): Promise<string> {
  if (!supabase || !providerId) return 'Unknown';
  
  const { data } = await supabase
    .from('api_providers')
    .select('name')
    .eq('id', providerId)
    .single();
  
  return data?.name || 'Unknown';
}

async function createStoryExtractionLog(
  profileId: string,
  status: 'success' | 'failed',
  providerName: string,
  itemsCount: number,
  errorMessage?: string
): Promise<void> {
  const now = new Date();
  const logInput: CreateExtractionLogInput = {
    profile_id: profileId,
    extraction_date: now.toISOString().split('T')[0],
    extraction_time: now.toTimeString().split(' ')[0],
    extraction_type: 'STORY',
    items_count: itemsCount,
    status: status,
    api_provider: providerName,
    error_message: errorMessage || null
  };
  
  try {
    await createLog(logInput);
    console.log('[StoryExtraction] Log created successfully for profile:', profileId);
  } catch (error) {
    const errorDetails = error instanceof Error 
      ? { message: error.message, stack: error.stack }
      : String(error);
    console.error('Failed to create story extraction log:', errorDetails);
  }
}

function extractSourceStoryId(item: StoryItem): string {
  if (item.id && typeof item.id === 'string') {
    return item.id;
  }
  if (item.pk && typeof item.pk === 'string') {
    return item.pk;
  }
  const hash = JSON.stringify(item).split('').reduce((a, b) => {
    a = ((a << 5) - a) + b.charCodeAt(0);
    return a & a;
  }, 0);
  return `hash_${Math.abs(hash).toString(16)}`;
}

interface SaveStoriesResult {
  saved: number;
  duplicates: number;
  errors: number;
}

function extractMusicData(item: StoryItem): MusicData | null {
  if (!item.story_music_stickers || item.story_music_stickers.length === 0) {
    return null;
  }
  const sticker = item.story_music_stickers[0] as Record<string, unknown>;
  const musicAssetInfo = sticker.music_asset_info as Record<string, unknown> | undefined;
  
  return {
    sticker_id: sticker.id as string | undefined,
    music_asset_info: musicAssetInfo ? {
      audio_id: musicAssetInfo.audio_id as string | undefined,
      title: musicAssetInfo.title as string | undefined,
      display_artist: musicAssetInfo.display_artist as string | undefined,
      artist_id: musicAssetInfo.artist_id as string | undefined,
      ig_username: musicAssetInfo.ig_username as string | undefined,
      duration_in_ms: musicAssetInfo.duration_in_ms as number | undefined,
      is_explicit: musicAssetInfo.is_explicit as boolean | undefined,
      cover_artwork_uri: musicAssetInfo.cover_artwork_uri as string | undefined,
    } : undefined,
    attribution: sticker.attribution as string | undefined,
    start_time_ms: sticker.start_time_ms as number | undefined,
    end_time_ms: sticker.end_time_ms as number | undefined,
  };
}

function extractInteractiveStickers(item: StoryItem): InteractiveStickers | null {
  const stickers: InteractiveStickers = {};
  let hasAny = false;
  
  if (item.story_polls && item.story_polls.length > 0) {
    stickers.polls = item.story_polls;
    hasAny = true;
  }
  if (item.story_quizs && item.story_quizs.length > 0) {
    stickers.quizs = item.story_quizs;
    hasAny = true;
  }
  if (item.story_questions && item.story_questions.length > 0) {
    stickers.questions = item.story_questions;
    hasAny = true;
  }
  if (item.story_countdowns && item.story_countdowns.length > 0) {
    stickers.countdowns = item.story_countdowns;
    hasAny = true;
  }
  if (item.story_sliders && item.story_sliders.length > 0) {
    stickers.sliders = item.story_sliders;
    hasAny = true;
  }
  
  return hasAny ? stickers : null;
}

function extractDiscoveryStickers(item: StoryItem): DiscoveryStickers | null {
  const stickers: DiscoveryStickers = {};
  let hasAny = false;
  
  if (item.story_hashtags && item.story_hashtags.length > 0) {
    stickers.hashtags = item.story_hashtags as DiscoveryStickers['hashtags'];
    hasAny = true;
  }
  if (item.story_locations && item.story_locations.length > 0) {
    stickers.locations = item.story_locations as DiscoveryStickers['locations'];
    hasAny = true;
  }
  if (item.story_link_stickers && item.story_link_stickers.length > 0) {
    stickers.links = item.story_link_stickers as DiscoveryStickers['links'];
    hasAny = true;
  }
  
  return hasAny ? stickers : null;
}

function extractCommercialData(item: StoryItem): CommercialData | null {
  const data: CommercialData = {};
  let hasAny = false;
  
  if (item.sponsor_tags && item.sponsor_tags.length > 0) {
    data.sponsor_tags = item.sponsor_tags;
    hasAny = true;
  }
  if (item.product_suggestions && item.product_suggestions.length > 0) {
    data.product_suggestions = item.product_suggestions;
    hasAny = true;
  }
  if (item.story_cta && item.story_cta.length > 0) {
    data.story_cta = item.story_cta as CommercialData['story_cta'];
    hasAny = true;
  }
  if (item.fundraiser_tag && typeof item.fundraiser_tag === 'object') {
    data.fundraiser = item.fundraiser_tag as CommercialData['fundraiser'];
    hasAny = true;
  }
  
  return hasAny ? data : null;
}

function extractMentionUsers(mentions: Array<Record<string, unknown>> | undefined): MentionUser[] | null {
  if (!mentions || mentions.length === 0) return null;
  
  return mentions.map(m => {
    const user = m.user as Record<string, unknown> | undefined;
    return {
      user_id: (user?.pk ?? user?.id ?? m.user_id) as string | undefined,
      username: (user?.username ?? m.username) as string | undefined,
      full_name: (user?.full_name ?? m.full_name) as string | undefined,
      is_verified: (user?.is_verified ?? m.is_verified) as boolean | undefined,
      position: m.x !== undefined && m.y !== undefined 
        ? { x: m.x as number, y: m.y as number } 
        : undefined,
    };
  });
}

export async function saveStoriesForProfile(
  profileId: string,
  stories: StoryItem[]
): Promise<SaveStoriesResult> {
  const result: SaveStoriesResult = { saved: 0, duplicates: 0, errors: 0 };
  
  if (!supabase || stories.length === 0) {
    return result;
  }
  
  const now = new Date().toISOString();
  const storyRecords: Array<{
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
    code: string | null;
    taken_at_ts: number | null;
    is_paid_partnership: boolean;
    has_audio: boolean | null;
    audience: string | null;
    accessibility_caption: string | null;
    video_duration: number | null;
    imported_taken_at: string | null;
    reel_mentions: MentionUser[] | null;
    tagged_users: MentionUser[] | null;
    coauthor_producers: MentionUser[] | null;
    music_data: MusicData | null;
    interactive_stickers: InteractiveStickers | null;
    discovery_stickers: DiscoveryStickers | null;
    commercial_data: CommercialData | null;
  }> = [];
  
  for (const item of stories) {
    const sourceStoryId = extractSourceStoryId(item);
    
    // Extract image URL from various possible locations
    let originalImageUrl = item.image_url ?? null;
    if (!originalImageUrl && item.image_versions && typeof item.image_versions === 'object') {
      const imageVersions = item.image_versions as { items?: Array<{ url?: string }> };
      if (imageVersions.items && imageVersions.items.length > 0) {
        originalImageUrl = imageVersions.items[0].url ?? null;
      }
    }
    
    // Extract video URL from various possible locations
    let originalVideoUrl = item.video_url ?? null;
    if (!originalVideoUrl && item.video_versions && Array.isArray(item.video_versions)) {
      const videoVersions = item.video_versions as Array<{ url?: string }>;
      if (videoVersions.length > 0) {
        originalVideoUrl = videoVersions[0].url ?? null;
      }
    }
    
    // Extract thumbnail URL
    let originalThumbnailUrl = item.thumbnail_url ?? null;
    if (!originalThumbnailUrl && item.image_versions && typeof item.image_versions === 'object') {
      const imageVersions = item.image_versions as { items?: Array<{ url?: string }> };
      if (imageVersions.items && imageVersions.items.length > 1) {
        originalThumbnailUrl = imageVersions.items[1].url ?? null;
      } else if (imageVersions.items && imageVersions.items.length > 0) {
        originalThumbnailUrl = imageVersions.items[0].url ?? null;
      }
    }
    
    console.log(`[StoryExtraction] Processing story ${sourceStoryId}: media_type=${item.media_type}, has_image=${!!originalImageUrl}, has_video=${!!originalVideoUrl}`);
    
    // Upload media to R2 storage
    let imageUrl: string | null = null;
    let videoUrl: string | null = null;
    let thumbnailUrl: string | null = null;
    
    // Upload image to R2
    if (originalImageUrl) {
      console.log(`[StoryExtraction] Uploading image to R2 for story ${sourceStoryId}...`);
      imageUrl = await uploadStoryImage(profileId, originalImageUrl);
      console.log(`[StoryExtraction] Image uploaded: ${imageUrl}`);
    }
    
    // Upload video to R2
    if (originalVideoUrl) {
      console.log(`[StoryExtraction] Uploading video to R2 for story ${sourceStoryId}...`);
      videoUrl = await uploadStoryVideo(profileId, originalVideoUrl);
      console.log(`[StoryExtraction] Video uploaded: ${videoUrl}`);
    }
    
    // Upload thumbnail to R2 (only if different from image)
    if (originalThumbnailUrl && originalThumbnailUrl !== originalImageUrl) {
      console.log(`[StoryExtraction] Uploading thumbnail to R2 for story ${sourceStoryId}...`);
      thumbnailUrl = await uploadStoryThumbnail(profileId, originalThumbnailUrl);
      console.log(`[StoryExtraction] Thumbnail uploaded: ${thumbnailUrl}`);
    } else if (originalThumbnailUrl) {
      thumbnailUrl = imageUrl;
    }
    
    // Handle taken_at - could be Unix seconds or milliseconds
    let takenAtDate: string | null = null;
    let takenAtTs: number | null = null;
    if (item.taken_at) {
      const takenAt = typeof item.taken_at === 'number' ? item.taken_at : parseInt(String(item.taken_at), 10);
      takenAtTs = takenAt;
      takenAtDate = takenAt > 10000000000 
        ? new Date(takenAt).toISOString() 
        : new Date(takenAt * 1000).toISOString();
    } else if (item.taken_at_ts) {
      const takenAt = typeof item.taken_at_ts === 'number' ? item.taken_at_ts : parseInt(String(item.taken_at_ts), 10);
      takenAtTs = takenAt;
      takenAtDate = takenAt > 10000000000 
        ? new Date(takenAt).toISOString() 
        : new Date(takenAt * 1000).toISOString();
    } else if (item.device_timestamp) {
      const deviceTs = typeof item.device_timestamp === 'number' ? item.device_timestamp : parseInt(String(item.device_timestamp), 10);
      takenAtTs = Math.floor(deviceTs / 1000000);
      takenAtDate = new Date(deviceTs / 1000).toISOString();
    }
    
    // Handle expiring_at
    let expiresAtDate: string | null = null;
    if (item.expiring_at) {
      const expiringAt = typeof item.expiring_at === 'number' ? item.expiring_at : parseInt(String(item.expiring_at), 10);
      expiresAtDate = expiringAt > 10000000000 
        ? new Date(expiringAt).toISOString() 
        : new Date(expiringAt * 1000).toISOString();
    }
    
    // Handle imported_taken_at
    let importedTakenAt: string | null = null;
    if (item.imported_taken_at) {
      const ts = typeof item.imported_taken_at === 'number' ? item.imported_taken_at : parseInt(String(item.imported_taken_at), 10);
      importedTakenAt = ts > 10000000000 
        ? new Date(ts).toISOString() 
        : new Date(ts * 1000).toISOString();
    }
    
    storyRecords.push({
      profile_id: profileId,
      source_story_id: sourceStoryId,
      media_type: item.media_type ?? null,
      image_url: imageUrl,
      video_url: videoUrl,
      thumbnail_url: thumbnailUrl,
      taken_at: takenAtDate,
      expires_at: expiresAtDate,
      first_seen_at: now,
      last_seen_at: now,
      raw_data: item as Record<string, unknown>,
      code: item.code ?? null,
      taken_at_ts: takenAtTs,
      is_paid_partnership: item.is_paid_partnership ?? false,
      has_audio: item.has_audio ?? null,
      audience: item.audience ?? null,
      accessibility_caption: item.accessibility_caption ?? null,
      video_duration: item.video_duration ?? null,
      imported_taken_at: importedTakenAt,
      reel_mentions: extractMentionUsers(item.reel_mentions),
      tagged_users: extractMentionUsers(item.tagged_users),
      coauthor_producers: extractMentionUsers(item.coauthor_producers),
      music_data: extractMusicData(item),
      interactive_stickers: extractInteractiveStickers(item),
      discovery_stickers: extractDiscoveryStickers(item),
      commercial_data: extractCommercialData(item),
    });
  }
  
  try {
    const { data, error } = await supabase
      .from('stories')
      .upsert(storyRecords, {
        onConflict: 'profile_id,source_story_id',
        ignoreDuplicates: false
      })
      .select();
    
    if (error) {
      console.error('[StoryExtraction] Error upserting stories:', error);
      result.errors = stories.length;
      return result;
    }
    
    const returnedCount = data?.length ?? 0;
    const { count: existingCount } = await supabase
      .from('stories')
      .select('*', { count: 'exact', head: true })
      .eq('profile_id', profileId)
      .in('source_story_id', storyRecords.map(r => r.source_story_id));
    
    result.saved = returnedCount;
    result.duplicates = stories.length - returnedCount;
    
    console.log(`[StoryExtraction] Saved ${result.saved} stories, ${result.duplicates} duplicates updated for profile: ${profileId}`);
    return result;
  } catch (error) {
    console.error('[StoryExtraction] Exception saving stories:', error);
    result.errors = stories.length;
    return result;
  }
}

export async function processStoryResults(
  job: DbExtractionJob,
  stories: StoryItem[],
  providerName?: string,
  updateScheduleTimestamp: boolean = true
): Promise<boolean> {
  const resolvedProviderName = providerName || await getProviderNameById(job.provider_id || '');
  const storiesCount = stories.length;

  try {
    const saveResult = await saveStoriesForProfile(job.profile_id, stories);
    
    console.log(`[StoryExtraction] Save result - New: ${saveResult.saved}, Duplicates: ${saveResult.duplicates}, Errors: ${saveResult.errors}`);
    
    if (saveResult.errors > 0) {
      throw new Error(`Failed to save ${saveResult.errors} stories`);
    }
    
    if (updateScheduleTimestamp) {
      const updateData: UpdateProfileInput = {
        last_story_synced_at: new Date().toISOString()
      };
      
      await updateProfile(job.profile_id, updateData);
    }
    
    await updateExtractionJob(job.id, {
      status: 'completed',
      completed_at: new Date().toISOString()
    });
    
    await createStoryExtractionLog(job.profile_id, 'success', resolvedProviderName, storiesCount);
    
    console.log(`[StoryExtraction] Successfully processed ${storiesCount} stories (${saveResult.saved} new, ${saveResult.duplicates} updated) for profile:`, job.profile_id);
    return true;
  } catch (error) {
    console.error('Failed to process story results:', error);
    const errorMsg = error instanceof Error ? error.message : 'Failed to process story results';
    await updateExtractionJob(job.id, {
      status: 'failed',
      error_message: errorMsg,
      completed_at: new Date().toISOString()
    });
    await createStoryExtractionLog(job.profile_id, 'failed', resolvedProviderName, 0, errorMsg);
    return false;
  }
}
