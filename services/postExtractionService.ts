import { createExtractionJob, updateExtractionJob } from './extractionJobService';
import { updateProfile } from './profileService';
import { createLog } from './extractionLogService';
import { supabase } from '../lib/supabase';
import type { 
  DbExtractionJob, UpdateProfileInput, CreateExtractionLogInput, DbPost, CreatePostInput,
  MusicData, MentionUser
} from '../types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://nnuhldbqczuszwgwsysd.supabase.co';
const EDGE_FUNCTION_URL = `${SUPABASE_URL}/functions/v1/brightdata-posts-proxy`;

interface PostProviderInfo {
  id: string;
  name: string;
}

interface PostItem {
  id?: string;
  pk?: string;
  post_id?: string;
  code?: string;
  shortcode?: string;
  url?: string;
  taken_at?: number;
  date_posted?: string;
  timestamp?: string;
  caption?: string;
  caption_text?: string;
  description?: string;
  media_type?: number;
  content_type?: string;
  product_type?: string;
  images?: string[];
  image_url?: string;
  photos?: string[];
  videos?: string[];
  r2_image_urls?: string[];
  r2_video_urls?: string[];
  video_url?: string;
  r2_video_url?: string;
  thumbnail?: string;
  thumbnail_url?: string;
  r2_thumbnail_url?: string;
  display_url?: string;
  audio?: string;
  like_count?: number;
  likes?: number;
  likes_count?: number;
  num_comments?: number;
  comment_count?: number;
  comments_count?: number;
  view_count?: number;
  views_count?: number;
  video_view_count?: number;
  video_play_count?: number;
  location?: { name?: string; city?: string } | string;
  location_name?: string;
  is_sponsored?: boolean;
  is_paid_partnership?: boolean;
  is_verified?: boolean;
  has_audio?: boolean;
  video_duration?: number;
  videos_duration?: Array<{ url?: string; video_duration?: number }>;
  audio_url?: string;
  tagged_users?: Array<Record<string, unknown>>;
  usertags?: Array<Record<string, unknown>>;
  hashtags?: string[];
  caption_hashtags?: string[];
  mentioned_users?: Array<Record<string, unknown>>;
  music_info?: Record<string, unknown>;
  user_posted?: string;
  user_posted_id?: string;
  followers?: number;
  posts_count?: number;
  profile_url?: string;
  coauthor_producers?: Array<Record<string, unknown>>;
  partnership_details?: Record<string, unknown>;
  latest_comments?: Array<Record<string, unknown>>;
  db_source?: string;
  [key: string]: unknown;
}

interface PostApiResponse {
  posts?: PostItem[];
  items?: PostItem[];
  data?: PostItem[];
  [key: string]: unknown;
}

export async function getPostProviderInfo(): Promise<PostProviderInfo | null> {
  if (!supabase) return null;
  
  const { data, error } = await supabase
    .from('api_providers')
    .select('id, name')
    .eq('category', 'POST')
    .eq('is_active', true)
    .order('priority', { ascending: true })
    .limit(1)
    .single();
  
  if (error || !data) return null;
  return { id: data.id, name: data.name };
}

