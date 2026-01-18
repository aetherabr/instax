import type { ProviderMapping } from './types';
import { RAPIDAPI_STORY_MAPPING } from './story/rapidapi.mapping';
import { BRIGHTDATA_PROFILE_MAPPING } from './profile/brightdata.mapping';
import { BRIGHTDATA_POST_MAPPING } from './post/brightdata.mapping';

const STORY_MAPPINGS: Record<string, ProviderMapping<Record<string, unknown>>> = {
  'rapidapi-instagram-scraper': RAPIDAPI_STORY_MAPPING as ProviderMapping<Record<string, unknown>>,
};

const PROFILE_MAPPINGS: Record<string, ProviderMapping<Record<string, unknown>>> = {
  'brightdata-instagram-scraper': BRIGHTDATA_PROFILE_MAPPING as ProviderMapping<Record<string, unknown>>,
};

const POST_MAPPINGS: Record<string, ProviderMapping<Record<string, unknown>>> = {
  'brightdata-posts': BRIGHTDATA_POST_MAPPING as ProviderMapping<Record<string, unknown>>,
};

export function getStoryMapping(providerId: string): ProviderMapping<Record<string, unknown>> | null {
  return STORY_MAPPINGS[providerId] || Object.values(STORY_MAPPINGS)[0] || null;
}

export function getProfileMapping(providerId: string): ProviderMapping<Record<string, unknown>> | null {
  return PROFILE_MAPPINGS[providerId] || Object.values(PROFILE_MAPPINGS)[0] || null;
}

export function getPostMapping(providerId: string): ProviderMapping<Record<string, unknown>> | null {
  return POST_MAPPINGS[providerId] || Object.values(POST_MAPPINGS)[0] || null;
}

export function getAllMappings() {
  return {
    story: STORY_MAPPINGS,
    profile: PROFILE_MAPPINGS,
    post: POST_MAPPINGS,
  };
}

export function getMappingDocumentation(extractionType: 'STORY' | 'PROFILE' | 'POST'): Array<{
  providerId: string;
  providerName: string;
  version: string;
  fieldNotes: Record<string, string>;
}> {
  const mappings = extractionType === 'STORY' ? STORY_MAPPINGS 
    : extractionType === 'PROFILE' ? PROFILE_MAPPINGS 
    : POST_MAPPINGS;
  
  return Object.values(mappings).map(m => ({
    providerId: m.providerId,
    providerName: m.providerName,
    version: m.version,
    fieldNotes: m.documentation.fieldNotes || {},
  }));
}
