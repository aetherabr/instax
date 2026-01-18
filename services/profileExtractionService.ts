import { createExtractionJob, updateExtractionJob } from './extractionJobService';
import { updateProfile, getProfileById } from './profileService';
import { createLog } from './extractionLogService';
import { triggerStoryExtraction } from './storyExtractionService';
import { triggerPostExtraction } from './postExtractionService';
import { supabase } from '../lib/supabase';
import type { DbExtractionJob, UpdateProfileInput, CreateExtractionLogInput } from '../types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://nnuhldbqczuszwgwsysd.supabase.co';
const EDGE_FUNCTION_URL = `${SUPABASE_URL}/functions/v1/bright-data-proxy`;

interface BrightDataTriggerResponse {
  snapshot_id: string;
  status?: string;
}

interface BrightDataProgressResponse {
  status: string;
  progress?: number;
}

interface BrightDataProfileResult {
  pk?: string;
  id?: string;
  account?: string;
  username?: string;
  full_name?: string;
  biography?: string;
  profile_pic_url?: string;
  profile_pic_url_hd?: string;
  external_url?: string;
  follower_count?: number;
  following_count?: number;
  media_count?: number;
  followers?: number;
  following?: number;
  posts_count?: number;
  is_verified?: boolean;
  is_private?: boolean;
  is_business_account?: boolean;
  is_professional_account?: boolean;
  fbid?: string;
  category_name?: string;
  avg_engagement?: number;
}

interface ProviderInfo {
  id: string;
  name: string;
}

async function getProviderInfo(): Promise<ProviderInfo | null> {
  if (!supabase) return null;
  
  const { data, error } = await supabase
    .from('api_providers')
    .select('id, name')
    .eq('category', 'PROFILE')
    .eq('is_active', true)
    .order('priority', { ascending: true })
    .limit(1)
    .single();
  
  if (error || !data) return null;
  return { id: data.id, name: data.name };
}

export async function triggerProfileExtraction(username: string, profileId: string): Promise<DbExtractionJob | null> {
  const providerInfo = await getProviderInfo();
  
  if (!providerInfo) {
    console.error('No active PROFILE provider found');
    return null;
  }

  try {
    const response = await fetch(EDGE_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'trigger',
        username: username
      })
    });

    const data = await response.json();

    if (!response.ok || data.error) {
      console.error('Bright Data trigger failed:', data.error || data);
      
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
      snapshot_id: data.snapshot_id,
      status: 'processing'
    });

    return job;
  } catch (error) {
    console.error('Error triggering profile extraction:', error);
    
    const providerInfo = await getProviderInfo();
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

export async function checkJobProgress(snapshotId: string): Promise<BrightDataProgressResponse> {
  const response = await fetch(EDGE_FUNCTION_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      action: 'progress',
      snapshot_id: snapshotId
    })
  });

  const data = await response.json();

  if (!response.ok || data.error) {
    throw new Error(data.error || `Failed to check progress: ${response.status}`);
  }

  return data;
}

export async function fetchJobResults(snapshotId: string, profileId?: string): Promise<BrightDataProfileResult[]> {
  const response = await fetch(EDGE_FUNCTION_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      action: 'fetch',
      snapshot_id: snapshotId,
      profile_id: profileId
    })
  });

  const data = await response.json();

  if (!response.ok || data.error) {
    throw new Error(data.error || `Failed to fetch results: ${response.status}`);
  }

  return Array.isArray(data) ? data : [data];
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

async function createProfileExtractionLog(
  profileId: string,
  status: 'success' | 'failed',
  providerName: string,
  errorMessage?: string
): Promise<void> {
  const now = new Date();
  const logInput = {
    profile_id: profileId,
    extraction_date: now.toISOString().split('T')[0],
    extraction_time: now.toTimeString().split(' ')[0],
    extraction_type: 'PROFILE' as const,
    items_count: status === 'success' ? 1 : 0,
    status: status as 'success' | 'failed',
    api_provider: providerName,
    error_message: errorMessage || null
  };
  
  try {
    await createLog(logInput);
    console.log('[ProfileExtraction] Log created successfully for profile:', profileId);
  } catch (error) {
    const errorDetails = error instanceof Error 
      ? { message: error.message, stack: error.stack }
      : String(error);
    console.error('Failed to create profile extraction log:', errorDetails);
  }
}

