import { supabase } from '../lib/supabase';

export type PeriodFilter = 'today' | 'yesterday' | '7days' | 'custom';
export type ContentTypeFilter = 'all' | 'stories' | 'posts';

export interface DateRange {
  start: string;
  end: string;
}

export interface DashboardMetrics {
  totalExtracted: number;
  apiSuccessRate: number;
  activeProfiles: number;
  failedExtractions: number;
  storageUsedGB: number;
  storageTotalGB: number;
}

export interface ChartDataPoint {
  name: string;
  date: string;
  stories: number;
  posts: number;
  errors: number;
}

export interface TopProfile {
  profileId: string;
  username: string;
  avatarUrl: string | null;
  extracted: number;
}

export interface ErrorDistribution {
  rateLimit: number;
  timeout: number;
  apiDown: number;
  other: number;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  relativeTime: string;
  profile: string;
  profileId: string;
  avatarUrl: string | null;
  action: string;
  itemsCount: number;
  status: 'SUCCESS' | 'FAILURE' | 'FALLBACK';
  details: string;
}

function getDateRangeFromPeriod(period: PeriodFilter, customRange?: DateRange): { startDate: Date; endDate: Date } {
  const now = new Date();
  const endDate = new Date(now);
  endDate.setHours(23, 59, 59, 999);
  
  let startDate: Date;
  
  switch (period) {
    case 'today':
      startDate = new Date(now);
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'yesterday':
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - 1);
      startDate.setHours(0, 0, 0, 0);
      endDate.setDate(endDate.getDate() - 1);
      endDate.setHours(23, 59, 59, 999);
      break;
    case '7days':
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - 6);
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'custom':
      if (customRange) {
        startDate = new Date(customRange.start);
        startDate.setHours(0, 0, 0, 0);
        endDate.setTime(new Date(customRange.end).getTime());
        endDate.setHours(23, 59, 59, 999);
      } else {
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 6);
        startDate.setHours(0, 0, 0, 0);
      }
      break;
    default:
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - 6);
      startDate.setHours(0, 0, 0, 0);
  }
  
  return { startDate, endDate };
}

function getExtractionTypesForFilter(contentType: ContentTypeFilter): string[] {
  switch (contentType) {
    case 'stories':
      return ['STORY'];
    case 'posts':
      return ['POST'];
    case 'all':
    default:
      return ['STORY', 'POST'];
  }
}

export async function getDashboardMetrics(
  period: PeriodFilter,
  contentType: ContentTypeFilter,
  customRange?: DateRange
): Promise<DashboardMetrics> {
  if (!supabase) {
    return {
      totalExtracted: 0,
      apiSuccessRate: 0,
      activeProfiles: 0,
      failedExtractions: 0,
      storageUsedGB: 0,
      storageTotalGB: 5000
    };
  }

  const { startDate, endDate } = getDateRangeFromPeriod(period, customRange);
  const extractionTypes = getExtractionTypesForFilter(contentType);
  const startIso = startDate.toISOString();
  const endIso = endDate.toISOString();

  const [
    extractionLogsResult,
    activeProfilesResult,
    logsSuccessResult,
    logsTotalResult,
    logsFailedResult
  ] = await Promise.all([
    supabase.from('extraction_logs')
      .select('items_count')
      .in('extraction_type', extractionTypes)
      .in('status', ['success', 'fallback'])
      .gte('created_at', startIso)
      .lte('created_at', endIso)
      .limit(10000),
    supabase.from('profiles').select('id', { count: 'exact', head: true })
      .eq('status', 'ACTIVE'),
    supabase.from('extraction_logs').select('id', { count: 'exact', head: true })
      .in('extraction_type', extractionTypes)
      .in('status', ['success', 'fallback'])
      .gte('created_at', startIso).lte('created_at', endIso),
    supabase.from('extraction_logs').select('id', { count: 'exact', head: true })
      .in('extraction_type', extractionTypes)
      .gte('created_at', startIso).lte('created_at', endIso),
    supabase.from('extraction_logs').select('id', { count: 'exact', head: true })
      .in('extraction_type', extractionTypes)
      .eq('status', 'error')
      .gte('created_at', startIso).lte('created_at', endIso)
  ]);

  if (extractionLogsResult.error) {
    console.error('Error fetching extraction logs:', extractionLogsResult.error);
    throw new Error('Failed to fetch extraction logs');
  }
  if (activeProfilesResult.error) {
    console.error('Error fetching active profiles:', activeProfilesResult.error);
    throw new Error('Failed to fetch active profiles');
  }

  const totalExtracted = extractionLogsResult.data?.reduce((sum, log) => sum + (log.items_count || 0), 0) || 0;
  
  const successCount = logsSuccessResult.count || 0;
  const totalCount = logsTotalResult.count || 0;
  const apiSuccessRate = totalCount > 0 ? Math.round((successCount / totalCount) * 1000) / 10 : 100;

  return {
    totalExtracted,
    apiSuccessRate,
    activeProfiles: activeProfilesResult.count || 0,
    failedExtractions: logsFailedResult.count || 0,
    storageUsedGB: 0,
    storageTotalGB: 5000
  };
}