export async function triggerPostExtraction(username: string, profileId: string, updateScheduleTimestamp: boolean = true): Promise<DbExtractionJob | null> {
  const providerInfo = await getPostProviderInfo();
  
  if (!providerInfo) {
    console.error('No active POST provider found');
    return null;
  }

  if (supabase) {
    await supabase
      .from('profiles')
      .update({ last_post_extraction_started_at: new Date().toISOString() })
      .eq('id', profileId);
  }

  try {
    const response = await fetch(EDGE_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ 
        action: 'extract',
        username,
        profile_id: profileId
      })
    });

    const data = await response.json();

    if (!response.ok || data.error) {
      console.error('Bright Data post extraction failed:', data.error || data);
      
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
      console.log('[PostExtraction] API Response received. Top-level keys:', Object.keys(data));
      
      const posts = extractPostsFromResponse(data);
      console.log('[PostExtraction] Extracted posts count:', posts.length);
      await processPostResults(job, posts, providerInfo.name, updateScheduleTimestamp);
      return job;
    } catch (processError) {
      console.error('Error processing post results:', processError);
      await updateExtractionJob(job.id, {
        status: 'failed',
        error_message: processError instanceof Error ? processError.message : 'Failed to process posts',
        completed_at: new Date().toISOString()
      });
      return job;
    }
  } catch (error) {
    console.error('Error triggering post extraction:', error);
    
    const providerInfo = await getPostProviderInfo();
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

function parseNdjson(text: string): PostItem[] {
  const lines = text.trim().split('\n').filter(line => line.trim());
  const results: PostItem[] = [];
  
  for (const line of lines) {
    try {
      const parsed = JSON.parse(line);
      results.push(parsed);
    } catch {
      console.log('[PostExtraction] Failed to parse NDJSON line:', line.substring(0, 100));
    }
  }
  
  return results;
}

function extractPostsFromResponse(response: PostApiResponse): PostItem[] {
  if (Array.isArray(response)) {
    console.log(`[PostExtraction] Found ${response.length} posts as array`);
    return response;
  }
  if (response.posts && Array.isArray(response.posts)) {
    console.log(`[PostExtraction] Found ${response.posts.length} posts in posts`);
    return response.posts;
  }
  if (response.items && Array.isArray(response.items)) {
    console.log(`[PostExtraction] Found ${response.items.length} posts in items`);
    return response.items;
  }
  if (response.data && Array.isArray(response.data)) {
    console.log(`[PostExtraction] Found ${response.data.length} posts in data array`);
    return response.data;
  }
  
  if (response.raw && typeof response.raw === 'string') {
    console.log('[PostExtraction] Found raw NDJSON response, attempting to parse...');
    const posts = parseNdjson(response.raw);
    if (posts.length > 0) {
      console.log(`[PostExtraction] Parsed ${posts.length} posts from NDJSON`);
      return posts;
    }
  }
  
  console.log('[PostExtraction] No posts found in response. Keys:', Object.keys(response));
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

async function createPostExtractionLog(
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
    extraction_type: 'POST',
    items_count: itemsCount,
    status: status,
    api_provider: providerName,
    error_message: errorMessage || null
  };
  
  try {
    await createLog(logInput);
    console.log('[PostExtraction] Log created successfully for profile:', profileId);
  } catch (error) {
    const errorDetails = error instanceof Error 
      ? { message: error.message, stack: error.stack }
      : String(error);
    console.error('Failed to create post extraction log:', errorDetails);
  }
}

function extractSourcePostId(item: PostItem): string {
  if (item.post_id && typeof item.post_id === 'string') {
    return item.post_id;
  }
  if (item.id && typeof item.id === 'string') {
    return item.id;
  }
  if (item.pk && typeof item.pk === 'string') {
    return item.pk;
  }
  if (item.code && typeof item.code === 'string') {
    return item.code;
  }
  if (item.shortcode && typeof item.shortcode === 'string') {
    return item.shortcode;
  }
  const hash = JSON.stringify(item).split('').reduce((a, b) => {
    a = ((a << 5) - a) + b.charCodeAt(0);
    return a & a;
  }, 0);
  return `hash_${Math.abs(hash).toString(16)}`;
}

interface SavePostsResult {
  saved: number;
  duplicates: number;
  errors: number;
}

function extractMusicData(item: PostItem): MusicData | null {
  if (!item.music_info) return null;
  
  const musicInfo = item.music_info as Record<string, unknown>;
  return {
    music_asset_info: {
      audio_id: musicInfo.audio_id as string | undefined,
      title: musicInfo.title as string | undefined,
      display_artist: musicInfo.display_artist as string | undefined,
      artist_id: musicInfo.artist_id as string | undefined,
    }
  };
}

function extractMentionUsers(mentions: Array<Record<string, unknown>> | undefined): MentionUser[] | null {
  if (!mentions || mentions.length === 0) return null;
  
  return mentions.map(m => {
    const user = m.user as Record<string, unknown> | undefined;
    return {
      user_id: (user?.pk ?? user?.id ?? m.user_id ?? m.pk) as string | undefined,
      username: (user?.username ?? m.username) as string | undefined,
      full_name: (user?.full_name ?? m.full_name) as string | undefined,
      is_verified: (user?.is_verified ?? m.is_verified) as boolean | undefined,
    };
  });
}

function extractLocation(item: PostItem): string | null {
  if (typeof item.location === 'string') return item.location;
  if (item.location_name) return item.location_name;
  if (item.location && typeof item.location === 'object') {
    return item.location.name || item.location.city || null;
  }
  return null;
}

function extractHashtags(item: PostItem): string[] | null {
  if (item.hashtags && Array.isArray(item.hashtags) && item.hashtags.length > 0) {
    return item.hashtags;
  }
  if (item.caption_hashtags && Array.isArray(item.caption_hashtags) && item.caption_hashtags.length > 0) {
    return item.caption_hashtags;
  }
  return null;
}

export async function savePostsForProfile(
  profileId: string,
  posts: PostItem[]
): Promise<SavePostsResult> {
  const result: SavePostsResult = { saved: 0, duplicates: 0, errors: 0 };
  
  if (!supabase || posts.length === 0) {
    return result;
  }
  
  const now = new Date().toISOString();
  
  // Extract all source_post_ids to check for existing posts
  const sourcePostIds = posts.map(item => extractSourcePostId(item));
  
  // Query existing posts to separate new vs existing
  const { data: existingPosts } = await supabase
    .from('posts')
    .select('source_post_id')
    .eq('profile_id', profileId)
    .in('source_post_id', sourcePostIds);
  
  const existingPostIds = new Set((existingPosts || []).map(p => p.source_post_id));
  
  const newPostRecords: Array<Record<string, unknown>> = [];
  const updatePostRecords: Array<{ sourcePostId: string; metrics: Record<string, unknown> }> = [];
  
  for (const item of posts) {
    const sourcePostId = extractSourcePostId(item);
    
    // Handle image URLs - support both photos array and r2_image_urls
    const imageUrls: string[] = item.r2_image_urls || item.photos || item.images || [];
    if (item.image_url && !imageUrls.includes(item.image_url)) {
      imageUrls.unshift(item.image_url);
    }
    if (item.display_url && imageUrls.length === 0) {
      imageUrls.push(item.display_url);
    }
    
    // Handle video URLs - support multiple videos for carousel (now JSONB array)
    const videoUrls: string[] = [];
    if (item.r2_video_urls && Array.isArray(item.r2_video_urls)) {
      videoUrls.push(...item.r2_video_urls);
    } else if (item.videos && Array.isArray(item.videos)) {
      videoUrls.push(...item.videos);
    }
    if (item.r2_video_url && !videoUrls.includes(item.r2_video_url)) {
      videoUrls.push(item.r2_video_url);
    }
    if (item.video_url && !videoUrls.includes(item.video_url)) {
      videoUrls.push(item.video_url);
    }
    
    const thumbnailUrl = item.r2_thumbnail_url || item.thumbnail || item.thumbnail_url || null;
    
    // Handle posted_at - support multiple date formats
    let postedAt: string | null = null;
    if (item.date_posted) {
      postedAt = item.date_posted;
    } else if (item.taken_at) {
      const takenAt = typeof item.taken_at === 'number' ? item.taken_at : parseInt(String(item.taken_at), 10);
      postedAt = takenAt > 10000000000 
        ? new Date(takenAt).toISOString() 
        : new Date(takenAt * 1000).toISOString();
    }
    
    const caption = item.caption || item.caption_text || item.description || null;
    
    console.log(`[PostExtraction] Processing post ${sourcePostId}: content_type=${item.content_type}, images=${imageUrls.length}, videos=${videoUrls.length}`);
    
    // Extract media_type from different possible sources
    let mediaType = item.media_type;
    if (mediaType === undefined && item.content_type) {
      // Map content_type to media_type: 1=Photo, 2=Video, 8=Carousel
      if (item.content_type.toLowerCase() === 'video' || item.content_type.toLowerCase() === 'reel') {
        mediaType = 2;
      } else if (item.content_type.toLowerCase() === 'carousel') {
        mediaType = 8;
      } else {
        mediaType = 1;
      }
    }
    
    // Extract has_audio - check multiple sources
    let hasAudio = item.has_audio;
    if (hasAudio === undefined) {
      // Infer from presence of audio or audio_url field
      const hasAudioField = !!(item.audio || item.audio_url);
      hasAudio = hasAudioField || undefined;
    }
    
    // Extract video_duration from multiple sources
    let videoDuration = item.video_duration;
    if (videoDuration === undefined && item.videos_duration && Array.isArray(item.videos_duration) && item.videos_duration.length > 0) {
      // Get duration from videos_duration array (Bright Data format)
      videoDuration = item.videos_duration[0]?.video_duration;
    }
    
    // Extract metrics
    const likesCount = item.likes ?? item.like_count ?? item.likes_count ?? null;
    const commentsCount = item.num_comments ?? item.comment_count ?? item.comments_count ?? null;
    const viewsCount = item.view_count ?? item.views_count ?? item.video_view_count ?? null;
    const videoPlayCount = item.video_play_count ?? null;
    
    // Check if this is an existing post (update metrics only) or new post (full insert)
    if (existingPostIds.has(sourcePostId)) {
      // Existing post - prepare metrics update
      updatePostRecords.push({
        sourcePostId,
        metrics: {
          likes_count: likesCount,
          comments_count: commentsCount,
          views_count: viewsCount,
          video_play_count: videoPlayCount,
          last_seen_at: now,
          raw_data: item as Record<string, unknown>,
        }
      });
    } else {
      // New post - full insert
      newPostRecords.push({
        profile_id: profileId,
        source_post_id: sourcePostId,
        url: item.url || null,
        extraction_timestamp: item.timestamp ? new Date(item.timestamp).toISOString() : null,
        media_type: mediaType ?? null,
        content_type: item.content_type || null,
        product_type: item.product_type || null,
        caption: caption,
        image_urls: imageUrls,
        video_url: videoUrls.length > 0 ? videoUrls : null,
        thumbnail_url: thumbnailUrl,
        audio: item.audio || null,
        posted_at: postedAt,
        likes_count: likesCount,
        comments_count: commentsCount,
        views_count: viewsCount,
        video_play_count: videoPlayCount,
        location: extractLocation(item),
        shortcode: item.code || item.shortcode || null,
        is_sponsored: item.is_sponsored ?? false,
        is_paid_partnership: item.is_paid_partnership ?? false,
        is_verified: item.is_verified ?? false,
        has_audio: hasAudio ?? null,
        video_duration: videoDuration ?? null,
        tagged_users: extractMentionUsers(item.tagged_users || item.usertags),
        hashtags: extractHashtags(item),
        mentioned_users: extractMentionUsers(item.mentioned_users),
        music_data: extractMusicData(item),
        user_posted: item.user_posted || null,
        user_posted_id: item.user_posted_id || null,
        profile_url: item.profile_url || null,
        coauthor_producers: item.coauthor_producers || null,
        partnership_details: item.partnership_details || null,
        latest_comments: item.latest_comments || null,
        db_source: item.db_source || 'brightdata',
        raw_data: item as Record<string, unknown>,
        first_seen_at: now,
        last_seen_at: now,
      });
    }
  }
  
  try {
    // Insert new posts
    if (newPostRecords.length > 0) {
      const { error: insertError } = await supabase
        .from('posts')
        .insert(newPostRecords);
      
      if (insertError) {
        console.error('[PostExtraction] Error inserting new posts:', insertError);
        result.errors += newPostRecords.length;
      } else {
        result.saved = newPostRecords.length;
      }
    }
    
    // Update metrics for existing posts
    if (updatePostRecords.length > 0) {
      let updateErrors = 0;
      for (const record of updatePostRecords) {
        const { error: updateError } = await supabase
          .from('posts')
          .update(record.metrics)
          .eq('profile_id', profileId)
          .eq('source_post_id', record.sourcePostId);
        
        if (updateError) {
          console.error(`[PostExtraction] Error updating post ${record.sourcePostId}:`, updateError);
          updateErrors++;
        }
      }
      result.duplicates = updatePostRecords.length - updateErrors;
      result.errors += updateErrors;
    }
    
    console.log(`[PostExtraction] Saved ${result.saved} new posts, ${result.duplicates} existing posts updated for profile: ${profileId}`);
    return result;
  } catch (error) {
    console.error('[PostExtraction] Exception saving posts:', error);
    result.errors = posts.length;
    return result;
  }
}

export async function processPostResults(
  job: DbExtractionJob,
  posts: PostItem[],
  providerName?: string,
  updateScheduleTimestamp: boolean = true
): Promise<boolean> {
  const resolvedProviderName = providerName || await getProviderNameById(job.provider_id || '');
  const postsCount = posts.length;

  try {
    const saveResult = await savePostsForProfile(job.profile_id, posts);
    
    console.log(`[PostExtraction] Save result - New: ${saveResult.saved}, Duplicates: ${saveResult.duplicates}, Errors: ${saveResult.errors}`);
    
    if (saveResult.errors > 0) {
      throw new Error(`Failed to save ${saveResult.errors} posts`);
    }
    
    if (updateScheduleTimestamp) {
      const updateData: UpdateProfileInput = {
        last_posts_synced_at: new Date().toISOString()
      };
      
      await updateProfile(job.profile_id, updateData);
    }
    
    await updateExtractionJob(job.id, {
      status: 'completed',
      completed_at: new Date().toISOString()
    });
    
    await createPostExtractionLog(job.profile_id, 'success', resolvedProviderName, postsCount);
    
    console.log(`[PostExtraction] Successfully processed ${postsCount} posts (${saveResult.saved} new, ${saveResult.duplicates} updated) for profile:`, job.profile_id);
    return true;
  } catch (error) {
    console.error('Failed to process post results:', error);
    const errorMsg = error instanceof Error ? error.message : 'Failed to process post results';
    await updateExtractionJob(job.id, {
      status: 'failed',
      error_message: errorMsg,
      completed_at: new Date().toISOString()
    });
    await createPostExtractionLog(job.profile_id, 'failed', resolvedProviderName, 0, errorMsg);
    return false;
  }
}
