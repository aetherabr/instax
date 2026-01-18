import { useEffect, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { triggerPostExtraction } from '../services/postExtractionService';
import type { DbProfile, FrequencyLevel } from '../types';

const SCHEDULER_INTERVAL = 60000;

function getFrequencyMilliseconds(frequency: FrequencyLevel): number {
  switch (frequency) {
    case 'HIGH':
      return 6 * 60 * 60 * 1000;
    case 'MEDIUM':
      return 12 * 60 * 60 * 1000;
    case 'LOW':
    default:
      return 24 * 60 * 60 * 1000;
  }
}

function shouldUpdatePosts(profile: DbProfile): boolean {
  if (profile.status !== 'ACTIVE') return false;
  if (!profile.content_formats.includes('POST')) return false;
  
  const lastSynced = profile.last_posts_synced_at;
  if (!lastSynced) return true;
  
  const frequencyMs = getFrequencyMilliseconds(profile.frequency_posts);
  const lastSyncedTime = new Date(lastSynced).getTime();
  const now = Date.now();
  
  return (now - lastSyncedTime) >= frequencyMs;
}

async function getActiveProfilesWithPosts(): Promise<DbProfile[]> {
  if (!supabase) return [];
  
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('status', 'ACTIVE')
    .contains('content_formats', ['POST']);
  
  if (error) {
    console.error('Failed to fetch active profiles with posts:', error);
    return [];
  }
  
  return data || [];
}

const COOLDOWN_MINUTES = 5;

async function hasRecentOrProcessingPostJob(profile: DbProfile): Promise<boolean> {
  if (!supabase) return false;
  
  const cooldownTime = new Date(Date.now() - COOLDOWN_MINUTES * 60 * 1000);
  
  if (profile.last_post_extraction_started_at) {
    const startedAt = new Date(profile.last_post_extraction_started_at);
    if (startedAt > cooldownTime) {
      return true;
    }
  }
  
  const { data: providers } = await supabase
    .from('api_providers')
    .select('id')
    .eq('category', 'POST');
  
  if (!providers || providers.length === 0) return false;
  
  const providerIds = providers.map(p => p.id);
  
  const { data: processingJobs, error: procError } = await supabase
    .from('extraction_jobs')
    .select('id')
    .eq('profile_id', profile.id)
    .eq('status', 'processing')
    .in('provider_id', providerIds)
    .limit(1);
  
  if (procError) {
    console.error('Failed to check processing post jobs:', procError);
    return false;
  }
  
  if ((processingJobs?.length || 0) > 0) return true;
  
  const cooldownTimeStr = cooldownTime.toISOString();
  
  const { data: recentJobs, error: recentError } = await supabase
    .from('extraction_jobs')
    .select('id')
    .eq('profile_id', profile.id)
    .in('status', ['completed', 'failed'])
    .in('provider_id', providerIds)
    .gte('completed_at', cooldownTimeStr)
    .limit(1);
  
  if (recentError) {
    console.error('Failed to check recent post jobs:', recentError);
    return false;
  }
  
  return (recentJobs?.length || 0) > 0;
}

export function usePostScheduler(enabled: boolean = true) {
  const schedulerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isRunningRef = useRef(false);

  const checkAndTriggerExtractions = useCallback(async () => {
    if (isRunningRef.current || !enabled) return;
    
    try {
      isRunningRef.current = true;
      
      const profiles = await getActiveProfilesWithPosts();
      
      for (const profile of profiles) {
        if (shouldUpdatePosts(profile)) {
          const hasRecentJob = await hasRecentOrProcessingPostJob(profile);
          if (!hasRecentJob) {
            console.log(`[PostScheduler] Triggering post extraction for profile: ${profile.username}`);
            await triggerPostExtraction(profile.username, profile.id);
          }
        }
      }
    } catch (error) {
      console.error('Error in post scheduler:', error);
    } finally {
      isRunningRef.current = false;
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      if (schedulerRef.current) {
        clearInterval(schedulerRef.current);
        schedulerRef.current = null;
      }
      return;
    }

    checkAndTriggerExtractions();
    
    schedulerRef.current = setInterval(checkAndTriggerExtractions, SCHEDULER_INTERVAL);

    return () => {
      if (schedulerRef.current) {
        clearInterval(schedulerRef.current);
      }
    };
  }, [checkAndTriggerExtractions, enabled]);

  return { triggerCheck: checkAndTriggerExtractions };
}
