import { supabase } from '../lib/supabase';
import type { 
  DbExtractionJob, 
  CreateExtractionJobInput, 
  UpdateExtractionJobInput,
  ExtractionJobStatus 
} from '../types';

export async function createExtractionJob(input: CreateExtractionJobInput): Promise<DbExtractionJob> {
  if (!supabase) {
    throw new Error('Supabase not configured');
  }
  const { data, error } = await supabase
    .from('extraction_jobs')
    .insert({
      profile_id: input.profile_id,
      provider_id: input.provider_id || null,
      snapshot_id: input.snapshot_id || null,
      status: input.status || 'pending'
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create extraction job: ${error.message}`);
  }

  return data;
}

export async function updateExtractionJob(id: string, input: UpdateExtractionJobInput): Promise<DbExtractionJob> {
  if (!supabase) {
    throw new Error('Supabase not configured');
  }
  const { data, error } = await supabase
    .from('extraction_jobs')
    .update(input)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update extraction job: ${error.message}`);
  }

  return data;
}

export async function getJobsByStatus(status: ExtractionJobStatus): Promise<DbExtractionJob[]> {
  if (!supabase) {
    console.warn('Supabase not configured');
    return [];
  }
  const { data, error } = await supabase
    .from('extraction_jobs')
    .select('*')
    .eq('status', status)
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch extraction jobs: ${error.message}`);
  }

  return data || [];
}

export async function getPendingJobs(): Promise<DbExtractionJob[]> {
  return getJobsByStatus('pending');
}

export async function getProcessingJobs(): Promise<DbExtractionJob[]> {
  return getJobsByStatus('processing');
}

export async function getJobsByProfileId(profileId: string): Promise<DbExtractionJob[]> {
  if (!supabase) {
    console.warn('Supabase not configured');
    return [];
  }
  const { data, error } = await supabase
    .from('extraction_jobs')
    .select('*')
    .eq('profile_id', profileId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch extraction jobs: ${error.message}`);
  }

  return data || [];
}

export async function getLatestJobByProfileId(profileId: string): Promise<DbExtractionJob | null> {
  if (!supabase) {
    console.warn('Supabase not configured');
    return null;
  }
  const { data, error } = await supabase
    .from('extraction_jobs')
    .select('*')
    .eq('profile_id', profileId)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw new Error(`Failed to fetch extraction job: ${error.message}`);
  }

  return data;
}
