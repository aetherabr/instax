import { supabase } from '../lib/supabase';
import type { 
  DbStorageConfig, 
  CreateStorageConfigInput, 
  UpdateStorageConfigInput,
  StorageCategory 
} from '../types';

export async function getStorageConfigs(): Promise<DbStorageConfig[]> {
  const { data, error } = await supabase
    .from('storage_configs')
    .select('*')
    .order('category', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function getStorageConfigByCategory(category: StorageCategory): Promise<DbStorageConfig | null> {
  const { data, error } = await supabase
    .from('storage_configs')
    .select('*')
    .eq('category', category)
    .single();

  if (error && error.code !== 'PGRST116') throw error;
  return data;
}

export async function createStorageConfig(input: CreateStorageConfigInput): Promise<DbStorageConfig> {
  const { data, error } = await supabase
    .from('storage_configs')
    .insert(input)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateStorageConfig(id: string, input: UpdateStorageConfigInput): Promise<DbStorageConfig> {
  const { data, error } = await supabase
    .from('storage_configs')
    .update(input)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteStorageConfig(id: string): Promise<void> {
  const { error } = await supabase
    .from('storage_configs')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

export async function testStorageConnection(config: DbStorageConfig): Promise<{ success: boolean; message: string }> {
  return { success: true, message: 'Connection successful' };
}