export async function getChartData(
  period: PeriodFilter,
  contentType: ContentTypeFilter,
  customRange?: DateRange
): Promise<ChartDataPoint[]> {
  if (!supabase) {
    return [];
  }

  const { startDate, endDate } = getDateRangeFromPeriod(period, customRange);
  const extractionTypes = getExtractionTypesForFilter(contentType);
  const startIso = startDate.toISOString();
  const endIso = endDate.toISOString();

  const { data: logs, error } = await supabase
    .from('extraction_logs')
    .select('created_at, extraction_type, items_count, status')
    .in('extraction_type', extractionTypes)
    .gte('created_at', startIso)
    .lte('created_at', endIso)
    .order('created_at', { ascending: true })
    .limit(5000);

  if (error) {
    console.error('Error fetching chart data:', error);
    throw new Error('Failed to fetch chart data');
  }

  if (!logs || logs.length === 0) {
    return generateEmptyChartData(startDate, endDate);
  }

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const aggregated: Record<string, { stories: number; posts: number; errors: number }> = {};

  const current = new Date(startDate);
  while (current <= endDate) {
    const dateKey = current.toISOString().split('T')[0];
    aggregated[dateKey] = { stories: 0, posts: 0, errors: 0 };
    current.setDate(current.getDate() + 1);
  }

  logs.forEach(log => {
    const logDate = new Date(log.created_at);
    const dateKey = logDate.toISOString().split('T')[0];
    
    if (!aggregated[dateKey]) {
      aggregated[dateKey] = { stories: 0, posts: 0, errors: 0 };
    }
    
    if (log.extraction_type === 'STORY') {
      aggregated[dateKey].stories += log.items_count || 0;
    } else if (log.extraction_type === 'POST') {
      aggregated[dateKey].posts += log.items_count || 0;
    }
    
    if (log.status === 'error') {
      aggregated[dateKey].errors += 1;
    }
  });

  return Object.entries(aggregated)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, data]) => {
      const d = new Date(date + 'T12:00:00');
      return {
        name: dayNames[d.getDay()],
        date,
        stories: data.stories,
        posts: data.posts,
        errors: data.errors
      };
    });
}

function generateEmptyChartData(startDate: Date, endDate: Date): ChartDataPoint[] {
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const result: ChartDataPoint[] = [];
  const current = new Date(startDate);
  
  while (current <= endDate) {
    const dateKey = current.toISOString().split('T')[0];
    result.push({
      name: dayNames[current.getDay()],
      date: dateKey,
      stories: 0,
      posts: 0,
      errors: 0
    });
    current.setDate(current.getDate() + 1);
  }
  
  return result;
}

