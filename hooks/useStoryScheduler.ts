import { useEffect, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { triggerStoryExtraction } from '../services/storyExtractionService';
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

function shouldUpdateStories(profile: DbProfile): boolean {
  if (profile.status !== 'ACTIVE') return false;
  if (!profile.content_formats.includes('STORY')) return false;
  
  const lastSynced = profile.last_story_synced_at;
  if (!lastSynced) return true;
  
  const frequencyMs = getFrequencyMilliseconds(profile.frequency_stories);
  const lastSyncedTime = new Date(lastSynced).getTime();
  const now = Date.now();
  
  return (now - lastSyncedTime) >= frequencyMs;
}

async function getActiveProfilesWithStories(): Promise<DbProfile[]> {
  if (!supabase) return [];
  
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('status', 'ACTIVE')
    .contains('content_formats', ['STORY']);
  
  if (error) {
    console.error('Failed to fetch active profiles with stories:', error);
    return [];
  }
  
  return data || [];
}

const COOLDOWN_MINUTES = 5;

async function hasRecentOrProcessingStoryJob(profile: DbProfile): Promise<boolean> {
  if (!supabase) return false;
  
  const cooldownTime = new Date(Date.now() - COOLDOWN_MINUTES * 60 * 1000);
  
  if (profile.last_story_extraction_started_at) {
    const startedAt = new Date(profile.last_story_extraction_started_at);
    if (startedAt > cooldownTime) {
      return true;
    }
  }
  
  const { data: providers } = await supabase
    .from('api_providers')
    .select('id')
    .eq('category', 'STORY');
  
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
    console.error('Failed to check processing story jobs:', procError);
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
    console.error('Failed to check recent story jobs:', recentError);
    return false;
  }
  
  return (recentJobs?.length || 0) > 0;
}

export function useStoryScheduler(enabled: boolean = true) {
  const schedulerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isRunningRef = useRef(false);

  const checkAndTriggerExtractions = useCallback(async () => {
    if (isRunningRef.current || !enabled) return;
    
    try {
      isRunningRef.current = true;
      
      const profiles = await getActiveProfilesWithStories();
      
      for (const profile of profiles) {
        if (shouldUpdateStories(profile)) {
          const hasRecentJob = await hasRecentOrProcessingStoryJob(profile);
          if (!hasRecentJob) {
            console.log(`[StoryScheduler] Triggering story extraction for profile: ${profile.username}`);
            await triggerStoryExtraction(profile.username, profile.id);
          }
        }
      }
    } catch (error) {
      console.error('Error in story scheduler:', error);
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
