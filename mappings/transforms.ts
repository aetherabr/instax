export type TransformFn = (value: unknown, rawData: Record<string, unknown>) => unknown;

export const TRANSFORMS: Record<string, TransformFn> = {
  toString: (value) => {
    if (value === null || value === undefined) return null;
    return String(value);
  },

  toNumber: (value) => {
    if (value === null || value === undefined) return null;
    const num = Number(value);
    return isNaN(num) ? null : num;
  },

  toBoolean: (value) => {
    if (value === null || value === undefined) return false;
    return Boolean(value);
  },

  unixSecondsToIso: (value) => {
    if (value === null || value === undefined) return null;
    const ts = typeof value === 'number' ? value : parseInt(String(value), 10);
    if (isNaN(ts)) return null;
    const date = ts > 10000000000 ? new Date(ts) : new Date(ts * 1000);
    return date.toISOString();
  },

  unixMsToIso: (value) => {
    if (value === null || value === undefined) return null;
    const ts = typeof value === 'number' ? value : parseInt(String(value), 10);
    if (isNaN(ts)) return null;
    return new Date(ts).toISOString();
  },

  deviceTimestampToIso: (value) => {
    if (value === null || value === undefined) return null;
    const ts = typeof value === 'number' ? value : parseInt(String(value), 10);
    if (isNaN(ts)) return null;
    return new Date(ts / 1000).toISOString();
  },

  deviceTimestampToUnix: (value) => {
    if (value === null || value === undefined) return null;
    const ts = typeof value === 'number' ? value : parseInt(String(value), 10);
    if (isNaN(ts)) return null;
    return Math.floor(ts / 1000000);
  },

  extractFirstImageUrl: (value) => {
    if (!value) return null;
    if (typeof value === 'string') return value;
    if (typeof value === 'object') {
      const obj = value as { items?: Array<{ url?: string }> };
      if (obj.items && obj.items.length > 0 && obj.items[0].url) {
        return obj.items[0].url;
      }
    }
    return null;
  },

  extractFirstVideoUrl: (value) => {
    if (!value) return null;
    if (typeof value === 'string') return value;
    if (Array.isArray(value) && value.length > 0) {
      const first = value[0] as { url?: string };
      if (first.url) return first.url;
    }
    return null;
  },

  extractSecondImageUrl: (value) => {
    if (!value) return null;
    if (typeof value === 'object') {
      const obj = value as { items?: Array<{ url?: string }> };
      if (obj.items && obj.items.length > 1 && obj.items[1].url) {
        return obj.items[1].url;
      }
      if (obj.items && obj.items.length > 0 && obj.items[0].url) {
        return obj.items[0].url;
      }
    }
    return null;
  },

  extractMentionUsers: (value) => {
    if (!value || !Array.isArray(value) || value.length === 0) return null;
    return value.map((m: Record<string, unknown>) => {
      const user = m.user as Record<string, unknown> | undefined;
      return {
        user_id: (user?.pk ?? user?.id ?? m.user_id) as string | undefined,
        username: (user?.username ?? m.username) as string | undefined,
        full_name: (user?.full_name ?? m.full_name) as string | undefined,
        is_verified: (user?.is_verified ?? m.is_verified) as boolean | undefined,
        position: m.x !== undefined && m.y !== undefined 
          ? { x: m.x as number, y: m.y as number } 
          : undefined,
      };
    });
  },

  extractMusicData: (value) => {
    if (!value || !Array.isArray(value) || value.length === 0) return null;
    const sticker = value[0] as Record<string, unknown>;
    const musicAssetInfo = sticker.music_asset_info as Record<string, unknown> | undefined;
    
    return {
      sticker_id: sticker.id as string | undefined,
      music_asset_info: musicAssetInfo ? {
        audio_id: musicAssetInfo.audio_id as string | undefined,
        title: musicAssetInfo.title as string | undefined,
        display_artist: musicAssetInfo.display_artist as string | undefined,
        artist_id: musicAssetInfo.artist_id as string | undefined,
        ig_username: musicAssetInfo.ig_username as string | undefined,
        duration_in_ms: musicAssetInfo.duration_in_ms as number | undefined,
        is_explicit: musicAssetInfo.is_explicit as boolean | undefined,
        cover_artwork_uri: musicAssetInfo.cover_artwork_uri as string | undefined,
      } : undefined,
      attribution: sticker.attribution as string | undefined,
      start_time_ms: sticker.start_time_ms as number | undefined,
      end_time_ms: sticker.end_time_ms as number | undefined,
    };
  },

  extractInteractiveStickers: (value, rawData) => {
    const stickers: Record<string, unknown> = {};
    let hasAny = false;
    
    const polls = rawData.story_polls as unknown[] | undefined;
    if (polls && polls.length > 0) { stickers.polls = polls; hasAny = true; }
    
    const quizs = rawData.story_quizs as unknown[] | undefined;
    if (quizs && quizs.length > 0) { stickers.quizs = quizs; hasAny = true; }
    
    const questions = rawData.story_questions as unknown[] | undefined;
    if (questions && questions.length > 0) { stickers.questions = questions; hasAny = true; }
    
    const countdowns = rawData.story_countdowns as unknown[] | undefined;
    if (countdowns && countdowns.length > 0) { stickers.countdowns = countdowns; hasAny = true; }
    
    const sliders = rawData.story_sliders as unknown[] | undefined;
    if (sliders && sliders.length > 0) { stickers.sliders = sliders; hasAny = true; }
    
    return hasAny ? stickers : null;
  },

  extractDiscoveryStickers: (value, rawData) => {
    const stickers: Record<string, unknown> = {};
    let hasAny = false;
    
    const hashtags = rawData.story_hashtags as unknown[] | undefined;
    if (hashtags && hashtags.length > 0) { stickers.hashtags = hashtags; hasAny = true; }
    
    const locations = rawData.story_locations as unknown[] | undefined;
    if (locations && locations.length > 0) { stickers.locations = locations; hasAny = true; }
    
    const links = rawData.story_link_stickers as unknown[] | undefined;
    if (links && links.length > 0) { stickers.links = links; hasAny = true; }
    
    return hasAny ? stickers : null;
  },

  extractCommercialData: (value, rawData) => {
    const data: Record<string, unknown> = {};
    let hasAny = false;
    
    const sponsorTags = rawData.sponsor_tags as unknown[] | undefined;
    if (sponsorTags && sponsorTags.length > 0) { data.sponsor_tags = sponsorTags; hasAny = true; }
    
    const productSuggestions = rawData.product_suggestions as unknown[] | undefined;
    if (productSuggestions && productSuggestions.length > 0) { data.product_suggestions = productSuggestions; hasAny = true; }
    
    const storyCta = rawData.story_cta as unknown[] | undefined;
    if (storyCta && storyCta.length > 0) { data.story_cta = storyCta; hasAny = true; }
    
    const fundraiserTag = rawData.fundraiser_tag as Record<string, unknown> | undefined;
    if (fundraiserTag && typeof fundraiserTag === 'object') { data.fundraiser = fundraiserTag; hasAny = true; }
    
    return hasAny ? data : null;
  },

  passthrough: (value) => value,

  extractSourceId: (value, rawData) => {
    if (value && typeof value === 'string') return value;
    const pk = rawData.pk;
    if (pk && typeof pk === 'string') return pk;
    const hash = JSON.stringify(rawData).split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);
    return `hash_${Math.abs(hash).toString(16)}`;
  },
};

export function getTransform(name: string | undefined): TransformFn | undefined {
  if (!name) return undefined;
  return TRANSFORMS[name];
}
