import { supabase } from '../lib/supabase';
import type { 
  DbApiProvider, 
  ApiCategory, 
  CreateApiProviderInput, 
  UpdateApiProviderInput 
} from '../types';

export async function getProviders(): Promise<DbApiProvider[]> {
  if (!supabase) {
    console.warn('Supabase not configured');
    return [];
  }
  const { data, error } = await supabase
    .from('api_providers')
    .select('*')
    .order('priority', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch API providers: ${error.message}`);
  }

  return data || [];
}

export async function getProvidersByCategory(category: ApiCategory): Promise<DbApiProvider[]> {
  if (!supabase) {
    console.warn('Supabase not configured');
    return [];
  }
  const { data, error } = await supabase
    .from('api_providers')
    .select('*')
    .eq('category', category)
    .order('priority', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch API providers by category: ${error.message}`);
  }

  return data || [];
}

export async function getActiveProviderByCategory(category: ApiCategory): Promise<DbApiProvider | null> {
  if (!supabase) {
    console.warn('Supabase not configured');
    return null;
  }
  const { data, error } = await supabase
    .from('api_providers')
    .select('*')
    .eq('category', category)
    .eq('is_active', true)
    .order('priority', { ascending: true })
    .limit(1)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw new Error(`Failed to fetch active provider: ${error.message}`);
  }

  return data;
}

export async function createProvider(input: CreateApiProviderInput): Promise<DbApiProvider> {
  if (!supabase) {
    throw new Error('Supabase not configured');
  }
  const { data, error } = await supabase
    .from('api_providers')
    .insert({
      name: input.name,
      category: input.category,
      priority: input.priority,
      endpoint: input.endpoint,
      api_key_env: input.api_key_env || null,
      api_key: input.api_key || null,
      rate_limit: input.rate_limit || null,
      is_active: input.is_active ?? true
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create API provider: ${error.message}`);
  }

  return data;
}

export async function updateProvider(id: string, input: UpdateApiProviderInput): Promise<DbApiProvider> {
  if (!supabase) {
    throw new Error('Supabase not configured');
  }
  const { data, error } = await supabase
    .from('api_providers')
    .update({
      ...input,
      updated_at: new Date().toISOString()
    })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update API provider: ${error.message}`);
  }

  return data;
}

export async function deleteProvider(id: string): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase not configured');
  }
  const { error } = await supabase
    .from('api_providers')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`Failed to delete API provider: ${error.message}`);
  }
}
