import { supabase } from '../lib/supabase';
import type { DbExtractionLog, CreateExtractionLogInput } from '../types';

export async function getLogsByProfileId(profileId: string): Promise<DbExtractionLog[]> {
  if (!supabase) {
    console.warn('Supabase not configured');
    return [];
  }
  const { data, error } = await supabase
    .from('extraction_logs')
    .select('*')
    .eq('profile_id', profileId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch extraction logs: ${error.message}`);
  }

  return data || [];
}

export async function getRecentLogs(limit: number = 50): Promise<DbExtractionLog[]> {
  if (!supabase) {
    console.warn('Supabase not configured');
    return [];
  }
  const { data, error } = await supabase
    .from('extraction_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Failed to fetch recent logs: ${error.message}`);
  }

  return data || [];
}

export interface ProfileLogStats {
  profileId: string;
  storiesItems: number;
  postsItems: number;
}

export async function getUniqueMediaCountsForProfiles(profileIds: string[]): Promise<Map<string, ProfileLogStats>> {
  if (!supabase || profileIds.length === 0) {
    return new Map();
  }

  const statsMap = new Map<string, ProfileLogStats>();
  
  profileIds.forEach(id => {
    statsMap.set(id, { profileId: id, storiesItems: 0, postsItems: 0 });
  });

  // Get counts per profile using individual count queries (bypasses row limit)
  const countPromises = profileIds.flatMap(profileId => [
    supabase
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .eq('profile_id', profileId)
      .then(result => ({ type: 'posts' as const, profileId, count: result.count || 0 })),
    supabase
      .from('stories')
      .select('id', { count: 'exact', head: true })
      .eq('profile_id', profileId)
      .then(result => ({ type: 'stories' as const, profileId, count: result.count || 0 }))
  ]);

  const results = await Promise.all(countPromises);
  
  results.forEach(({ type, profileId, count }) => {
    const stats = statsMap.get(profileId);
    if (stats) {
      if (type === 'posts') {
        stats.postsItems = count;
      } else {
        stats.storiesItems = count;
      }
    }
  });

  return statsMap;
}

export async function getUniqueMediaCountsForProfile(profileId: string): Promise<{ storiesCount: number; postsCount: number }> {
  if (!supabase) {
    return { storiesCount: 0, postsCount: 0 };
  }

  const [postsResult, storiesResult] = await Promise.all([
    supabase.from('posts').select('id', { count: 'exact', head: true }).eq('profile_id', profileId),
    supabase.from('stories').select('id', { count: 'exact', head: true }).eq('profile_id', profileId)
  ]);

  return {
    postsCount: postsResult.count || 0,
    storiesCount: storiesResult.count || 0
  };
}

export async function getLogStatsForProfiles(profileIds: string[]): Promise<Map<string, ProfileLogStats>> {
  return getUniqueMediaCountsForProfiles(profileIds);
}

export async function createLog(input: CreateExtractionLogInput): Promise<DbExtractionLog> {
  if (!supabase) {
    throw new Error('Supabase not configured');
  }
  const { data, error } = await supabase
    .from('extraction_logs')
    .insert({
      profile_id: input.profile_id,
      extraction_date: input.extraction_date,
      extraction_time: input.extraction_time,
      extraction_type: input.extraction_type,
      items_count: input.items_count,
      storage_path: input.storage_path || null,
      status: input.status,
      api_provider: input.api_provider || null,
      error_message: input.error_message || null
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create extraction log: ${error.message}`);
  }

  return data;
}
