import React, { useState, useEffect, useCallback } from 'react';
import { Calendar, Database, CheckCircle, AlertTriangle, ArrowUpDown, Eye, User, Zap, ChevronDown, Layers, Activity, LayoutGrid, List, Clock, Hash, RefreshCw, Search, ExternalLink, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { StatCard } from '../components/StatCard';
import { useTheme } from '../contexts/ThemeContext';
import {
  getReportMetrics,
  getExtractionLogs,
  getProfilesList,
  type PeriodFilter,
  type CategoryFilter,
  type StatusFilter,
  type ReportMetrics,
  type ExtractionLog,
  type PaginatedResult
} from '../services/reportsService';

export const Content: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [period, setPeriod] = useState<'Today' | 'Yesterday' | '7 Days' | 'Custom'>('Today');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [profileFilter, setProfileFilter] = useState('All');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [customDateStart, setCustomDateStart] = useState('');
  const [customDateEnd, setCustomDateEnd] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'gallery'>('gallery');
  const [searchQuery, setSearchQuery] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<ReportMetrics>({ volumePeriod: 0, processes: 0, successRate: 0, fallbackUsage: 0 });
  const [logs, setLogs] = useState<ExtractionLog[]>([]);
  const [profiles, setProfiles] = useState<Array<{ id: string; username: string }>>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const pageSize = 12;

  const loadData = useCallback(async () => {
    const customRange = period === 'Custom' && customDateStart && customDateEnd
      ? { start: customDateStart, end: customDateEnd }
      : undefined;

    try {
      setLoadError(null);
      const [metricsData, logsData, profilesData] = await Promise.all([
        getReportMetrics(period as PeriodFilter, categoryFilter as CategoryFilter, customRange),
        getExtractionLogs({
          period: period as PeriodFilter,
          category: categoryFilter as CategoryFilter,
          status: statusFilter as StatusFilter,
          profileId: profileFilter !== 'All' ? profileFilter : undefined,
          searchQuery: searchQuery || undefined,
          page: currentPage,
          pageSize,
          customRange
        }),
        getProfilesList()
      ]);

      setMetrics(metricsData);
      setLogs(logsData.data);
      setTotalPages(logsData.totalPages);
      setTotalCount(logsData.totalCount);
      setProfiles(profilesData);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('Error loading reports data:', errorMessage);
      setLoadError(`Falha ao carregar dados: ${errorMessage}`);
    }
  }, [period, categoryFilter, statusFilter, profileFilter, searchQuery, currentPage, pageSize, customDateStart, customDateEnd]);

  useEffect(() => {
    setIsLoading(true);
    loadData().finally(() => setIsLoading(false));
  }, [loadData]);

  useEffect(() => {
    setCurrentPage(1);
  }, [period, categoryFilter, statusFilter, profileFilter, searchQuery, viewMode]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadData();
    setIsRefreshing(false);
  };

  const formatDate = (isoDate: string) => {
    const date = new Date(isoDate);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = String(date.getFullYear()).slice(-2);
    const hours = String(date.getHours()).padStart(2, '0');
    const mins = String(date.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} - ${hours}:${mins}`;
  };

  const getDisplayStatus = (status: 'success' | 'error' | 'fallback'): string => {
    switch (status) {
      case 'success': return 'SUCCESS';
      case 'error': return 'FAILURE';
      case 'fallback': return 'FALLBACK';
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 lg:space-y-8">
      {/* Header and Controls */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className={`text-xl sm:text-2xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>Extraction Reports</h2>
              <button 
                onClick={handleRefresh}
                disabled={isRefreshing}
                className={`p-1.5 rounded-md transition-colors ${isDark ? 'text-gray-500 hover:text-brand-yellow hover:bg-dark-800' : 'text-gray-400 hover:text-amber-600 hover:bg-gray-100'} ${isRefreshing ? 'animate-spin' : ''}`} 
                title="Refresh"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
            <p className={`mt-1 text-xs sm:text-sm tracking-tight ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Detailed logs and analytics of content collection performance.</p>
          </div>
          
          <div className="flex flex-col sm:flex-row flex-wrap gap-2 sm:gap-3 sm:items-center">
            <div className={`rounded-lg p-1 flex items-center flex-shrink-0 overflow-x-auto ${
              isDark ? 'bg-dark-800 border border-dark-700' : 'bg-gray-100 border border-gray-200'
            }`}>
                {(['Today', 'Yesterday', '7 Days'] as const).map((p) => (
                    <button 
                        key={p}
                        onClick={() => setPeriod(p as any)}
                        className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                            period === p 
                            ? 'bg-brand-yellow text-dark-900 shadow-sm' 
                            : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
                        }`}
                    >
                        {p}
                    </button>
                ))}
                <button 
                    onClick={() => setShowDatePicker(true)}
                    className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all flex items-center gap-1.5 ${
                        period === 'Custom' 
                        ? 'bg-brand-yellow text-dark-900 shadow-sm' 
                        : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
                    }`}
                >
                    <Calendar className="w-3 h-3" />
                    {period === 'Custom' && customDateStart && customDateEnd 
                      ? <>
                          <span className="font-semibold">{customDateStart.split('-').reverse().join('/')}</span>
                          <span className="mx-1">→</span>
                          <span className="font-semibold">{customDateEnd.split('-').reverse().join('/')}</span>
                        </>
                      : 'Custom'}
                </button>
            </div>
          </div>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        <StatCard 
          label="Volume (Period)" 
          value={metrics.volumePeriod.toLocaleString()} 
          icon={Database}
        />
        <StatCard 
          label="Processes" 
          value={metrics.processes.toLocaleString()} 
          icon={Zap}
        />
        <StatCard 
          label="Success Rate" 
          value={`${metrics.successRate}%`} 
          icon={CheckCircle}
        />
        <StatCard 
          label="Fallback Usage" 
          value={metrics.fallbackUsage.toLocaleString()} 
          icon={AlertTriangle}
        />
      </div>

      {/* Filter Bar */}
      <div className={`border rounded-lg overflow-hidden ${
        isDark ? 'bg-dark-900 border-dark-700' : 'bg-white border-gray-200 shadow-sm'
      }`}>
        <div className={`p-4 ${isDark ? 'bg-dark-800/30' : 'bg-gray-50/50'}`}>
            {/* All filters in one row on large screens, wraps to 2 rows on smaller screens */}
            <div className="flex items-center gap-2 flex-wrap">
                {/* Search Input - Expandable */}
                <div className="relative group flex-1 min-w-[180px]">
                    <div className={`absolute inset-0 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none ${
                      isDark ? 'bg-gradient-to-r from-brand-yellow/5 to-transparent' : 'bg-gradient-to-r from-amber-50 to-transparent'
                    }`} />
                    <Search className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 z-10 transition-colors ${
                      isDark ? 'text-gray-500 group-hover:text-brand-yellow' : 'text-gray-400 group-hover:text-amber-600'
                    }`} />
                    <input 
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search..."
                        className={`relative backdrop-blur-sm border rounded-lg pl-9 pr-4 py-2 text-sm outline-none transition-all w-full ${
                          isDark 
                            ? 'bg-dark-800/50 border-dark-600/50 text-white placeholder-gray-500 focus:border-brand-yellow/50 focus:ring-2 focus:ring-brand-yellow/20 hover:border-dark-500 hover:bg-dark-800' 
                            : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20 hover:border-gray-400'
                        }`}
                    />
                </div>

                {/* Profile Filter */}
                <div className="relative group w-full sm:w-auto sm:min-w-[140px]">
                    <div className={`absolute inset-0 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none ${
                      isDark ? 'bg-gradient-to-r from-brand-yellow/5 to-transparent' : 'bg-gradient-to-r from-amber-50 to-transparent'
                    }`} />
                    <User className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 z-10 transition-colors ${
                      isDark ? 'text-gray-500 group-hover:text-brand-yellow' : 'text-gray-400 group-hover:text-amber-600'
                    }`} />
                    <select 
                        value={profileFilter}
                        onChange={(e) => setProfileFilter(e.target.value)}
                        className={`relative backdrop-blur-sm border rounded-lg pl-9 pr-10 py-2 text-sm appearance-none outline-none cursor-pointer transition-all w-full ${
                          isDark 
                            ? 'bg-dark-800/50 border-dark-600/50 text-white focus:border-brand-yellow/50 focus:ring-2 focus:ring-brand-yellow/20 hover:border-dark-500 hover:bg-dark-800' 
                            : 'bg-white border-gray-300 text-gray-900 focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20 hover:border-gray-400'
                        }`}
                    >
                        <option value="All">All Profiles</option>
                        {profiles.map(profile => (
                            <option key={profile.id} value={profile.id}>@{profile.username}</option>
                        ))}
                    </select>
                    <ChevronDown className={`w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                      isDark ? 'text-gray-500 group-hover:text-gray-400' : 'text-gray-400 group-hover:text-gray-600'
                    }`} />
                </div>

                {/* Status Filter */}
                <div className="relative group w-[calc(50%-4px)] sm:w-auto sm:min-w-[130px]">
                    <div className={`absolute inset-0 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none ${
                      isDark ? 'bg-gradient-to-r from-brand-yellow/5 to-transparent' : 'bg-gradient-to-r from-amber-50 to-transparent'
                    }`} />
                    <Activity className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 z-10 transition-colors ${
                      isDark ? 'text-gray-500 group-hover:text-brand-yellow' : 'text-gray-400 group-hover:text-amber-600'
                    }`} />
                    <select 
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className={`relative backdrop-blur-sm border rounded-lg pl-9 pr-10 py-2 text-sm appearance-none outline-none cursor-pointer transition-all w-full ${
                          isDark 
                            ? 'bg-dark-800/50 border-dark-600/50 text-white focus:border-brand-yellow/50 focus:ring-2 focus:ring-brand-yellow/20 hover:border-dark-500 hover:bg-dark-800' 
                            : 'bg-white border-gray-300 text-gray-900 focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20 hover:border-gray-400'
                        }`}
                    >
                        <option value="All">All Status</option>
                        <option value="SUCCESS">Success</option>
                        <option value="FAILURE">Failure</option>
                        <option value="FALLBACK">Fallback</option>
                    </select>
                    <ChevronDown className={`w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                      isDark ? 'text-gray-500 group-hover:text-gray-400' : 'text-gray-400 group-hover:text-gray-600'
                    }`} />
                </div>

                {/* Category Filter */}
                <div className="relative group w-[calc(50%-4px)] sm:w-auto sm:min-w-[145px]">
                    <div className={`absolute inset-0 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none ${
                      isDark ? 'bg-gradient-to-r from-brand-yellow/5 to-transparent' : 'bg-gradient-to-r from-amber-50 to-transparent'
                    }`} />
                    <Layers className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 z-10 transition-colors ${
                      isDark ? 'text-gray-500 group-hover:text-brand-yellow' : 'text-gray-400 group-hover:text-amber-600'
                    }`} />
                    <select 
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className={`relative backdrop-blur-sm border rounded-lg pl-9 pr-10 py-2 text-sm appearance-none outline-none cursor-pointer transition-all w-full ${
                          isDark 
                            ? 'bg-dark-800/50 border-dark-600/50 text-white focus:border-brand-yellow/50 focus:ring-2 focus:ring-brand-yellow/20 hover:border-dark-500 hover:bg-dark-800' 
                            : 'bg-white border-gray-300 text-gray-900 focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20 hover:border-gray-400'
                        }`}
                    >
                        <option value="All">All Categories</option>
                        <option value="PROFILE">Profile Only</option>
                        <option value="STORY">Stories Only</option>
                        <option value="POST">Posts Only</option>
                    </select>
                    <ChevronDown className={`w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                      isDark ? 'text-gray-500 group-hover:text-gray-400' : 'text-gray-400 group-hover:text-gray-600'
                    }`} />
                </div>

                {/* View Toggle - Desktop only */}
                <div className={`hidden lg:flex items-center rounded-lg border p-0.5 flex-shrink-0 ${
                  isDark ? 'bg-dark-800/50 border-dark-600/50' : 'bg-gray-100 border-gray-200'
                }`}>
                    <button
                        onClick={() => setViewMode('gallery')}
                        className={`p-2 rounded-md transition-all ${
                          viewMode === 'gallery'
                            ? 'bg-brand-yellow text-dark-900'
                            : isDark 
                              ? 'text-gray-400 hover:text-white hover:bg-dark-700' 
                              : 'text-gray-500 hover:text-gray-900 hover:bg-gray-200'
                        }`}
                        title="Gallery View"
                    >
                        <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => setViewMode('table')}
                        className={`p-2 rounded-md transition-all ${
                          viewMode === 'table'
                            ? 'bg-brand-yellow text-dark-900'
                            : isDark 
                              ? 'text-gray-400 hover:text-white hover:bg-dark-700' 
                              : 'text-gray-500 hover:text-gray-900 hover:bg-gray-200'
                        }`}
                        title="Table View"
                    >
                        <List className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
      </div>

      {/* Error State */}
      {loadError && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 ${
          isDark ? 'bg-red-900/20 border-red-800 text-red-400' : 'bg-red-50 border-red-200 text-red-600'
        }`}>
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <span className="text-sm">{loadError}</span>
          <button onClick={handleRefresh} className={`ml-auto px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
            isDark ? 'bg-red-800/30 hover:bg-red-800/50' : 'bg-red-100 hover:bg-red-200'
          }`}>Tentar novamente</button>
        </div>
      )}

      {/* Loading State */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className={`w-8 h-8 animate-spin ${isDark ? 'text-brand-yellow' : 'text-amber-500'}`} />
        </div>
      ) : (
        <>
          {/* Table View - Desktop only when table mode selected, always hidden on mobile */}
          <div className={`${viewMode === 'table' ? 'hidden lg:block' : 'hidden'} border rounded-lg overflow-hidden ${
            isDark ? 'bg-dark-900 border-dark-700' : 'bg-white border-gray-200 shadow-sm'
          }`}>
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead className={`${isDark ? 'bg-dark-800/50 border-b border-dark-700' : 'bg-gray-50 border-b border-gray-200'}`}>
                        <tr>
                            <th className={`w-12 px-4 py-3 text-center ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'} last:border-r-0`}>
                                 <div className={`w-4 h-4 rounded border mx-auto cursor-pointer transition-colors ${
                                   isDark ? 'border-dark-600 hover:border-gray-400' : 'border-gray-300 hover:border-gray-500'
                                 }`}></div>
                            </th>
                            <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-center ${
                              isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'
                            } last:border-r-0`}>ID</th>
                            <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-center cursor-pointer group transition-colors ${
                              isDark ? 'text-gray-400 hover:text-white border-r border-dark-800' : 'text-gray-500 hover:text-gray-900 border-r border-gray-100'
                            } last:border-r-0`}>
                                <div className="flex items-center justify-center gap-2">Date & Time <ArrowUpDown className={`w-3 h-3 ${isDark ? 'text-dark-600 group-hover:text-gray-400' : 'text-gray-300 group-hover:text-gray-500'}`} /></div>
                            </th>
                            <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-center cursor-pointer group transition-colors ${
                              isDark ? 'text-gray-400 hover:text-white border-r border-dark-800' : 'text-gray-500 hover:text-gray-900 border-r border-gray-100'
                            } last:border-r-0`}>
                                <div className="flex items-center justify-center gap-2">Profile <ArrowUpDown className={`w-3 h-3 ${isDark ? 'text-dark-600 group-hover:text-gray-400' : 'text-gray-300 group-hover:text-gray-500'}`} /></div>
                            </th>
                            <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-center cursor-pointer group transition-colors ${
                              isDark ? 'text-gray-400 hover:text-white border-r border-dark-800' : 'text-gray-500 hover:text-gray-900 border-r border-gray-100'
                            } last:border-r-0`}>
                                <div className="flex items-center justify-center gap-2">Category <ArrowUpDown className={`w-3 h-3 ${isDark ? 'text-dark-600 group-hover:text-gray-400' : 'text-gray-300 group-hover:text-gray-500'}`} /></div>
                            </th>
                            <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-center cursor-pointer group transition-colors ${
                              isDark ? 'text-gray-400 hover:text-white border-r border-dark-800' : 'text-gray-500 hover:text-gray-900 border-r border-gray-100'
                            } last:border-r-0`}>
                                 <div className="flex items-center justify-center gap-2">Items <ArrowUpDown className={`w-3 h-3 ${isDark ? 'text-dark-600 group-hover:text-gray-400' : 'text-gray-300 group-hover:text-gray-500'}`} /></div>
                            </th>
                            <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-center ${
                              isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'
                            } last:border-r-0`}>API Provider</th>
                            <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-center ${
                              isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'
                            } last:border-r-0`}>Status</th>
                            <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-center ${
                              isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'
                            } last:border-r-0`}>Storage</th>
                        </tr>
                    </thead>
                    <tbody className={`divide-y ${isDark ? 'divide-dark-800' : 'divide-gray-100'}`}>
                        {logs.length === 0 ? (
                          <tr>
                            <td colSpan={9}>
                              <div className={`text-center py-12 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                <Database className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                <p>Nenhum registro encontrado</p>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          logs.map((log) => {
                            const displayStatus = getDisplayStatus(log.status);
                            return (
                              <tr key={log.id} className={`group h-16 transition-colors ${
                                isDark ? 'bg-dark-900 hover:bg-dark-800/50' : 'bg-white hover:bg-gray-50'
                              }`}>
                                  <td className={`px-4 py-3 text-center ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'} last:border-r-0`}>
                                      <div className={`w-4 h-4 rounded border mx-auto cursor-pointer ${
                                        isDark ? 'border-dark-600 hover:border-brand-yellow' : 'border-gray-300 hover:border-amber-500'
                                      }`}></div>
                                  </td>
                                  <td className={`px-4 py-3 text-sm font-mono ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-600 border-r border-gray-100'} last:border-r-0`}>{log.id.slice(0, 8)}</td>
                                  <td className={`px-4 py-3 text-sm whitespace-nowrap ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-600 border-r border-gray-100'} last:border-r-0`}>{formatDate(log.createdAt)}</td>
                                  <td className={`px-4 py-3 text-sm ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-600 border-r border-gray-100'} last:border-r-0`}>@{log.profileUsername}</td>
                                  <td className={`px-4 py-3 text-center ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'} last:border-r-0`}>
                                      {log.extractionType === 'STORY' ? (
                                          <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${isDark ? 'bg-dark-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>Story</span>
                                      ) : (
                                          <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${isDark ? 'bg-dark-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>Post</span>
                                      )}
                                  </td>
                                  <td className={`px-4 py-3 text-sm text-center ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-600 border-r border-gray-100'} last:border-r-0`}>{log.itemsCount}</td>
                                  <td className={`px-4 py-3 text-sm ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-600 border-r border-gray-100'} last:border-r-0`}>
                                      {log.apiProvider}
                                  </td>
                                  <td className={`px-4 py-3 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'} last:border-r-0`}>
                                      <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[9px] font-bold uppercase tracking-wide border ${
                                          displayStatus === 'SUCCESS' ? 'border-green-500/40 text-green-400 bg-green-500/10' :
                                          displayStatus === 'FALLBACK' ? 'border-orange-500/40 text-orange-400 bg-orange-500/10' :
                                          'border-red-500/40 text-red-400 bg-red-500/10'
                                      }`}>
                                          {displayStatus}
                                      </span>
                                  </td>
                                  <td className={`px-4 py-3 text-center ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'} last:border-r-0`}>
                                      <div className="flex items-center justify-center opacity-60 group-hover:opacity-100 transition-opacity">
                                          {log.storageUrl ? (
                                            <a 
                                              href={log.storageUrl}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className={`transition-colors ${isDark ? 'text-gray-400 hover:text-brand-yellow' : 'text-gray-500 hover:text-amber-600'}`} 
                                              title="View Files in Storage"
                                            >
                                                <Eye className="w-4 h-4" />
                                            </a>
                                          ) : (
                                            <Eye className={`w-4 h-4 ${isDark ? 'text-gray-600' : 'text-gray-300'}`} />
                                          )}
                                      </div>
                                  </td>
                              </tr>
                            );
                          })
                        )}
                    </tbody>
                </table>
            </div>
          </div>

          {/* Gallery View - Always visible on mobile, hidden on desktop when table mode */}
          <div className={viewMode === 'table' ? 'lg:hidden' : ''}>
              {logs.length === 0 ? (
                <div className={`text-center py-12 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  <Database className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Nenhum registro encontrado</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                  {logs.map((log) => {
                    const displayStatus = getDisplayStatus(log.status);
                    return (
                      <div 
                        key={log.id} 
                        className={`group rounded-xl border overflow-hidden transition-all duration-300 ${
                          isDark 
                            ? 'bg-dark-800/50 border-dark-700 hover:border-dark-600' 
                            : 'bg-white/80 border-gray-200 hover:border-gray-300 shadow-sm'
                        }`}
                      >
                        {/* Card Header - Avatar, Name, Status */}
                        <div className="px-6 py-3">
                          <div className="flex items-center gap-2.5">
                            {/* Avatar */}
                            <div className={`w-[52px] h-[52px] rounded-full p-[2px] flex-shrink-0 ${
                              isDark ? 'bg-dark-600/80' : 'bg-gray-100'
                            }`}>
                              <img 
                                src={log.profilePicUrl || `https://i.pravatar.cc/150?u=${log.profileUsername}`}
                                alt={log.profileUsername} 
                                className={`w-full h-full rounded-full object-cover border-2 ${
                                  isDark ? 'border-dark-800' : 'border-white'
                                }`} 
                              />
                            </div>
                            {/* Name & Username */}
                            <div className="flex-1 min-w-0">
                              <h4 className={`font-bold text-[13px] leading-tight truncate tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                {log.profileUsername.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                              </h4>
                              <span className={`inline-flex items-center px-2 pt-0.5 pb-1 mt-1 rounded-md text-[11px] font-medium truncate ${
                                isDark 
                                  ? 'bg-dark-700/80 text-gray-400' 
                                  : 'bg-gray-100 text-gray-600'
                              }`}>
                                @{log.profileUsername}
                              </span>
                            </div>
                            {/* Status Badge */}
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[9px] font-bold uppercase tracking-wide border flex-shrink-0 ${
                              displayStatus === 'SUCCESS' ? 'border-green-500/40 text-green-400 bg-green-500/10' :
                              displayStatus === 'FALLBACK' ? 'border-orange-500/40 text-orange-400 bg-orange-500/10' :
                              'border-red-500/40 text-red-400 bg-red-500/10'
                            }`}>
                              {displayStatus}
                            </span>
                          </div>
                        </div>

                        {/* Card Body - Data Rows */}
                        <div className={`px-6 py-4 space-y-3 ${
                          isDark ? 'border-t border-dark-700/40' : 'border-t border-gray-100'
                        }`}>
                          {/* Execution ID Row */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Hash className={`w-[14px] h-[14px] ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
                              <span className={`text-[10px] font-semibold uppercase tracking-wider ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Execution ID</span>
                            </div>
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-mono font-semibold ${
                              isDark 
                                ? 'bg-dark-700/80 text-gray-300' 
                                : 'bg-gray-100 text-gray-700'
                            }`}>
                              {log.id.slice(0, 8)}
                            </span>
                          </div>

                          {/* Date/Time Row */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Clock className={`w-[14px] h-[14px] ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
                              <span className={`text-[10px] font-semibold uppercase tracking-wider ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Date & Time</span>
                            </div>
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-medium ${
                              isDark 
                                ? 'bg-dark-700/80 text-gray-300' 
                                : 'bg-gray-100 text-gray-700'
                            }`}>
                              {formatDate(log.createdAt)}
                            </span>
                          </div>

                          {/* Category Row */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Layers className={`w-[14px] h-[14px] ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
                              <span className={`text-[10px] font-semibold uppercase tracking-wider ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Category</span>
                            </div>
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                              isDark 
                                ? 'bg-dark-700/80 text-gray-300' 
                                : 'bg-gray-100 text-gray-700'
                            }`}>
                              {log.extractionType === 'STORY' ? 'Story' : 'Post'}
                            </span>
                          </div>

                          {/* Items Row */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Database className={`w-[14px] h-[14px] ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
                              <span className={`text-[10px] font-semibold uppercase tracking-wider ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Items Extracted</span>
                            </div>
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold tabular-nums ${
                              isDark 
                                ? 'bg-dark-700/80 text-gray-300' 
                                : 'bg-gray-100 text-gray-700'
                            }`}>
                              {log.itemsCount}
                            </span>
                          </div>

                          {/* API Provider Row */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Zap className={`w-[14px] h-[14px] ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
                              <span className={`text-[10px] font-semibold uppercase tracking-wider ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>API Provider</span>
                            </div>
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-medium truncate max-w-[140px] ${
                              isDark 
                                ? 'bg-dark-700/80 text-gray-300' 
                                : 'bg-gray-100 text-gray-700'
                            }`}>
                              {log.apiProvider}
                            </span>
                          </div>
                        </div>

                        {/* Card Footer - Actions */}
                        <div className={`px-6 py-3 ${
                          isDark ? 'border-t border-dark-700/40' : 'border-t border-gray-100'
                        }`}>
                          {/* View Files Button */}
                          {log.storageUrl ? (
                            <a 
                              href={log.storageUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`w-full py-2 px-3 rounded-md border text-[10px] font-semibold uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                                isDark 
                                  ? 'border-dark-700/40 text-gray-400 hover:bg-dark-700 hover:text-brand-yellow hover:border-dark-600' 
                                  : 'border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-amber-600'
                              }`}
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              Visualizar Arquivos
                            </a>
                          ) : (
                            <div className={`w-full py-2 px-3 rounded-md border text-[10px] font-semibold uppercase tracking-wider flex items-center justify-center gap-2 cursor-not-allowed ${
                              isDark 
                                ? 'border-dark-700/40 text-gray-600' 
                                : 'border-gray-200 text-gray-300'
                            }`}>
                              <ExternalLink className="w-3.5 h-3.5" />
                              Sem Arquivos
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
          </div>

          {/* Pagination - Shadcn Style */}
          {logs.length > 0 && (
            <div className={`flex items-center justify-center px-2 sm:px-4 py-3 sm:py-4 border rounded-xl ${
              isDark ? 'bg-dark-800/50 border-dark-700' : 'bg-white border-gray-200'
            }`}>
              <nav className="flex items-center gap-0.5 sm:gap-1" aria-label="Pagination">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className={`flex items-center gap-1 px-2 sm:px-3 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    currentPage === 1
                      ? isDark ? 'text-gray-600 cursor-not-allowed' : 'text-gray-300 cursor-not-allowed'
                      : isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">Previous</span>
                </button>

                {(() => {
                  const pages: (number | 'ellipsis')[] = [];
                  if (totalPages <= 5) {
                    for (let i = 1; i <= totalPages; i++) pages.push(i);
                  } else {
                    pages.push(1);
                    if (currentPage > 3) pages.push('ellipsis');
                    const start = Math.max(2, currentPage - 1);
                    const end = Math.min(totalPages - 1, currentPage + 1);
                    for (let i = start; i <= end; i++) pages.push(i);
                    if (currentPage < totalPages - 2) pages.push('ellipsis');
                    pages.push(totalPages);
                  }
                  return pages.map((page, idx) =>
                    page === 'ellipsis' ? (
                      <span key={`ellipsis-${idx}`} className={`px-2 py-2 text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                        ...
                      </span>
                    ) : (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        aria-current={currentPage === page ? 'page' : undefined}
                        className={`min-w-[32px] sm:min-w-[40px] h-8 sm:h-10 flex items-center justify-center text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                          currentPage === page
                            ? isDark 
                              ? 'bg-dark-700 border border-dark-600 text-white' 
                              : 'bg-gray-100 border border-gray-300 text-gray-900'
                            : isDark 
                              ? 'text-gray-400 hover:text-white hover:bg-dark-700' 
                              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                        }`}
                      >
                        {page}
                      </button>
                    )
                  );
                })()}

                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className={`flex items-center gap-1 px-2 sm:px-3 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                    currentPage === totalPages
                      ? isDark ? 'text-gray-600 cursor-not-allowed' : 'text-gray-300 cursor-not-allowed'
                      : isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <span className="hidden sm:inline">Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </nav>
            </div>
          )}
        </>
      )}

      {/* Custom Date Picker Modal */}
      {showDatePicker && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className={`border rounded-xl p-6 w-full max-w-sm ${
            isDark ? 'bg-dark-800 border-dark-700' : 'bg-white border-gray-200 shadow-xl'
          }`}>
            <div className="flex justify-between items-center mb-5">
              <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Custom Date Range</h3>
              <button 
                onClick={() => setShowDatePicker(false)}
                className={`transition-colors ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className={`block text-xs font-medium mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Quick Select</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'This Week', days: 7, isWeek: true },
                    { label: 'This Month', days: 30, isMonth: true },
                    { label: '60 Days', days: 60 },
                  ].map((preset) => {
                    const today = new Date();
                    let start: Date;
                    if (preset.isWeek) {
                      const dayOfWeek = today.getDay();
                      start = new Date(today);
                      start.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
                    } else if (preset.isMonth) {
                      start = new Date(today.getFullYear(), today.getMonth(), 1);
                    } else {
                      start = new Date(today);
                      start.setDate(today.getDate() - preset.days);
                    }
                    const startStr = start.toISOString().split('T')[0];
                    const endStr = today.toISOString().split('T')[0];
                    return (
                      <button
                        key={preset.label}
                        onClick={() => {
                          setCustomDateStart(startStr);
                          setCustomDateEnd(endStr);
                        }}
                        className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                          customDateStart === startStr && customDateEnd === endStr
                            ? 'bg-brand-yellow text-dark-900 border-brand-yellow'
                            : isDark 
                              ? 'border-dark-600 text-gray-300 hover:border-brand-yellow hover:text-white' 
                              : 'border-gray-300 text-gray-600 hover:border-amber-500 hover:text-gray-900'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className={`border-t pt-4 ${isDark ? 'border-dark-700' : 'border-gray-200'}`}>
                <label className={`block text-xs font-medium mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Custom Range</label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`block text-[10px] mb-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Start</label>
                    <input
                      type="date"
                      value={customDateStart}
                      onChange={(e) => setCustomDateStart(e.target.value)}
                      className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-yellow focus:border-transparent ${
                        isDark 
                          ? 'bg-dark-900 border-dark-700 text-white' 
                          : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-[10px] mb-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>End</label>
                    <input
                      type="date"
                      value={customDateEnd}
                      onChange={(e) => setCustomDateEnd(e.target.value)}
                      className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-yellow focus:border-transparent ${
                        isDark 
                          ? 'bg-dark-900 border-dark-700 text-white' 
                          : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                    />
                  </div>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowDatePicker(false)}
                  className={`flex-1 px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                    isDark 
                      ? 'border-dark-600 text-gray-300 hover:bg-dark-700' 
                      : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (customDateStart && customDateEnd) {
                      setPeriod('Custom');
                    }
                    setShowDatePicker(false);
                  }}
                  className="flex-1 px-4 py-2.5 rounded-lg bg-brand-yellow text-dark-900 text-sm font-semibold hover:bg-amber-400 transition-colors"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
