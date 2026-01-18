import React, { useState, useEffect } from 'react';
import { Plus, Search, ArrowUpDown, Pencil, Trash2, Eye, ChevronDown, ChevronLeft, ChevronRight, Activity, LayoutGrid, List, Layers, Database, Instagram, Clock, Loader2, RefreshCw } from 'lucide-react';
import { getProfiles, deleteProfile } from '../services/profileService';
import { getLogStatsForProfiles, ProfileLogStats } from '../services/extractionLogService';
import type { Profile, ContentType, DbProfile, FrequencyLevel } from '../types';
import { useTheme } from '../contexts/ThemeContext';

interface ExtendedProfile extends Profile {
  frequencyStories: FrequencyLevel;
  frequencyPosts: FrequencyLevel;
  frequencyProfile: FrequencyLevel;
  storiesItems: number;
  postsItems: number;
  monitoringDays: number;
}

interface ProfilesProps {
  onViewProfile: (profile: Profile) => void;
  onEditProfile: (profile: Profile) => void;
  onAddProfile: () => void;
}

function calculateMonitoringDays(createdAt: string): number {
  const created = new Date(createdAt);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - created.getTime());
  return Math.floor(diffTime / (1000 * 60 * 60 * 24));
}

function dbProfileToProfile(db: DbProfile, stats?: ProfileLogStats): ExtendedProfile {
  return {
    id: db.id,
    username: db.username,
    fullName: db.full_name || db.username,
    avatarUrl: db.profile_pic_url || `https://ui-avatars.com/api/?name=${db.username}&background=random`,
    status: db.status,
    frequency: db.frequency_stories === 'HIGH' ? 4 : db.frequency_stories === 'MEDIUM' ? 2 : 1,
    lastScraped: db.last_synced_at ? new Date(db.last_synced_at).toLocaleDateString() : 'Never',
    categories: db.content_formats as ContentType[],
    totalMedia: db.posts_count || 0,
    bio: db.bio || undefined,
    externalLink: db.external_url || undefined,
    instagramId: db.instagram_id || undefined,
    facebookId: db.facebook_id || undefined,
    addedDate: new Date(db.created_at).toLocaleDateString(),
    isVerified: db.is_verified,
    isPrivate: db.is_private,
    createdAt: db.created_at,
    followersCount: db.followers_count,
    followingCount: db.following_count,
    postsCount: db.posts_count,
    engagementRate: db.engagement_rate,
    frequencyStories: db.frequency_stories || 'LOW',
    frequencyPosts: db.frequency_posts || 'LOW',
    frequencyProfile: db.frequency_profile || 'LOW',
    storiesItems: stats?.storiesItems || 0,
    postsItems: stats?.postsItems || 0,
    monitoringDays: calculateMonitoringDays(db.created_at),
  };
}