export async function getTopProfiles(
  period: PeriodFilter,
  contentType: ContentTypeFilter,
  customRange?: DateRange,
  limit: number = 5
): Promise<TopProfile[]> {
  if (!supabase) {
    return [];
  }

  const { startDate, endDate } = getDateRangeFromPeriod(period, customRange);
  const startIso = startDate.toISOString();
  const endIso = endDate.toISOString();

  const profileTotals: Record<string, number> = {};

  if (contentType !== 'stories') {
    const { data: posts, error } = await supabase
      .from('posts')
      .select('profile_id')
      .gte('created_at', startIso)
      .lte('created_at', endIso)
      .limit(5000);
    
    if (error) {
      console.error('Error fetching posts for top profiles:', error);
      throw new Error('Failed to fetch posts');
    }
    if (posts) {
      posts.forEach(p => {
        profileTotals[p.profile_id] = (profileTotals[p.profile_id] || 0) + 1;
      });
    }
  }

  if (contentType !== 'posts') {
    const { data: stories, error } = await supabase
      .from('stories')
      .select('profile_id')
      .gte('created_at', startIso)
      .lte('created_at', endIso)
      .limit(5000);
    
    if (error) {
      console.error('Error fetching stories for top profiles:', error);
      throw new Error('Failed to fetch stories');
    }
    if (stories) {
      stories.forEach(s => {
        profileTotals[s.profile_id] = (profileTotals[s.profile_id] || 0) + 1;
      });
    }
  }

  const sortedProfiles = Object.entries(profileTotals)
    .sort(([, a], [, b]) => b - a)
    .slice(0, limit);

  if (sortedProfiles.length === 0) {
    return [];
  }

  const profileIds = sortedProfiles.map(([id]) => id);
  const { data: profiles, error } = await supabase
    .from('profiles')
    .select('id, username, profile_pic_url')
    .in('id', profileIds);

  if (error) {
    console.error('Error fetching profile details:', error);
    throw new Error('Failed to fetch profile details');
  }

  const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

  return sortedProfiles.map(([profileId, extracted]) => {
    const profile = profileMap.get(profileId);
    return {
      profileId,
      username: profile?.username || 'Unknown',
      avatarUrl: profile?.profile_pic_url || null,
      extracted
    };
  });
}

export async function getErrorDistribution(
  period: PeriodFilter,
  contentType: ContentTypeFilter,
  customRange?: DateRange
): Promise<ErrorDistribution> {
  if (!supabase) {
    return { rateLimit: 0, timeout: 0, apiDown: 0, other: 0 };
  }

  const { startDate, endDate } = getDateRangeFromPeriod(period, customRange);
  const extractionTypes = getExtractionTypesForFilter(contentType);
  const startIso = startDate.toISOString();
  const endIso = endDate.toISOString();

  const { data: errorLogs, error } = await supabase
    .from('extraction_logs')
    .select('error_message')
    .in('extraction_type', extractionTypes)
    .eq('status', 'error')
    .gte('created_at', startIso)
    .lte('created_at', endIso)
    .limit(1000);

  if (error) {
    console.error('Error fetching error distribution:', error);
    throw new Error('Failed to fetch error distribution');
  }

  if (!errorLogs) {
    return { rateLimit: 0, timeout: 0, apiDown: 0, other: 0 };
  }

  const distribution: ErrorDistribution = { rateLimit: 0, timeout: 0, apiDown: 0, other: 0 };

  errorLogs.forEach(log => {
    const msg = (log.error_message || '').toLowerCase();
    if (msg.includes('rate') || msg.includes('limit') || msg.includes('429') || msg.includes('throttle')) {
      distribution.rateLimit++;
    } else if (msg.includes('timeout') || msg.includes('timed out') || msg.includes('aborted')) {
      distribution.timeout++;
    } else if (msg.includes('down') || msg.includes('unavailable') || msg.includes('500') || msg.includes('502') || msg.includes('503') || msg.includes('504')) {
      distribution.apiDown++;
    } else {
      distribution.other++;
    }
  });

  return distribution;
}

