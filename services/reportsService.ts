import { supabase } from '../lib/supabase';

export type PeriodFilter = 'Today' | 'Yesterday' | '7 Days' | 'Custom';
export type CategoryFilter = 'All' | 'PROFILE' | 'STORY' | 'POST';
export type StatusFilter = 'All' | 'SUCCESS' | 'FAILURE' | 'FALLBACK';

export interface DateRange {
  start: string;
  end: string;
}

export interface ReportMetrics {
  volumePeriod: number;
  processes: number;
  successRate: number;
  fallbackUsage: number;
}

export interface ExtractionLog {
  id: string;
  createdAt: string;
  profileId: string;
  profileUsername: string;
  profilePicUrl: string | null;
  extractionType: 'PROFILE' | 'STORY' | 'POST';
  itemsCount: number;
  status: 'success' | 'error' | 'fallback';
  apiProvider: string;
  storageUrl: string | null;
}

export interface PaginatedResult<T> {
  data: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

function getDateRangeFromPeriod(period: PeriodFilter, customRange?: DateRange): { startDate: Date; endDate: Date } {
  const now = new Date();
  const endDate = new Date(now);
  endDate.setHours(23, 59, 59, 999);
  
  let startDate: Date;
  
  switch (period) {
    case 'Today':
      startDate = new Date(now);
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'Yesterday':
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - 1);
      startDate.setHours(0, 0, 0, 0);
      endDate.setDate(endDate.getDate() - 1);
      endDate.setHours(23, 59, 59, 999);
      break;
    case '7 Days':
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - 6);
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'Custom':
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

function getExtractionTypesForFilter(category: CategoryFilter): string[] {
  switch (category) {
    case 'PROFILE':
      return ['PROFILE'];
    case 'STORY':
      return ['STORY'];
    case 'POST':
      return ['POST'];
    case 'All':
    default:
      return ['PROFILE', 'STORY', 'POST'];
  }
}

function getStatusValuesForFilter(status: StatusFilter): string[] | null {
  switch (status) {
    case 'SUCCESS':
      return ['success'];
    case 'FAILURE':
      return ['error'];
    case 'FALLBACK':
      return ['fallback'];
    case 'All':
    default:
      return null;
  }
}

export async function getReportMetrics(
  period: PeriodFilter,
  category: CategoryFilter,
  customRange?: DateRange
): Promise<ReportMetrics> {
  if (!supabase) {
    return {
      volumePeriod: 0,
      processes: 0,
      successRate: 0,
      fallbackUsage: 0
    };
  }

  try {
    const { startDate, endDate } = getDateRangeFromPeriod(period, customRange);
    const extractionTypes = getExtractionTypesForFilter(category);
    const startIso = startDate.toISOString();
    const endIso = endDate.toISOString();

    const [
      volumeResult,
      processesResult,
      successCountResult,
      fallbackCountResult
    ] = await Promise.all([
      supabase.from('extraction_logs')
        .select('items_count')
        .in('extraction_type', extractionTypes)
        .gte('created_at', startIso)
        .lte('created_at', endIso)
        .limit(10000),
      supabase.from('extraction_logs')
        .select('id', { count: 'exact', head: true })
        .in('extraction_type', extractionTypes)
        .gte('created_at', startIso)
        .lte('created_at', endIso),
      supabase.from('extraction_logs')
        .select('id', { count: 'exact', head: true })
        .in('extraction_type', extractionTypes)
        .in('status', ['success', 'fallback'])
        .gte('created_at', startIso)
        .lte('created_at', endIso),
      supabase.from('extraction_logs')
        .select('id', { count: 'exact', head: true })
        .in('extraction_type', extractionTypes)
        .eq('status', 'fallback')
        .gte('created_at', startIso)
        .lte('created_at', endIso)
    ]);

    if (volumeResult.error) {
      console.error('Error fetching volume:', volumeResult.error);
      throw new Error('Failed to fetch volume metrics');
    }
    if (processesResult.error) {
      console.error('Error fetching processes count:', processesResult.error);
      throw new Error('Failed to fetch processes count');
    }
    if (successCountResult.error) {
      console.error('Error fetching success count:', successCountResult.error);
      throw new Error('Failed to fetch success count');
    }
    if (fallbackCountResult.error) {
      console.error('Error fetching fallback count:', fallbackCountResult.error);
      throw new Error('Failed to fetch fallback count');
    }

    const volumePeriod = volumeResult.data?.reduce((sum, log) => sum + (log.items_count || 0), 0) || 0;
    const processes = processesResult.count || 0;
    const successCount = successCountResult.count || 0;
    const fallbackUsage = fallbackCountResult.count || 0;
    const successRate = processes > 0 ? Math.round((successCount / processes) * 1000) / 10 : 100;

    return {
      volumePeriod,
      processes,
      successRate,
      fallbackUsage
    };
  } catch (error) {
    console.error('Error in getReportMetrics:', error);
    throw error;
  }
}

export interface GetExtractionLogsOptions {
  period: PeriodFilter;
  category: CategoryFilter;
  status: StatusFilter;
  profileId?: string;
  searchQuery?: string;
  page: number;
  pageSize: number;
  customRange?: DateRange;
}

export async function getExtractionLogs(
  options: GetExtractionLogsOptions
): Promise<PaginatedResult<ExtractionLog>> {
  const { period, category, status, profileId, searchQuery, page, pageSize, customRange } = options;

  if (!supabase) {
    return {
      data: [],
      totalCount: 0,
      page,
      pageSize,
      totalPages: 0
    };
  }

  try {
    const { startDate, endDate } = getDateRangeFromPeriod(period, customRange);
    const extractionTypes = getExtractionTypesForFilter(category);
    const statusValues = getStatusValuesForFilter(status);
    const startIso = startDate.toISOString();
    const endIso = endDate.toISOString();

    let countQuery = supabase
      .from('extraction_logs')
      .select('id', { count: 'exact', head: true })
      .in('extraction_type', extractionTypes)
      .gte('created_at', startIso)
      .lte('created_at', endIso);

    let dataQuery = supabase
      .from('extraction_logs')
      .select('id, created_at, profile_id, extraction_type, items_count, status, api_provider')
      .in('extraction_type', extractionTypes)
      .gte('created_at', startIso)
      .lte('created_at', endIso);

    if (statusValues) {
      countQuery = countQuery.in('status', statusValues);
      dataQuery = dataQuery.in('status', statusValues);
    }

    if (profileId && profileId !== 'All') {
      countQuery = countQuery.eq('profile_id', profileId);
      dataQuery = dataQuery.eq('profile_id', profileId);
    }

    const offset = (page - 1) * pageSize;
    dataQuery = dataQuery
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1);

    const [countResult, dataResult] = await Promise.all([countQuery, dataQuery]);

    if (countResult.error) {
      console.error('Error fetching extraction logs count:', countResult.error);
      throw new Error('Failed to fetch extraction logs count');
    }
    if (dataResult.error) {
      console.error('Error fetching extraction logs:', dataResult.error);
      throw new Error('Failed to fetch extraction logs');
    }

    const totalCount = countResult.count || 0;
    const logs = dataResult.data || [];

    if (logs.length === 0) {
      return {
        data: [],
        totalCount,
        page,
        pageSize,
        totalPages: Math.ceil(totalCount / pageSize)
      };
    }

    const profileIds = [...new Set(logs.map(log => log.profile_id))];
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, username, profile_pic_url')
      .in('id', profileIds);

    if (profilesError) {
      console.error('Error fetching profiles for logs:', profilesError);
      throw new Error('Failed to fetch profile information');
    }

    const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

    let mappedLogs: ExtractionLog[] = logs.map(log => {
      const profile = profileMap.get(log.profile_id);
      return {
        id: log.id,
        createdAt: log.created_at,
        profileId: log.profile_id,
        profileUsername: profile?.username || 'Unknown',
        profilePicUrl: profile?.profile_pic_url || null,
        extractionType: log.extraction_type as 'PROFILE' | 'STORY' | 'POST',
        itemsCount: log.items_count || 0,
        status: log.status as 'success' | 'error' | 'fallback',
        apiProvider: log.api_provider || '',
        storageUrl: null
      };
    });

    if (searchQuery && searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      mappedLogs = mappedLogs.filter(log => 
        log.profileUsername.toLowerCase().includes(query) ||
        log.id.toLowerCase().includes(query) ||
        log.apiProvider.toLowerCase().includes(query)
      );
    }

    return {
      data: mappedLogs,
      totalCount: searchQuery ? mappedLogs.length : totalCount,
      page,
      pageSize,
      totalPages: Math.ceil((searchQuery ? mappedLogs.length : totalCount) / pageSize)
    };
  } catch (error) {
    console.error('Error in getExtractionLogs:', error);
    throw error;
  }
}

export async function getProfilesList(): Promise<Array<{ id: string; username: string }>> {
  if (!supabase) {
    return [];
  }

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username')
      .order('username', { ascending: true });

    if (error) {
      console.error('Error fetching profiles list:', error);
      throw new Error('Failed to fetch profiles list');
    }

    return data || [];
  } catch (error) {
    console.error('Error in getProfilesList:', error);
    throw error;
  }
}
