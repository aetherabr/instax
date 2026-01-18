import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { 
  DbProfile, 
  ProfileStatus, 
  CreateProfileInput, 
  UpdateProfileInput 
} from '../types';

export async function getProfiles(): Promise<DbProfile[]> {
  if (!supabase) {
    console.warn('Supabase not configured');
    return [];
  }
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch profiles: ${error.message}`);
  }

  return data || [];
}

export async function getProfileById(id: string): Promise<DbProfile | null> {
  if (!supabase) {
    console.warn('Supabase not configured');
    return null;
  }
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }
    throw new Error(`Failed to fetch profile: ${error.message}`);
  }

  return data;
}

export async function createProfile(input: CreateProfileInput): Promise<DbProfile> {
  if (!supabase) {
    throw new Error('Supabase not configured');
  }
  const { data, error } = await supabase
    .from('profiles')
    .insert({
      username: input.username,
      content_formats: input.content_formats,
      frequency_stories: input.frequency_stories,
      frequency_posts: input.frequency_posts,
      frequency_profile: input.frequency_profile,
      status: 'ACTIVE',
      is_verified: false,
      is_private: false
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create profile: ${error.message}`);
  }

  return data;
}

export async function updateProfile(id: string, input: UpdateProfileInput): Promise<DbProfile> {
  if (!supabase) {
    throw new Error('Supabase not configured');
  }
  const { data, error } = await supabase
    .from('profiles')
    .update({
      ...input,
      updated_at: new Date().toISOString()
    })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update profile: ${error.message}`);
  }

  return data;
}

export async function deleteProfile(id: string): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase not configured');
  }
  const { error } = await supabase
    .from('profiles')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`Failed to delete profile: ${error.message}`);
  }
}

export async function updateProfileStatus(id: string, status: ProfileStatus): Promise<DbProfile> {
  if (!supabase) {
    throw new Error('Supabase not configured');
  }
  const { data, error } = await supabase
    .from('profiles')
    .update({ 
      status,
      updated_at: new Date().toISOString()
    })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update profile status: ${error.message}`);
  }

  return data;
}
