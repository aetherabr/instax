import React, { useState, useEffect, useCallback } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Calendar, Download, Activity, Users, AlertTriangle, HardDrive, RefreshCw, Loader2 } from 'lucide-react';
import { StatCard, StorageStatCard } from '../components/StatCard';
import { useTheme } from '../contexts/ThemeContext';
import {
  getDashboardMetrics,
  getChartData,
  getTopProfiles,
  getRecentActivity,
  type PeriodFilter,
  type ContentTypeFilter,
  type DashboardMetrics,
  type ChartDataPoint,
  type TopProfile,
  type ActivityLogEntry
} from '../services/dashboardService';

export const Dashboard: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  
  const [period, setPeriod] = useState<PeriodFilter>('7days');
  const [contentType, setContentType] = useState<ContentTypeFilter>('all');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [customDateStart, setCustomDateStart] = useState('');
  const [customDateEnd, setCustomDateEnd] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalExtracted: 0,
    apiSuccessRate: 0,
    activeProfiles: 0,
    failedExtractions: 0,
    storageUsedGB: 0,
    storageTotalGB: 5000
  });
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [topProfiles, setTopProfiles] = useState<TopProfile[]>([]);
  const [recentActivity, setRecentActivity] = useState<ActivityLogEntry[]>([]);

  const loadDashboardData = useCallback(async () => {
    const customRange = period === 'custom' && customDateStart && customDateEnd
      ? { start: customDateStart, end: customDateEnd }
      : undefined;

    try {
      setLoadError(null);
      const [
        metricsData,
        chartDataResult,
        topProfilesResult,
        activityResult
      ] = await Promise.all([
        getDashboardMetrics(period, contentType, customRange),
        getChartData(period, contentType, customRange),
        getTopProfiles(period, contentType, customRange),
        getRecentActivity(period, contentType, customRange, 12)
      ]);

      setMetrics(metricsData);
      setChartData(chartDataResult);
      setTopProfiles(topProfilesResult);
      setRecentActivity(activityResult);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
      console.error('Error loading dashboard data:', errorMessage, error);
      setLoadError(`Falha ao carregar dados: ${errorMessage}`);
    }
  }, [period, contentType, customDateStart, customDateEnd]);

  useEffect(() => {
    setIsLoading(true);
    loadDashboardData().finally(() => setIsLoading(false));
  }, [loadDashboardData]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadDashboardData();
    setIsRefreshing(false);
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
      {loadError && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 ${
          isDark ? 'bg-red-900/20 border-red-800 text-red-400' : 'bg-red-50 border-red-200 text-red-600'
        }`}>
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <span className="text-sm">{loadError}</span>
          <button 
            onClick={handleRefresh}
            className={`ml-auto px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
              isDark ? 'bg-red-800/30 hover:bg-red-800/50' : 'bg-red-100 hover:bg-red-200'
            }`}
          >
            Tentar novamente
          </button>
        </div>
      )}
      {/* Header with Selectors */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className={`text-xl sm:text-2xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>Dashboard Overview</h1>
            <button 
              onClick={handleRefresh}
              disabled={isRefreshing}
              className={`p-1.5 rounded-lg transition-colors ${
                isDark 
                  ? 'text-gray-500 hover:text-brand-yellow hover:bg-dark-700' 
                  : 'text-gray-400 hover:text-amber-600 hover:bg-gray-100'
              } ${isRefreshing ? 'animate-spin' : ''}`}
            >
              {isRefreshing ? <Loader2 className="w-4 h-4" /> : <RefreshCw className="w-4 h-4" />}
            </button>
          </div>
          <p className={`text-xs sm:text-sm mt-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Real-time extraction metrics and performance</p>
        </div>

        {/* Selectors */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3 overflow-x-auto lg:justify-end">
          {/* Period Selector */}
          <div className={`flex items-center rounded-lg p-1 flex-shrink-0 ${
            isDark ? 'bg-dark-800 border border-dark-700' : 'bg-gray-100 border border-gray-200'
          }`}>
            <button
              onClick={() => setPeriod('today')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                period === 'today' 
                  ? 'bg-brand-yellow text-dark-900' 
                  : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Today
            </button>
            <button
              onClick={() => setPeriod('yesterday')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                period === 'yesterday' 
                  ? 'bg-brand-yellow text-dark-900' 
                  : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Yesterday
            </button>
            <button
              onClick={() => setPeriod('7days')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                period === '7days' 
                  ? 'bg-brand-yellow text-dark-900' 
                  : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              7 Days
            </button>
            <button
              onClick={() => setShowDatePicker(true)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all flex items-center gap-1.5 ${
                period === 'custom' 
                  ? 'bg-brand-yellow text-dark-900' 
                  : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Calendar className="w-3 h-3" />
              {period === 'custom' && customDateStart && customDateEnd 
                ? <>
                    <span className="font-semibold">{customDateStart.split('-').reverse().join('/')}</span>
                    <span className="mx-1">→</span>
                    <span className="font-semibold">{customDateEnd.split('-').reverse().join('/')}</span>
                  </>
                : 'Custom'}
            </button>
          </div>

          {/* Content Type Selector */}
          <div className={`flex items-center rounded-lg p-1 flex-shrink-0 ${
            isDark ? 'bg-dark-800 border border-dark-700' : 'bg-gray-100 border border-gray-200'
          }`}>
            <button
              onClick={() => setContentType('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                contentType === 'all' 
                  ? 'bg-blue-500 text-white' 
                  : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setContentType('stories')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                contentType === 'stories' 
                  ? 'bg-blue-500 text-white' 
                  : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Stories
            </button>
            <button
              onClick={() => setContentType('posts')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                contentType === 'posts' 
                  ? 'bg-blue-500 text-white' 
                  : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Posts
            </button>
          </div>
        </div>
      </div>

      {/* Loading Overlay */}
      {isLoading && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className={`w-8 h-8 animate-spin ${isDark ? 'text-brand-yellow' : 'text-amber-500'}`} />
        </div>
      )}

      {!isLoading && (
        <>
          {/* Metrics Grid - 5 cards in a row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3">
            <StatCard 
              label="Total Extracted" 
              value={formatNumber(metrics.totalExtracted)} 
              icon={Download}
            />
            <StatCard 
              label="API Success Rate" 
              value={`${metrics.apiSuccessRate}%`} 
              icon={Activity}
            />
            <StatCard 
              label="Active Profiles" 
              value={metrics.activeProfiles.toString()} 
              icon={Users}
            />
            <StatCard 
              label="Failed Extractions" 
              value={metrics.failedExtractions.toString()} 
              icon={AlertTriangle}
            />
            <StorageStatCard 
              label="Storage Used" 
              value={metrics.storageUsedGB > 0 ? `${metrics.storageUsedGB} GB` : '—'}
              total={`${(metrics.storageTotalGB / 1000).toFixed(0)} TB`}
              icon={HardDrive}
            />
          </div>

          {/* Main Charts Area */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            {/* Large Chart */}
            <div className={`lg:col-span-2 p-4 sm:p-6 rounded-xl border backdrop-blur-md ${
              isDark ? 'bg-dark-800/50 border-dark-700' : 'bg-white/80 border-gray-200 shadow-sm'
            }`}>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-0 mb-4 sm:mb-6">
                <div>
                  <h3 className={`text-base font-bold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>Extraction Volume</h3>
                  <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Content extracted over time</p>
                </div>
                <div className="flex gap-4">
                  <span className={`flex items-center text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    <div className="w-2 h-2 rounded-full bg-brand-yellow mr-2"></div> Stories
                  </span>
                  <span className={`flex items-center text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    <div className="w-2 h-2 rounded-full bg-blue-500 mr-2"></div> Posts
                  </span>
                </div>
              </div>
              <div className="h-64 w-full">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorStories" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#ffcd38" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#ffcd38" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorPosts" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#27272a' : '#e5e7eb'} vertical={false} />
                      <XAxis dataKey="name" stroke={isDark ? '#71717a' : '#9ca3af'} axisLine={false} tickLine={false} tick={{fontSize: 11}} dy={10} />
                      <YAxis stroke={isDark ? '#71717a' : '#9ca3af'} axisLine={false} tickLine={false} tick={{fontSize: 11}} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: isDark ? '#18181b' : '#ffffff', 
                          borderColor: isDark ? '#27272a' : '#e5e7eb', 
                          color: isDark ? '#fff' : '#111827', 
                          borderRadius: '8px', 
                          fontSize: '12px',
                          boxShadow: isDark ? 'none' : '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                        }} 
                        itemStyle={{ color: isDark ? '#fff' : '#111827' }}
                      />
                      <Area type="monotone" dataKey="stories" stroke="#ffcd38" strokeWidth={2} fillOpacity={1} fill="url(#colorStories)" />
                      <Area type="monotone" dataKey="posts" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorPosts)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className={`flex items-center justify-center h-full ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    <p className="text-sm">Nenhum dado disponível para o período selecionado</p>
                  </div>
                )}
              </div>
            </div>

            {/* Top Profiles */}
            <div className={`p-4 sm:p-6 rounded-xl border backdrop-blur-md ${
              isDark ? 'bg-dark-800/50 border-dark-700' : 'bg-white/80 border-gray-200 shadow-sm'
            }`}>
              <div className="flex justify-between items-center mb-5">
                <div>
                  <h3 className={`text-base font-bold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>Top Profiles</h3>
                  <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>By extraction volume</p>
                </div>
              </div>
              <div className={`divide-y ${isDark ? 'divide-dark-700' : 'divide-gray-200'}`}>
                {topProfiles.length > 0 ? (
                  topProfiles.map((profile, idx) => (
                    <div key={profile.profileId} className={`flex items-center gap-3 py-3.5 transition-colors ${
                      isDark 
                        ? 'hover:bg-dark-700/30' 
                        : 'hover:bg-gray-50'
                    }`}>
                      <span className={`text-sm font-bold w-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{idx + 1}</span>
                      <img 
                        src={profile.avatarUrl || `https://ui-avatars.com/api/?name=${profile.username}&background=random`} 
                        alt={profile.username} 
                        className={`w-7 h-7 rounded-full object-cover flex-shrink-0 ${isDark ? 'bg-dark-800' : 'bg-gray-100'}`} 
                      />
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm truncate ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>@{profile.username}</p>
                      </div>
                      <span className={`text-sm font-semibold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{profile.extracted.toLocaleString()}</span>
                    </div>
                  ))
                ) : (
                  <div className={`py-8 text-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                    <p className="text-sm">Nenhum perfil encontrado</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Live Activity */}
          <div className="grid grid-cols-1 gap-4 sm:gap-6">
            {/* Recent Activity Table */}
            <div className={`border rounded-xl overflow-hidden backdrop-blur-md ${
              isDark ? 'bg-dark-800/50 border-dark-700' : 'bg-white/80 border-gray-200 shadow-sm'
            }`}>
              <div className={`p-4 flex justify-between items-center ${
                isDark ? 'border-b border-dark-700' : 'border-b border-gray-200'
              }`}>
                <div>
                  <h3 className={`text-base font-bold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>Live Activity</h3>
                  <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Real-time extraction log</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className={`${isDark ? 'bg-dark-900/50 border-b border-dark-700' : 'bg-gray-50 border-b border-gray-200'}`}>
                    <tr>
                      <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>ID</th>
                      <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Time</th>
                      <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Profile</th>
                      <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Action</th>
                      <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Items</th>
                      <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Status</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-dark-700' : 'divide-gray-200'}`}>
                    {recentActivity.length > 0 ? (
                      recentActivity.slice(0, 12).map((log) => {
                        const actionType = log.action.includes('Stories') ? 'STORY' : log.action.includes('Posts') ? 'POST' : 'PROFILE';
                        const statusLabel = log.status === 'SUCCESS' ? 'Success' : log.status === 'FAILURE' ? 'Failure' : 'Fallback';
                        return (
                          <tr key={log.id} className={`transition-colors ${isDark ? 'hover:bg-dark-700/30' : 'hover:bg-gray-50'}`}>
                            <td className={`px-4 py-3 text-sm font-mono whitespace-nowrap ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{log.id}</td>
                            <td className={`px-4 py-3 text-sm whitespace-nowrap ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{log.relativeTime}</td>
                            <td className={`px-4 py-3`}>
                              <div className="flex items-center gap-2">
                                <div className="relative w-7 h-7 flex-shrink-0">
                                  <img 
                                    src={log.avatarUrl || `https://ui-avatars.com/api/?name=${log.profile}&background=random`} 
                                    alt={log.profile} 
                                    className={`w-7 h-7 rounded-full object-cover ${isDark ? 'bg-dark-800' : 'bg-gray-100'}`} 
                                  />
                                </div>
                                <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>@{log.profile}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex items-center px-3 py-1 rounded-md text-xs font-semibold ${
                                actionType === 'STORY' 
                                  ? 'bg-purple-500/20 text-purple-400' 
                                  : actionType === 'PROFILE'
                                  ? 'bg-green-500/20 text-green-400'
                                  : 'bg-blue-500/20 text-blue-400'
                              }`}>
                                {actionType === 'STORY' ? 'Story' : actionType === 'PROFILE' ? 'Profile' : 'Post'}
                              </span>
                            </td>
                            <td className={`px-4 py-3 text-sm font-medium text-center ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                              {String(log.itemsCount).padStart(2, '0')}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full font-medium ${
                                log.status === 'SUCCESS' ? 'bg-green-500/10 text-green-500' :
                                log.status === 'FAILURE' ? 'bg-red-500/10 text-red-500' :
                                'bg-orange-500/10 text-orange-500'
                              }`} style={{ fontSize: '10px' }}>
                                {statusLabel}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className={`px-4 py-8 text-center text-sm ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                          Nenhuma atividade no período selecionado
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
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
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowDatePicker(false)}
                className={`flex-1 px-4 py-2.5 text-sm font-medium border rounded-lg transition-colors ${
                  isDark 
                    ? 'text-gray-400 bg-dark-900 border-dark-700 hover:text-white hover:border-dark-600' 
                    : 'text-gray-600 bg-gray-100 border-gray-300 hover:text-gray-900 hover:bg-gray-200'
                }`}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setPeriod('custom');
                  setShowDatePicker(false);
                }}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-dark-900 bg-brand-yellow rounded-lg hover:bg-brand-yellow/90 transition-colors"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