export const Profiles: React.FC<ProfilesProps> = ({ onViewProfile, onEditProfile, onAddProfile }) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [searchTerm, setSearchTerm] = useState('');
  const [profiles, setProfiles] = useState<ExtendedProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('Newest');
  const [viewMode, setViewMode] = useState<'table' | 'gallery'>('gallery');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const pageSize = 12;

  useEffect(() => {
    fetchProfiles();
  }, []);

  const fetchProfiles = async () => {
    try {
      setLoading(true);
      setError(null);
      const dbProfiles = await getProfiles();
      
      const profileIds = dbProfiles.map(p => p.id);
      const statsMap = await getLogStatsForProfiles(profileIds);
      
      const convertedProfiles = dbProfiles.map(db => 
        dbProfileToProfile(db, statsMap.get(db.id))
      );
      setProfiles(convertedProfiles);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load profiles');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este perfil?')) return;
    
    try {
      setDeletingId(id);
      await deleteProfile(id);
      setProfiles(prev => prev.filter(p => p.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete profile');
    } finally {
      setDeletingId(null);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchProfiles();
    setIsRefreshing(false);
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, sortBy, viewMode]);

  const filteredProfiles = profiles.filter(p => {
    const matchesSearch = p.username.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.fullName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.ceil(filteredProfiles.length / pageSize);
  const paginatedProfiles = filteredProfiles.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, '...', totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }
    return pages;
  };

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className={`w-8 h-8 animate-spin ${isDark ? 'text-brand-yellow' : 'text-amber-500'}`} />
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Carregando perfis...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 flex items-center justify-center min-h-[400px]">
        <div className={`text-center p-6 rounded-xl border ${isDark ? 'bg-red-500/10 border-red-500/20' : 'bg-red-50 border-red-200'}`}>
          <p className={`text-sm ${isDark ? 'text-red-400' : 'text-red-600'}`}>{error}</p>
          <button 
            onClick={fetchProfiles}
            className="mt-4 px-4 py-2 bg-brand-yellow text-dark-900 rounded-lg text-sm font-medium hover:bg-[#eebb20]"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 lg:space-y-8 relative">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className={`text-xl sm:text-2xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>Monitored Profiles</h2>
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className={`p-2 rounded-lg transition-colors ${
                isDark 
                  ? 'text-gray-400 hover:text-brand-yellow hover:bg-dark-700' 
                  : 'text-gray-500 hover:text-amber-600 hover:bg-gray-100'
              } disabled:opacity-50`}
              title="Atualizar"
            >
              {isRefreshing ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <RefreshCw className="w-5 h-5" />
              )}
            </button>
          </div>
          <p className={`mt-1 text-xs sm:text-sm tracking-tight ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Manage target accounts and extraction frequency.</p>
        </div>
        <button 
            onClick={onAddProfile}
            className="bg-brand-yellow text-dark-900 px-3 sm:px-4 py-2 rounded-lg font-bold hover:bg-[#eebb20] transition-colors flex items-center gap-2 tracking-tight shadow-lg shadow-brand-yellow/10 text-sm"
        >
          <Plus className="w-4 h-4" /> <span className="hidden sm:inline">Add</span> Profile
        </button>
      </div>

      <div className={`p-4 rounded-lg border ${
        isDark ? 'bg-dark-800/50 border-dark-700' : 'bg-white border-gray-200 shadow-sm'
      }`}>
            <div className="flex items-center gap-2 flex-wrap">
                <div className="relative group flex-1 min-w-[180px]">
                    <div className={`absolute inset-0 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none ${
                      isDark ? 'bg-gradient-to-r from-brand-yellow/5 to-transparent' : 'bg-gradient-to-r from-amber-50 to-transparent'
                    }`} />
                    <Search className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 z-10 transition-colors ${
                      isDark ? 'text-gray-500 group-hover:text-brand-yellow' : 'text-gray-400 group-hover:text-amber-600'
                    }`} />
                    <input 
                        type="text" 
                        placeholder="Search..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className={`relative backdrop-blur-sm border rounded-lg pl-9 pr-4 py-2 text-sm outline-none transition-all w-full ${
                          isDark 
                            ? 'bg-dark-800/50 border-dark-600/50 text-white placeholder:text-gray-600 focus:border-brand-yellow/50 focus:ring-2 focus:ring-brand-yellow/20 hover:border-dark-500 hover:bg-dark-800' 
                            : 'bg-white border-gray-300 text-gray-900 placeholder:text-gray-400 focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20 hover:border-gray-400'
                        }`}
                    />
                </div>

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
                        <option value="ACTIVE">Active</option>
                        <option value="PAUSED">Paused</option>
                        <option value="ERROR">Error</option>
                    </select>
                    <ChevronDown className={`w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                      isDark ? 'text-gray-500 group-hover:text-gray-400' : 'text-gray-400 group-hover:text-gray-600'
                    }`} />
                </div>

                <div className="relative group w-[calc(50%-4px)] sm:w-auto sm:min-w-[145px]">
                    <div className={`absolute inset-0 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none ${
                      isDark ? 'bg-gradient-to-r from-brand-yellow/5 to-transparent' : 'bg-gradient-to-r from-amber-50 to-transparent'
                    }`} />
                    <ArrowUpDown className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 z-10 transition-colors ${
                      isDark ? 'text-gray-500 group-hover:text-brand-yellow' : 'text-gray-400 group-hover:text-amber-600'
                    }`} />
                    <select 
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className={`relative backdrop-blur-sm border rounded-lg pl-9 pr-10 py-2 text-sm appearance-none outline-none cursor-pointer transition-all w-full ${
                          isDark 
                            ? 'bg-dark-800/50 border-dark-600/50 text-white focus:border-brand-yellow/50 focus:ring-2 focus:ring-brand-yellow/20 hover:border-dark-500 hover:bg-dark-800' 
                            : 'bg-white border-gray-300 text-gray-900 focus:border-amber-500/50 focus:ring-2 focus:ring-amber-500/20 hover:border-gray-400'
                        }`}
                    >
                        <option value="Newest">Newest Added</option>
                        <option value="Oldest">Oldest Added</option>
                        <option value="Media">Media Count</option>
                        <option value="Name">Name (A-Z)</option>
                    </select>
                    <ChevronDown className={`w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                      isDark ? 'text-gray-500 group-hover:text-gray-400' : 'text-gray-400 group-hover:text-gray-600'
                    }`} />
                </div>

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

      {profiles.length === 0 && (
        <div className={`text-center py-12 rounded-xl border ${isDark ? 'bg-dark-800/50 border-dark-700' : 'bg-gray-50 border-gray-200'}`}>
          <Instagram className={`w-12 h-12 mx-auto mb-4 ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
          <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>Nenhum perfil cadastrado</h3>
          <p className={`text-sm mb-4 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Adicione seu primeiro perfil para começar o monitoramento</p>
          <button 
            onClick={onAddProfile}
            className="bg-brand-yellow text-dark-900 px-4 py-2 rounded-lg font-bold hover:bg-[#eebb20] transition-colors inline-flex items-center gap-2 text-sm"
          >
            <Plus className="w-4 h-4" /> Adicionar Perfil
          </button>
        </div>
      )}

      {viewMode === 'table' && profiles.length > 0 && (
      <div className={`border rounded-lg overflow-hidden ${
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
                        <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-center cursor-pointer group transition-colors ${
                          isDark ? 'text-gray-400 hover:text-white border-r border-dark-800' : 'text-gray-500 hover:text-gray-900 border-r border-gray-100'
                        } last:border-r-0`}>
                            <div className="flex items-center justify-center gap-2">User <ArrowUpDown className={`w-3 h-3 ${isDark ? 'text-dark-600 group-hover:text-gray-400' : 'text-gray-300 group-hover:text-gray-500'}`} /></div>
                        </th>
                        <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-center cursor-pointer group transition-colors ${
                          isDark ? 'text-gray-400 hover:text-white border-r border-dark-800' : 'text-gray-500 hover:text-gray-900 border-r border-gray-100'
                        } last:border-r-0`}>
                            <div className="flex items-center justify-center gap-2">Name <ArrowUpDown className={`w-3 h-3 ${isDark ? 'text-dark-600 group-hover:text-gray-400' : 'text-gray-300 group-hover:text-gray-500'}`} /></div>
                        </th>
                        <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-center cursor-pointer group transition-colors ${
                          isDark ? 'text-gray-400 hover:text-white border-r border-dark-800' : 'text-gray-500 hover:text-gray-900 border-r border-gray-100'
                        } last:border-r-0`}>
                             <div className="flex items-center justify-center gap-2">Monitoring <ArrowUpDown className={`w-3 h-3 ${isDark ? 'text-dark-600 group-hover:text-gray-400' : 'text-gray-300 group-hover:text-gray-500'}`} /></div>
                        </th>
                        <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-center cursor-pointer group transition-colors ${
                          isDark ? 'text-gray-400 hover:text-white border-r border-dark-800' : 'text-gray-500 hover:text-gray-900 border-r border-gray-100'
                        } last:border-r-0`}>
                             <div className="flex items-center justify-center gap-2">Status <ArrowUpDown className={`w-3 h-3 ${isDark ? 'text-dark-600 group-hover:text-gray-400' : 'text-gray-300 group-hover:text-gray-500'}`} /></div>
                        </th>
                        <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-center cursor-pointer group transition-colors ${
                          isDark ? 'text-gray-400 hover:text-white border-r border-dark-800' : 'text-gray-500 hover:text-gray-900 border-r border-gray-100'
                        } last:border-r-0`}>
                             <div className="flex items-center justify-center gap-2">Extracted Items <ArrowUpDown className={`w-3 h-3 ${isDark ? 'text-dark-600 group-hover:text-gray-400' : 'text-gray-300 group-hover:text-gray-500'}`} /></div>
                        </th>
                        <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-center cursor-pointer group transition-colors ${
                          isDark ? 'text-gray-400 hover:text-white border-r border-dark-800' : 'text-gray-500 hover:text-gray-900 border-r border-gray-100'
                        } last:border-r-0`}>
                             <div className="flex items-center justify-center gap-2">Last Scraped <ArrowUpDown className={`w-3 h-3 ${isDark ? 'text-dark-600 group-hover:text-gray-400' : 'text-gray-300 group-hover:text-gray-500'}`} /></div>
                        </th>
                        <th className={`px-4 py-3 text-xs font-medium uppercase tracking-wider text-center ${
                          isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'
                        } last:border-r-0`}>
                            Action
                        </th>
                    </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-dark-800' : 'divide-gray-100'}`}>
                    {paginatedProfiles.map((profile) => (
                        <tr key={profile.id} className={`h-16 group transition-colors ${
                          isDark ? 'bg-dark-900 hover:bg-dark-800/50' : 'bg-white hover:bg-gray-50'
                        }`}>
                            <td className={`px-4 py-3 text-center ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'} last:border-r-0`}>
                                <div className={`w-4 h-4 rounded border mx-auto cursor-pointer ${
                                  isDark ? 'border-dark-600 hover:border-brand-yellow' : 'border-gray-300 hover:border-amber-500'
                                }`}></div>
                            </td>

                            <td className={`px-4 py-3 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'} last:border-r-0`}>
                                <div className="flex items-center gap-3">
                                    <div className="relative w-8 h-8 flex-shrink-0">
                                        <img src={profile.avatarUrl} alt={profile.username} className={`w-8 h-8 rounded-full object-cover ${isDark ? 'bg-dark-800' : 'bg-gray-100'}`} />
                                        <div className={`absolute -bottom-1 -right-1 rounded-full p-0.5 ${isDark ? 'bg-dark-900' : 'bg-white'}`}>
                                            <Instagram className={`w-3 h-3 ${isDark ? 'text-gray-400' : 'text-gray-500'}`} />
                                        </div>
                                    </div>
                                    <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>@{profile.username}</span>
                                </div>
                            </td>

                            <td className={`px-4 py-3 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'} last:border-r-0`}>
                                <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{profile.fullName}</span>
                            </td>

                            <td className={`px-4 py-3 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'} last:border-r-0`}>
                                <div className="flex gap-2">
                                    {profile.categories.includes('STORY') && (
                                        <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                                          isDark 
                                            ? 'bg-dark-700/80 text-gray-300' 
                                            : 'bg-gray-100 text-gray-700'
                                        }`}>Story</span>
                                    )}
                                    {profile.categories.includes('POST') && (
                                        <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                                          isDark 
                                            ? 'bg-dark-700/80 text-gray-300' 
                                            : 'bg-gray-100 text-gray-700'
                                        }`}>Post</span>
                                    )}
                                </div>
                            </td>

                            <td className={`px-4 py-3 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'} last:border-r-0`}>
                                <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[9px] font-bold uppercase tracking-wide border ${
                                    profile.status === 'ACTIVE' ? 'border-green-500/40 text-green-400 bg-green-500/10' :
                                    profile.status === 'PAUSED' ? 'border-orange-500/40 text-orange-400 bg-orange-500/10' :
                                    'border-red-500/40 text-red-400 bg-red-500/10'
                                }`}>
                                    {profile.status}
                                </span>
                            </td>

                            <td className={`px-4 py-3 text-center ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'} last:border-r-0`}>
                                <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{(profile.storiesItems + profile.postsItems).toLocaleString()}</span>
                            </td>

                            <td className={`px-4 py-3 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'} last:border-r-0`}>
                                <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{profile.lastScraped}</span>
                            </td>

                            <td className={`px-4 py-3 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'} last:border-r-0`}>
                                <div className="flex items-center justify-end gap-3 opacity-60 group-hover:opacity-100 transition-opacity">
                                    <button 
                                        onClick={() => onViewProfile(profile)}
                                        className={`transition-colors ${isDark ? 'text-gray-400 hover:text-brand-yellow' : 'text-gray-500 hover:text-amber-600'}`} 
                                        title="View"
                                    >
                                        <Eye className="w-4 h-4" />
                                    </button>
                                    <button 
                                        onClick={() => onEditProfile(profile)}
                                        className={`transition-colors ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`} 
                                        title="Edit"
                                    >
                                        <Pencil className="w-4 h-4" />
                                    </button>
                                    <button 
                                        onClick={() => handleDelete(profile.id)}
                                        disabled={deletingId === profile.id}
                                        className={`transition-colors ${isDark ? 'text-gray-400 hover:text-red-400' : 'text-gray-500 hover:text-red-600'} disabled:opacity-50`} 
                                        title="Delete"
                                    >
                                        {deletingId === profile.id ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <Trash2 className="w-4 h-4" />
                                        )}
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
      </div>
      )}

      {viewMode === 'gallery' && profiles.length > 0 && (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {paginatedProfiles.map((profile) => (
                    <div 
                        key={profile.id} 
                        className={`group rounded-xl border overflow-hidden transition-all duration-300 ${
                          isDark 
                            ? 'bg-dark-800/50 border-dark-700 hover:border-dark-600' 
                            : 'bg-white/80 border-gray-200 hover:border-gray-300 shadow-sm'
                        }`}
                    >
                        <div className="px-6 py-3">
                            <div className="flex items-center gap-2.5">
                                <div className={`w-[52px] h-[52px] rounded-full p-[2px] flex-shrink-0 ${
                                  isDark ? 'bg-dark-600/80' : 'bg-gray-100'
                                }`}>
                                    <img 
                                        src={profile.avatarUrl} 
                                        alt={profile.username} 
                                        className={`w-full h-full rounded-full object-cover border-2 ${
                                          isDark ? 'border-dark-800' : 'border-white'
                                        }`} 
                                    />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className={`font-bold text-[13px] leading-tight truncate tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                        {profile.fullName}
                                    </h4>
                                    <span className={`inline-flex items-center px-2 pt-0.5 pb-1 mt-1 rounded-md text-[11px] font-medium truncate ${
                                      isDark 
                                        ? 'bg-dark-700/80 text-gray-400' 
                                        : 'bg-gray-100 text-gray-600'
                                    }`}>
                                        @{profile.username}
                                    </span>
                                </div>
                                <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[9px] font-bold uppercase tracking-wide border flex-shrink-0 ${
                                    profile.status === 'ACTIVE' ? 'border-green-500/40 text-green-400 bg-green-500/10' :
                                    profile.status === 'PAUSED' ? 'border-orange-500/40 text-orange-400 bg-orange-500/10' :
                                    'border-red-500/40 text-red-400 bg-red-500/10'
                                }`}>
                                    {profile.status}
                                </span>
                            </div>
                        </div>

                        <div className={`px-6 py-4 space-y-2.5 ${
                          isDark ? 'border-t border-dark-700/40' : 'border-t border-gray-100'
                        }`}>
                            <div className="flex items-center justify-between">
                                <span className={`text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Monitoring</span>
                                <div className="flex gap-1.5">
                                    {profile.categories.includes('STORY') && (
                                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold ${
                                          isDark ? 'bg-dark-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'
                                        }`}>Story</span>
                                    )}
                                    {profile.categories.includes('POST') && (
                                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold ${
                                          isDark ? 'bg-dark-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'
                                        }`}>Post</span>
                                    )}
                                </div>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className={`text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Last Scraped</span>
                                <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{profile.lastScraped}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className={`text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Stories Items</span>
                                <span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{profile.storiesItems.toLocaleString()}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className={`text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Posts Items</span>
                                <span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{profile.postsItems.toLocaleString()}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className={`text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Mon. Days</span>
                                <span className={`text-xs font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{profile.monitoringDays}</span>
                            </div>
                        </div>

                        <div className={`px-6 py-3 flex items-center justify-end gap-2 ${
                          isDark ? 'border-t border-dark-700/40' : 'border-t border-gray-100'
                        }`}>
                            <button 
                                onClick={() => onViewProfile(profile)}
                                className={`p-2 rounded-lg transition-colors ${
                                  isDark ? 'hover:bg-dark-700 text-gray-400 hover:text-brand-yellow' : 'hover:bg-gray-100 text-gray-500 hover:text-amber-600'
                                }`}
                                title="View"
                            >
                                <Eye className="w-4 h-4" />
                            </button>
                            <button 
                                onClick={() => onEditProfile(profile)}
                                className={`p-2 rounded-lg transition-colors ${
                                  isDark ? 'hover:bg-dark-700 text-gray-400 hover:text-white' : 'hover:bg-gray-100 text-gray-500 hover:text-gray-900'
                                }`}
                                title="Edit"
                            >
                                <Pencil className="w-4 h-4" />
                            </button>
                            <button 
                                onClick={() => handleDelete(profile.id)}
                                disabled={deletingId === profile.id}
                                className={`p-2 rounded-lg transition-colors ${
                                  isDark ? 'hover:bg-dark-700 text-gray-400 hover:text-red-400' : 'hover:bg-gray-100 text-gray-500 hover:text-red-600'
                                } disabled:opacity-50`}
                                title="Delete"
                            >
                                {deletingId === profile.id ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <Trash2 className="w-4 h-4" />
                                )}
                            </button>
                        </div>
                    </div>
                ))}
      </div>
      )}

      {/* Pagination - Shadcn Style */}
      {profiles.length > 0 && totalPages > 1 && (
        <div className={`flex items-center justify-center px-4 py-4 border rounded-xl ${
          isDark ? 'bg-dark-800/50 border-dark-700' : 'bg-white border-gray-200'
        }`}>
          <nav className="flex items-center gap-1" aria-label="Pagination">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className={`flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                currentPage === 1
                  ? isDark ? 'text-gray-600 cursor-not-allowed' : 'text-gray-300 cursor-not-allowed'
                  : isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Previous</span>
            </button>

            <div className="flex items-center gap-1 mx-2">
              {getPageNumbers().map((page, index) => (
                typeof page === 'number' ? (
                  <button
                    key={index}
                    onClick={() => setCurrentPage(page)}
                    className={`min-w-[36px] h-9 px-3 text-sm font-medium rounded-lg transition-colors ${
                      currentPage === page
                        ? 'bg-brand-yellow text-dark-900'
                        : isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                  >
                    {page}
                  </button>
                ) : (
                  <span key={index} className={`px-2 ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>...</span>
                )
              ))}
            </div>

            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className={`flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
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
    </div>
  );
};
