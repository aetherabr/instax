import { StorageCategory } from '../types';

const SUPABASE_URL = 'https://nnuhldbqczuszwgwsysd.supabase.co';
const EDGE_FUNCTION_URL = `${SUPABASE_URL}/functions/v1/r2-upload`;

interface R2UploadResponse {
  success: boolean;
  url?: string;
  fileName?: string;
  error?: string;
}

export async function uploadProfileImage(profileId: string, imageUrl: string): Promise<string | null> {
  return uploadImage('PROFILE', profileId, imageUrl);
}

export async function uploadStoryImage(profileId: string, imageUrl: string): Promise<string | null> {
  return uploadMedia('STORY', profileId, imageUrl);
}

export async function uploadStoryVideo(profileId: string, videoUrl: string): Promise<string | null> {
  return uploadMedia('STORY', profileId, videoUrl);
}

export async function uploadStoryThumbnail(profileId: string, thumbnailUrl: string): Promise<string | null> {
  return uploadMedia('STORY', profileId, thumbnailUrl);
}

export async function uploadPostImage(profileId: string, imageUrl: string): Promise<string | null> {
  return uploadImage('POST', profileId, imageUrl);
}

async function uploadImage(
  category: StorageCategory,
  profileId: string,
  imageUrl: string
): Promise<string | null> {
  return uploadMedia(category, profileId, imageUrl);
}

async function uploadMedia(
  category: StorageCategory,
  profileId: string,
  mediaUrl: string
): Promise<string | null> {
  try {
    const response = await fetch(EDGE_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'upload',
        category,
        profileId,
        imageUrl: mediaUrl,
      }),
    });

    const data: R2UploadResponse = await response.json();

    if (!response.ok || data.error) {
      console.error(`[R2] Upload failed for ${category}:`, data.error || `HTTP ${response.status}`);
      return mediaUrl;
    }

    if (data.success && data.url) {
      console.log(`[R2] ${category} media uploaded successfully:`, data.url);
      return data.url;
    }

    return mediaUrl;
  } catch (error) {
    console.error(`[R2] Upload error for ${category}:`, error);
    return mediaUrl;
  }
}

export async function deleteImage(category: StorageCategory, profileId: string, fileName: string): Promise<boolean> {
  console.warn('R2 delete not implemented yet. TODO: Implement server-side delete');
  return false;
}