export async function processExtractionResults(
  job: DbExtractionJob,
  results: BrightDataProfileResult[],
  uploadProfileImage: (profileId: string, imageUrl: string) => Promise<string | null>
): Promise<boolean> {
  const providerName = await getProviderNameById(job.provider_id || '');
  
  if (!results || results.length === 0) {
    await updateExtractionJob(job.id, {
      status: 'failed',
      error_message: 'No results returned from API',
      completed_at: new Date().toISOString()
    });
    await createProfileExtractionLog(job.profile_id, 'failed', providerName, 'No results returned from API');
    return false;
  }

  const profileData = results[0];
  
  let profilePicUrl: string | null = null;
  const originalImageUrl = profileData.profile_pic_url_hd || profileData.profile_pic_url;
  
  if (originalImageUrl) {
    // Check if image was already uploaded by Edge Function (R2 URL)
    if (originalImageUrl.includes('r2.cloudflarestorage.com') || 
        originalImageUrl.includes('profiles/') ||
        originalImageUrl.startsWith('https://pub-')) {
      console.log('[ProcessExtraction] Image already uploaded to R2:', originalImageUrl);
      profilePicUrl = originalImageUrl;
    } else {
      // Fallback: try to upload from frontend (may fail if URL expired)
      try {
        profilePicUrl = await uploadProfileImage(job.profile_id, originalImageUrl);
      } catch (error) {
        console.error('Failed to upload profile image:', error);
        profilePicUrl = originalImageUrl;
      }
    }
  }

  const updateData: UpdateProfileInput = {
    instagram_id: profileData.id || profileData.pk || null,
    facebook_id: profileData.fbid || null,
    full_name: profileData.full_name || null,
    bio: profileData.biography || null,
    profile_pic_url: profilePicUrl,
    external_url: profileData.external_url || null,
    followers_count: profileData.followers ?? profileData.follower_count ?? null,
    following_count: profileData.following ?? profileData.following_count ?? null,
    posts_count: profileData.posts_count ?? profileData.media_count ?? null,
    engagement_rate: profileData.avg_engagement ?? null,
    is_verified: profileData.is_verified ?? false,
    is_private: profileData.is_private ?? false,
    last_synced_at: new Date().toISOString()
  };

  try {
    await updateProfile(job.profile_id, updateData);
    
    await updateExtractionJob(job.id, {
      status: 'completed',
      completed_at: new Date().toISOString()
    });
    
    await createProfileExtractionLog(job.profile_id, 'success', providerName);
    
    // Trigger story and post extraction after profile extraction completes
    try {
      const profile = await getProfileById(job.profile_id);
      if (profile) {
        if (profile.content_formats.includes('STORY')) {
          console.log('[ProfileExtraction] Chaining story extraction for profile:', profile.username);
          await triggerStoryExtraction(profile.username, profile.id);
        }
        if (profile.content_formats.includes('POST')) {
          console.log('[ProfileExtraction] Chaining post extraction for profile:', profile.username);
          await triggerPostExtraction(profile.username, profile.id);
        }
      }
    } catch (chainError) {
      console.error('[ProfileExtraction] Failed to chain story/post extraction:', chainError);
      // Don't fail the profile extraction if chained extractions fail
    }
    
    return true;
  } catch (error) {
    console.error('Failed to update profile:', error);
    const errorMsg = error instanceof Error ? error.message : 'Failed to update profile';
    await updateExtractionJob(job.id, {
      status: 'failed',
      error_message: errorMsg,
      completed_at: new Date().toISOString()
    });
    await createProfileExtractionLog(job.profile_id, 'failed', providerName, errorMsg);
    return false;
  }
}