export async function getRecentActivity(
  period: PeriodFilter,
  contentType: ContentTypeFilter,
  customRange?: DateRange,
  limit: number = 10
): Promise<ActivityLogEntry[]> {
  if (!supabase) {
    return [];
  }

  const { startDate, endDate } = getDateRangeFromPeriod(period, customRange);
  const extractionTypes = getExtractionTypesForFilter(contentType);
  const startIso = startDate.toISOString();
  const endIso = endDate.toISOString();

  const { data: logs, error } = await supabase
    .from('extraction_logs')
    .select('id, created_at, extraction_type, items_count, status, error_message, api_provider, profile_id')
    .in('extraction_type', extractionTypes)
    .gte('created_at', startIso)
    .lte('created_at', endIso)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Error fetching recent activity:', error);
    throw new Error('Failed to fetch recent activity');
  }

  if (!logs || logs.length === 0) {
    return [];
  }

  const profileIds = [...new Set(logs.map(l => l.profile_id))];
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, username, profile_pic_url')
    .in('id', profileIds);
    
  const profileMap = new Map(profiles?.map(p => [p.id, { username: p.username, avatarUrl: p.profile_pic_url }]) || []);
  const now = new Date();

  return logs.map(log => {
    const createdAt = new Date(log.created_at);
    const diffMs = now.getTime() - createdAt.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    let relativeTime: string;
    if (diffMins < 1) {
      relativeTime = 'Agora';
    } else if (diffMins < 60) {
      relativeTime = `${diffMins} min atrás`;
    } else if (diffHours < 24) {
      relativeTime = `${diffHours}h atrás`;
    } else {
      relativeTime = `${diffDays}d atrás`;
    }

    const actionMap: Record<string, string> = {
      'STORY': 'Extrair Stories',
      'POST': 'Extrair Posts',
      'PROFILE': 'Sincronizar Perfil'
    };

    const statusMap: Record<string, 'SUCCESS' | 'FAILURE' | 'FALLBACK'> = {
      'success': 'SUCCESS',
      'error': 'FAILURE',
      'fallback': 'FALLBACK'
    };

    let details = '';
    if (log.status === 'success' || log.status === 'fallback') {
      details = `${log.items_count || 0} itens extraídos`;
    } else if (log.error_message) {
      details = log.error_message.substring(0, 50);
    }

    const profileData = profileMap.get(log.profile_id);
    return {
      id: log.id,
      timestamp: createdAt.toLocaleString('pt-BR'),
      relativeTime,
      profile: profileData?.username || 'Unknown',
      profileId: log.profile_id,
      avatarUrl: profileData?.avatarUrl || null,
      action: actionMap[log.extraction_type] || log.extraction_type,
      itemsCount: log.items_count || 0,
      status: statusMap[log.status] || 'FAILURE',
      details
    };
  });
}

export async function getErrorChartData(
  period: PeriodFilter,
  contentType: ContentTypeFilter,
  customRange?: DateRange
): Promise<ChartDataPoint[]> {
  if (!supabase) {
    return [];
  }

  const { startDate, endDate } = getDateRangeFromPeriod(period, customRange);
  const extractionTypes = getExtractionTypesForFilter(contentType);
  const startIso = startDate.toISOString();
  const endIso = endDate.toISOString();

  const { data: logs, error } = await supabase
    .from('extraction_logs')
    .select('created_at')
    .in('extraction_type', extractionTypes)
    .eq('status', 'error')
    .gte('created_at', startIso)
    .lte('created_at', endIso)
    .limit(1000);

  if (error) {
    console.error('Error fetching error chart data:', error);
    throw new Error('Failed to fetch error chart data');
  }

  if (!logs || logs.length === 0) {
    return generateEmptyChartData(startDate, endDate);
  }

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const aggregated: Record<string, number> = {};

  const current = new Date(startDate);
  while (current <= endDate) {
    const dateKey = current.toISOString().split('T')[0];
    aggregated[dateKey] = 0;
    current.setDate(current.getDate() + 1);
  }

  logs.forEach(log => {
    const logDate = new Date(log.created_at);
    const dateKey = logDate.toISOString().split('T')[0];
    if (aggregated[dateKey] !== undefined) {
      aggregated[dateKey]++;
    }
  });

  return Object.entries(aggregated)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, errors]) => {
      const d = new Date(date + 'T12:00:00');
      return {
        name: dayNames[d.getDay()],
        date,
        stories: 0,
        posts: 0,
        errors
      };
    });
}
