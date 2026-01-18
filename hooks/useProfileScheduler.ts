import { useEffect, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { triggerProfileExtraction } from '../services/profileExtractionService';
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

function shouldUpdateProfile(profile: DbProfile): boolean {
  if (profile.status !== 'ACTIVE') return false;
  
  const lastSynced = profile.last_synced_at;
  if (!lastSynced) return true;
  
  const frequencyMs = getFrequencyMilliseconds(profile.frequency_profile);
  const lastSyncedTime = new Date(lastSynced).getTime();
  const now = Date.now();
  
  return (now - lastSyncedTime) >= frequencyMs;
}

async function getActiveProfiles(): Promise<DbProfile[]> {
  if (!supabase) return [];
  
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('status', 'ACTIVE');
  
  if (error) {
    console.error('Failed to fetch active profiles:', error);
    return [];
  }
  
  return data || [];
}

async function hasProcessingJob(profileId: string): Promise<boolean> {
  if (!supabase) return false;
  
  const { data, error } = await supabase
    .from('extraction_jobs')
    .select('id')
    .eq('profile_id', profileId)
    .eq('status', 'processing')
    .limit(1);
  
  if (error) {
    console.error('Failed to check processing jobs:', error);
    return false;
  }
  
  return (data?.length || 0) > 0;
}

export function useProfileScheduler(enabled: boolean = true) {
  const schedulerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isRunningRef = useRef(false);

  const checkAndTriggerExtractions = useCallback(async () => {
    if (isRunningRef.current || !enabled) return;
    
    try {
      isRunningRef.current = true;
      
      const profiles = await getActiveProfiles();
      
      for (const profile of profiles) {
        if (shouldUpdateProfile(profile)) {
          const hasJob = await hasProcessingJob(profile.id);
          if (!hasJob) {
            console.log(`[Scheduler] Triggering extraction for profile: ${profile.username}`);
            await triggerProfileExtraction(profile.username, profile.id);
          }
        }
      }
    } catch (error) {
      console.error('Error in profile scheduler:', error);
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
