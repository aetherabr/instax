import { createTransformPipeline } from '../transformer';
import { getProfileMapping } from '../registry';
import { CanonicalProfileSchema, type CanonicalProfile } from '../canonical-schemas';
import type { UpdateProfileInput } from '../../types';

export interface ProfileAdapterResult {
  success: boolean;
  profile: CanonicalProfile | null;
  errors: Array<{
    field: string;
    message: string;
  }>;
  warnings: string[];
}

export function adaptProfileResponse(
  apiResponse: unknown,
  providerId?: string
): ProfileAdapterResult {
  const mapping = getProfileMapping(providerId || 'brightdata-instagram-scraper');
  
  if (!mapping) {
    return {
      success: false,
      profile: null,
      errors: [{ field: 'provider', message: 'No mapping found for provider' }],
      warnings: [],
    };
  }
  
  const pipeline = createTransformPipeline(mapping, CanonicalProfileSchema);
  const { items, errors } = pipeline.transform(apiResponse);
  
  if (items.length === 0) {
    return {
      success: false,
      profile: null,
      errors: errors.length > 0 
        ? errors[0].errors?.map(e => ({ field: e.field, message: e.message })) || []
        : [{ field: 'data', message: 'No profile data found in response' }],
      warnings: [],
    };
  }
  
  return {
    success: true,
    profile: items[0] as CanonicalProfile,
    errors: [],
    warnings: [],
  };
}

export function canonicalToUpdateProfileInput(
  canonical: CanonicalProfile,
  profilePicUrl?: string | null
): UpdateProfileInput {
  return {
    instagram_id: canonical.instagram_id ?? null,
    facebook_id: canonical.facebook_id ?? null,
    full_name: canonical.full_name ?? null,
    bio: canonical.bio ?? null,
    profile_pic_url: profilePicUrl ?? canonical.profile_pic_url ?? null,
    external_url: canonical.external_url ?? null,
    followers_count: canonical.followers_count ?? null,
    following_count: canonical.following_count ?? null,
    posts_count: canonical.posts_count ?? null,
    engagement_rate: canonical.engagement_rate ?? null,
    is_verified: canonical.is_verified ?? false,
    is_private: canonical.is_private ?? false,
    last_synced_at: new Date().toISOString(),
  };
}

export function getOriginalProfilePicUrl(canonical: CanonicalProfile): string | null {
  return canonical.profile_pic_url ?? null;
}
