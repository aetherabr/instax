import React, { useState, useCallback, useEffect } from 'react';
import {
  Save,
  RefreshCw,
  Trash2,
  Plus,
  Pencil,
  Cloud,
  Zap,
  X,
  Server,
  Lock,
  Loader2,
  AlertCircle,
  HardDrive,
} from 'lucide-react';
import { getProviders, createProvider, updateProvider, deleteProvider } from '../services/apiProviderService';
import { getStorageConfigs, createStorageConfig, updateStorageConfig, deleteStorageConfig } from '../services/storageConfigService';
import type { ApiConfig, DbApiProvider, CreateApiProviderInput, UpdateApiProviderInput, DbStorageConfig, CreateStorageConfigInput, UpdateStorageConfigInput, StorageCategory, StorageProvider } from '../types';
import { useTheme } from '../contexts/ThemeContext';

function dbProviderToApiConfig(db: DbApiProvider): ApiConfig {
  return {
    id: db.id,
    name: db.name,
    category: db.category,
    endpoint: db.endpoint,
    priority: db.priority,
    status: db.is_active ? 'ONLINE' : 'OFFLINE',
    successRate: db.success_rate,
    totalRequests: db.total_requests,
    isFallback: db.priority > 1,
  };
}

export const Settings: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [activeTab, setActiveTab] = useState<'API' | 'STORAGE'>('API');
  const [apis, setApis] = useState<ApiConfig[]>([]);
  const [rawProviders, setRawProviders] = useState<DbApiProvider[]>([]);
  const [testingConnection, setTestingConnection] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalCategory, setModalCategory] = useState<'STORY' | 'POST' | 'PROFILE' | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [editingApi, setEditingApi] = useState<DbApiProvider | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    endpoint: '',
    apiKey: '',
    timeout: '5000',
  });

  // Storage states
  const [storageConfigs, setStorageConfigs] = useState<DbStorageConfig[]>([]);
  const [storageLoading, setStorageLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [isStorageModalOpen, setIsStorageModalOpen] = useState(false);
  const [storageModalCategory, setStorageModalCategory] = useState<StorageCategory | null>(null);
  const [editingStorage, setEditingStorage] = useState<DbStorageConfig | null>(null);
  const [storageSaving, setSavingStorage] = useState(false);
  const [deletingStorageId, setDeletingStorageId] = useState<string | null>(null);
  const [testingStorageId, setTestingStorageId] = useState<string | null>(null);

  const [storageFormData, setStorageFormData] = useState({
    name: '',
    provider: 'R2' as StorageProvider,
    endpoint: '',
    bucket: '',
    region: 'auto',
    accessKeyId: '',
    secretAccessKey: '',
    publicBaseUrl: '',
  });

  useEffect(() => {
    async function loadProviders() {
      try {
        setLoading(true);
        setError(null);
        const data = await getProviders();
        setRawProviders(data);
        setApis(data.map(dbProviderToApiConfig));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load providers');
      } finally {
        setLoading(false);
      }
    }
    loadProviders();
  }, []);

  useEffect(() => {
    async function loadStorageConfigs() {
      try {
        setStorageLoading(true);
        setStorageError(null);
        const data = await getStorageConfigs();
        setStorageConfigs(data);
      } catch (err) {
        setStorageError(err instanceof Error ? err.message : 'Failed to load storage configs');
      } finally {
        setStorageLoading(false);
      }
    }
    loadStorageConfigs();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleDelete = useCallback(async (id: string) => {
    if (!window.confirm('Are you sure you want to remove this API configuration?')) return;
    
    try {
      setDeletingId(id);
      await deleteProvider(id);
      setApis(prev => prev.filter(api => api.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete provider');
    } finally {
      setDeletingId(null);
    }
  }, []);

  const handleAddOrUpdateApi = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.endpoint || !modalCategory) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      setSaving(true);
      
      if (editingApi) {
        const input: UpdateApiProviderInput = {
          name: formData.name,
          endpoint: formData.endpoint,
        };
        if (formData.apiKey) {
          input.api_key = formData.apiKey;
        }
        const updated = await updateProvider(editingApi.id, input);
        setRawProviders(prev => prev.map(p => p.id === updated.id ? updated : p));
        setApis(prev => prev.map(a => a.id === updated.id ? dbProviderToApiConfig(updated) : a));
      } else {
        const input: CreateApiProviderInput = {
          name: formData.name,
          category: modalCategory,
          priority: apis.filter(a => a.category === modalCategory).length + 1,
          endpoint: formData.endpoint,
          api_key: formData.apiKey || undefined,
          is_active: true,
        };
        const newProvider = await createProvider(input);
        setRawProviders(prev => [...prev, newProvider]);
        setApis(prev => [...prev, dbProviderToApiConfig(newProvider)]);
      }
      
      setIsModalOpen(false);
      setModalCategory(null);
      setEditingApi(null);
      setFormData({ name: '', endpoint: '', apiKey: '', timeout: '5000' });
    } catch (err) {
      setError(err instanceof Error ? err.message : editingApi ? 'Failed to update provider' : 'Failed to create provider');
    } finally {
      setSaving(false);
    }
  };

  const getApisByCategory = (category: 'STORY' | 'POST' | 'PROFILE') => apis.filter(a => a.category === category);
  const getRawProviderById = (id: string) => rawProviders.find(p => p.id === id);

  const handleTestConnection = () => {
    setTestingConnection(true);
    setTimeout(() => setTestingConnection(false), 2000);
  };

  const openModalForCategory = (category: 'STORY' | 'POST' | 'PROFILE' | null, existing?: DbApiProvider) => {
    setModalCategory(category);
    if (existing) {
      setEditingApi(existing);
      setFormData({
        name: existing.name,
        endpoint: existing.endpoint,
        apiKey: '',
        timeout: '5000',
      });
    } else {
      setEditingApi(null);
      setFormData({ name: '', endpoint: '', apiKey: '', timeout: '5000' });
    }
    setIsModalOpen(true);
  };

  // Storage handlers
  const getStorageByCategory = (category: StorageCategory) => storageConfigs.find(s => s.category === category);

  const handleStorageInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setStorageFormData(prev => ({ ...prev, [name]: value }));
  };

  const openStorageModal = (category: StorageCategory, existing?: DbStorageConfig) => {
    setStorageModalCategory(category);
    if (existing) {
      setEditingStorage(existing);
      setStorageFormData({
        name: existing.name,
        provider: existing.provider,
        endpoint: existing.endpoint,
        bucket: existing.bucket,
        region: existing.region || 'auto',
        accessKeyId: existing.access_key_id || '',
        secretAccessKey: '',
        publicBaseUrl: existing.public_base_url || '',
      });
    } else {
      setEditingStorage(null);
      setStorageFormData({
        name: '',
        provider: 'R2',
        endpoint: '',
        bucket: '',
        region: 'auto',
        accessKeyId: '',
        secretAccessKey: '',
        publicBaseUrl: '',
      });
    }
    setIsStorageModalOpen(true);
  };

  const handleAddOrUpdateStorage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!storageFormData.name || !storageFormData.endpoint || !storageFormData.bucket || !storageModalCategory) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      setSavingStorage(true);
      
      if (editingStorage) {
        const input: UpdateStorageConfigInput = {
          name: storageFormData.name,
          provider: storageFormData.provider,
          endpoint: storageFormData.endpoint,
          bucket: storageFormData.bucket,
          region: storageFormData.region || 'auto',
          access_key_id: storageFormData.accessKeyId || null,
          secret_access_key: storageFormData.secretAccessKey || undefined,
          public_base_url: storageFormData.publicBaseUrl || null,
        };
        if (!storageFormData.secretAccessKey) {
          delete input.secret_access_key;
        }
        const updated = await updateStorageConfig(editingStorage.id, input);
        setStorageConfigs(prev => prev.map(s => s.id === updated.id ? updated : s));
      } else {
        const input: CreateStorageConfigInput = {
          category: storageModalCategory,
          name: storageFormData.name,
          provider: storageFormData.provider,
          endpoint: storageFormData.endpoint,
          bucket: storageFormData.bucket,
          region: storageFormData.region || 'auto',
          access_key_id: storageFormData.accessKeyId || null,
          secret_access_key: storageFormData.secretAccessKey || null,
          public_base_url: storageFormData.publicBaseUrl || null,
        };
        const newConfig = await createStorageConfig(input);
        setStorageConfigs(prev => [...prev, newConfig]);
      }
      
      setIsStorageModalOpen(false);
      setStorageModalCategory(null);
      setEditingStorage(null);
      setStorageFormData({
        name: '',
        provider: 'R2',
        endpoint: '',
        bucket: '',
        region: 'auto',
        accessKeyId: '',
        secretAccessKey: '',
        publicBaseUrl: '',
      });
    } catch (err) {
      setStorageError(err instanceof Error ? err.message : 'Failed to save storage config');
    } finally {
      setSavingStorage(false);
    }
  };

  const handleDeleteStorage = useCallback(async (id: string) => {
    if (!window.confirm('Are you sure you want to remove this storage configuration?')) return;
    
    try {
      setDeletingStorageId(id);
      await deleteStorageConfig(id);
      setStorageConfigs(prev => prev.filter(s => s.id !== id));
    } catch (err) {
      setStorageError(err instanceof Error ? err.message : 'Failed to delete storage config');
    } finally {
      setDeletingStorageId(null);
    }
  }, []);

  const handleTestStorageConnection = async (config: DbStorageConfig) => {
    setTestingStorageId(config.id);
    setTimeout(() => setTestingStorageId(null), 2000);
  };

  const getProviderLabel = (provider: StorageProvider) => {
    const labels: Record<StorageProvider, string> = {
      'R2': 'Cloudflare R2',
      'AWS': 'AWS S3',
      'MINIO': 'MinIO',
      'BACKBLAZE': 'Backblaze B2',
      'WASABI': 'Wasabi',
    };
    return labels[provider] || provider;
  };

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-brand-yellow" />
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Loading API providers...</p>
        </div>
      </div>
    );
  }

  if (error && apis.length === 0) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 flex items-center justify-center min-h-[400px]">
        <div className={`p-6 rounded-xl border max-w-md text-center ${isDark ? 'bg-dark-800 border-dark-700' : 'bg-white border-gray-200'}`}>
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className={`text-lg font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>Failed to Load Providers</h3>
          <p className={`text-sm mb-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-brand-yellow text-dark-900 rounded-lg font-medium hover:bg-[#eebb20] transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 lg:space-y-8">
      {/* Error Banner */}
      {error && (
        <div className={`p-4 rounded-lg border flex items-center gap-3 ${isDark ? 'bg-red-500/10 border-red-500/30' : 'bg-red-50 border-red-200'}`}>
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
          <p className={`text-sm flex-1 ${isDark ? 'text-red-400' : 'text-red-700'}`}>{error}</p>
          <button
            onClick={() => setError(null)}
            className={`p-1 rounded transition-colors ${isDark ? 'text-red-400 hover:text-red-300' : 'text-red-500 hover:text-red-700'}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {/* Modal Overlay */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 transition-all">
          <div className={`rounded-2xl border w-full max-w-2xl shadow-2xl animate-in fade-in zoom-in duration-200 overflow-hidden flex flex-col max-h-[90vh] ${
            isDark ? 'bg-dark-800 border-dark-700' : 'bg-white border-gray-200'
          }`}>
            {/* Modal Header */}
            <div className={`flex justify-between items-center px-8 py-6 ${
              isDark ? 'border-b border-dark-700 bg-dark-800' : 'border-b border-gray-200 bg-white'
            }`}>
              <div>
                <h2 className={`text-xl font-bold tracking-tight flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  <Server className="w-5 h-5 text-brand-yellow" />
                  {editingApi ? 'Edit API Provider' : 'Add New API Provider'}
                </h2>
                <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {editingApi ? 'Update the provider configuration.' : 'Configure a new scraping provider for content extraction.'}
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className={`transition-colors p-2 rounded-lg ${
                  isDark ? 'text-gray-500 hover:text-white hover:bg-dark-700' : 'text-gray-400 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <div className="overflow-y-auto flex-1">
              <form onSubmit={handleAddOrUpdateApi} className="p-8 space-y-6">
                {/* Category Selection */}
                <div className="space-y-3">
                  <h3 className={`text-xs font-bold uppercase tracking-widest ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Content Type</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                    <button
                      type="button"
                      onClick={() => setModalCategory('STORY')}
                      className={`p-4 rounded-lg border-2 transition-all text-center ${
                        modalCategory === 'STORY'
                          ? 'bg-brand-yellow/10 border-brand-yellow'
                          : isDark 
                            ? 'bg-dark-900 border-dark-700 hover:border-dark-600' 
                            : 'bg-gray-50 border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      <p className={`font-bold text-sm ${modalCategory === 'STORY' ? 'text-brand-yellow' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        Stories
                      </p>
                      <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Ephemeral content</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalCategory('POST')}
                      className={`p-4 rounded-lg border-2 transition-all text-center ${
                        modalCategory === 'POST'
                          ? 'bg-brand-yellow/10 border-brand-yellow'
                          : isDark 
                            ? 'bg-dark-900 border-dark-700 hover:border-dark-600' 
                            : 'bg-gray-50 border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      <p className={`font-bold text-sm ${modalCategory === 'POST' ? 'text-brand-yellow' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        Posts
                      </p>
                      <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Feed content & Reels</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalCategory('PROFILE')}
                      className={`p-4 rounded-lg border-2 transition-all text-center ${
                        modalCategory === 'PROFILE'
                          ? 'bg-brand-yellow/10 border-brand-yellow'
                          : isDark 
                            ? 'bg-dark-900 border-dark-700 hover:border-dark-600' 
                            : 'bg-gray-50 border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      <p className={`font-bold text-sm ${modalCategory === 'PROFILE' ? 'text-brand-yellow' : isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        Profile
                      </p>
                      <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Profile info & data</p>
                    </button>
                  </div>
                </div>

                <div className={`h-px ${isDark ? 'bg-dark-700' : 'bg-gray-200'}`} />

                {/* API Details */}
                <div className="space-y-4">
                  <h3 className={`text-xs font-bold uppercase tracking-widest ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Provider Information</h3>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      API Provider Name <span className="text-brand-yellow">*</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="e.g. InstaGraph Pro, RapidAPI Scraper"
                      className={`w-full border rounded-lg px-4 py-2.5 focus:ring-1 focus:ring-brand-yellow outline-none transition-all text-sm ${
                        isDark 
                          ? 'bg-dark-900 border-dark-700 text-white focus:border-brand-yellow placeholder-gray-600' 
                          : 'bg-gray-50 border-gray-300 text-gray-900 focus:border-brand-yellow placeholder-gray-400'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Base Endpoint URL <span className="text-brand-yellow">*</span>
                    </label>
                    <input
                      type="url"
                      name="endpoint"
                      value={formData.endpoint}
                      onChange={handleInputChange}
                      placeholder="https://api.example.com/v1"
                      className={`w-full border rounded-lg px-4 py-2.5 focus:ring-1 focus:ring-brand-yellow outline-none transition-all text-sm ${
                        isDark 
                          ? 'bg-dark-900 border-dark-700 text-white focus:border-brand-yellow placeholder-gray-600' 
                          : 'bg-gray-50 border-gray-300 text-gray-900 focus:border-brand-yellow placeholder-gray-400'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      API Key / Token
                    </label>
                    <div className="relative">
                      <Lock className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} />
                      <input
                        type="password"
                        name="apiKey"
                        value={formData.apiKey}
                        onChange={handleInputChange}
                        placeholder={editingApi ? "Leave blank to keep existing key" : "Your API key (optional for public endpoints)"}
                        className={`w-full border rounded-lg pl-10 pr-4 py-2.5 focus:ring-1 focus:ring-brand-yellow outline-none transition-all text-sm ${
                          isDark 
                            ? 'bg-dark-900 border-dark-700 text-white focus:border-brand-yellow placeholder-gray-600' 
                            : 'bg-gray-50 border-gray-300 text-gray-900 focus:border-brand-yellow placeholder-gray-400'
                        }`}
                      />
                    </div>
                    {editingApi && (
                      <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                        Leave empty to keep the existing key, or enter a new one to replace it
                      </p>
                    )}
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Request Timeout (ms)
                    </label>
                    <input
                      type="number"
                      name="timeout"
                      value={formData.timeout}
                      onChange={handleInputChange}
                      placeholder="5000"
                      min="1000"
                      max="60000"
                      className={`w-full border rounded-lg px-4 py-2.5 focus:ring-1 focus:ring-brand-yellow outline-none transition-all text-sm ${
                        isDark 
                          ? 'bg-dark-900 border-dark-700 text-white focus:border-brand-yellow placeholder-gray-600' 
                          : 'bg-gray-50 border-gray-300 text-gray-900 focus:border-brand-yellow placeholder-gray-400'
                      }`}
                    />
                    <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>How long to wait for response before timeout</p>
                  </div>
                </div>

                {/* Form Actions */}
                <div className={`pt-6 flex justify-end gap-3 ${isDark ? 'border-t border-dark-700' : 'border-t border-gray-200'}`}>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className={`px-5 py-2.5 rounded-lg border font-medium text-sm transition-colors ${
                      isDark 
                        ? 'border-dark-600 text-gray-300 hover:text-white hover:bg-dark-700' 
                        : 'border-gray-300 text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2.5 rounded-lg bg-brand-yellow text-dark-900 font-bold hover:bg-[#eebb20] transition-colors flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : editingApi ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    {saving ? (editingApi ? 'Saving...' : 'Creating...') : (editingApi ? 'Save Changes' : 'Create Provider')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className={`flex flex-col sm:flex-row gap-0 sm:gap-8 overflow-x-auto ${isDark ? 'border-b border-dark-700' : 'border-b border-gray-200'}`}>
        <button
          onClick={() => setActiveTab('API')}
          className={`w-full sm:w-auto pb-4 text-sm font-medium transition-colors relative ${
            activeTab === 'API' ? 'text-brand-yellow' : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center justify-center sm:justify-start gap-2">
            <Zap className="w-4 h-4" />
            API Integrations
          </div>
          {activeTab === 'API' && <span className="absolute bottom-[-1px] left-0 w-full h-0.5 bg-brand-yellow"></span>}
        </button>
        <button
          onClick={() => setActiveTab('STORAGE')}
          className={`w-full sm:w-auto pb-4 text-sm font-medium transition-colors relative ${
            activeTab === 'STORAGE' ? 'text-brand-yellow' : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center justify-center sm:justify-start gap-2">
            <Cloud className="w-4 h-4" />
            Storage Configuration
          </div>
          {activeTab === 'STORAGE' && <span className="absolute bottom-[-1px] left-0 w-full h-0.5 bg-brand-yellow"></span>}
        </button>
      </div>

      {/* API Tab */}
      {activeTab === 'API' && (
        <div className="space-y-8 max-w-6xl">
          {/* Error Message */}
          {error && (
            <div className={`flex items-center gap-3 p-4 rounded-lg border ${
              isDark ? 'bg-red-500/10 border-red-500/40 text-red-400' : 'bg-red-50 border-red-200 text-red-600'
            }`}>
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <p className="text-sm">{error}</p>
              <button onClick={() => setError(null)} className="ml-auto">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Loading State */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Loader2 className={`w-8 h-8 animate-spin ${isDark ? 'text-brand-yellow' : 'text-amber-500'}`} />
              <p className={`mt-4 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Loading providers...</p>
            </div>
          ) : (
          <>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:justify-between items-start gap-4">
            <div>
              <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>API Providers</h2>
              <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Manage extraction providers with fallback strategy</p>
            </div>
            <button className={`w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors border font-medium ${
              isDark 
                ? 'bg-dark-700 hover:bg-dark-600 text-white border-dark-600' 
                : 'bg-gray-100 hover:bg-gray-200 text-gray-700 border-gray-300'
            }`}>
              <RefreshCw className="w-4 h-4" /> Test All
            </button>
          </div>

          {/* Stories APIs */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <h3 className={`text-sm font-bold uppercase tracking-wider ${isDark ? 'text-white' : 'text-gray-900'}`}>Story Extraction</h3>
              <span className={`text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>({getApisByCategory('STORY').length} providers)</span>
            </div>

            {/* Mobile Card View */}
            <div className="lg:hidden space-y-3">
              {getApisByCategory('STORY').map((api, idx) => (
                <div key={api.id} className={`p-4 rounded-xl border ${isDark ? 'bg-dark-900 border-dark-700' : 'bg-white border-gray-200 shadow-sm'}`}>
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{api.name}</p>
                      <p className={`text-xs truncate ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{api.endpoint}</p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[9px] font-bold uppercase tracking-wide bg-green-500/10 border-green-500/40 text-green-400">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-400"></div>
                      Online
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${isDark ? 'bg-dark-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
                      {idx === 0 ? 'Primary' : 'Fallback'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => openModalForCategory('STORY', getRawProviderById(api.id))}
                        className={`p-2 rounded transition-colors ${isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(api.id)}
                        disabled={deletingId === api.id}
                        className={`p-2 rounded transition-colors disabled:opacity-50 ${isDark ? 'text-gray-400 hover:text-red-400 hover:bg-red-500/10' : 'text-gray-500 hover:text-red-600 hover:bg-red-50'}`}
                      >
                        {deletingId === api.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className={`hidden lg:block border rounded-xl overflow-hidden ${isDark ? 'border-dark-700' : 'border-gray-200 shadow-sm'}`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className={`${isDark ? 'bg-dark-800/50 border-b border-dark-700' : 'bg-gray-50 border-b border-gray-200'}`}>
                    <tr>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Provider</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Priority</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Status</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider text-center ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Success Rate</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider text-center ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Total Extracted</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-dark-800' : 'divide-gray-100'}`}>
                    {getApisByCategory('STORY').map((api, idx) => (
                      <tr key={api.id} className={`transition-colors ${isDark ? 'bg-dark-900 hover:bg-dark-800/50' : 'bg-white hover:bg-gray-50'}`}>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{api.name}</p>
                          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{api.endpoint}</p>
                        </td>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          {idx === 0 ? (
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${isDark ? 'bg-dark-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
                              Primary
                            </span>
                          ) : (
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${isDark ? 'bg-dark-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
                              Fallback
                            </span>
                          )}
                        </td>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[9px] font-bold uppercase tracking-wide bg-green-500/10 border-green-500/40 text-green-400">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-400"></div>
                            Online
                          </div>
                        </td>
                        <td className={`px-6 py-4 text-center ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{api.successRate}%</p>
                        </td>
                        <td className={`px-6 py-4 text-center ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{api.totalRequests.toLocaleString()}</p>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button 
                              onClick={() => openModalForCategory('STORY', getRawProviderById(api.id))}
                              className={`p-2 rounded transition-colors ${
                              isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                            }`}>
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(api.id)}
                              disabled={deletingId === api.id}
                              className={`p-2 rounded transition-colors disabled:opacity-50 ${
                                isDark ? 'text-gray-400 hover:text-red-400 hover:bg-red-500/10' : 'text-gray-500 hover:text-red-600 hover:bg-red-50'
                              }`}
                            >
                              {deletingId === api.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <button
              onClick={() => openModalForCategory('STORY')}
              className={`w-full py-3 border border-dashed rounded-lg transition-all flex items-center justify-center gap-2 text-sm font-medium ${
                isDark 
                  ? 'border-dark-600 text-gray-500 hover:text-brand-yellow hover:border-brand-yellow hover:bg-brand-yellow/5' 
                  : 'border-gray-300 text-gray-500 hover:text-amber-600 hover:border-amber-500 hover:bg-amber-50'
              }`}
            >
              <Plus className="w-4 h-4" /> Add Story Provider
            </button>
          </div>

          {/* Posts APIs */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <h3 className={`text-sm font-bold uppercase tracking-wider ${isDark ? 'text-white' : 'text-gray-900'}`}>Post Extraction</h3>
              <span className={`text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>({getApisByCategory('POST').length} providers)</span>
            </div>

            {/* Mobile Card View */}
            <div className="lg:hidden space-y-3">
              {getApisByCategory('POST').map((api, idx) => (
                <div key={api.id} className={`p-4 rounded-xl border ${isDark ? 'bg-dark-900 border-dark-700' : 'bg-white border-gray-200 shadow-sm'}`}>
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{api.name}</p>
                      <p className={`text-xs truncate ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{api.endpoint}</p>
                    </div>
                    {api.status === 'ONLINE' ? (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[9px] font-bold uppercase tracking-wide bg-green-500/10 border-green-500/40 text-green-400">
                        <div className="w-1.5 h-1.5 rounded-full bg-green-400"></div>
                        Online
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[9px] font-bold uppercase tracking-wide bg-orange-500/10 border-orange-500/40 text-orange-400">
                        <div className="w-1.5 h-1.5 rounded-full bg-orange-400"></div>
                        Degraded
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${isDark ? 'bg-dark-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
                      {idx === 0 ? 'Primary' : 'Fallback'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => openModalForCategory('POST', getRawProviderById(api.id))}
                        className={`p-2 rounded transition-colors ${isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(api.id)}
                        disabled={deletingId === api.id}
                        className={`p-2 rounded transition-colors disabled:opacity-50 ${isDark ? 'text-gray-400 hover:text-red-400 hover:bg-red-500/10' : 'text-gray-500 hover:text-red-600 hover:bg-red-50'}`}
                      >
                        {deletingId === api.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className={`hidden lg:block border rounded-xl overflow-hidden ${isDark ? 'border-dark-700' : 'border-gray-200 shadow-sm'}`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className={`${isDark ? 'bg-dark-800/50 border-b border-dark-700' : 'bg-gray-50 border-b border-gray-200'}`}>
                    <tr>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Provider</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Priority</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Status</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider text-center ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Success Rate</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider text-center ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Total Extracted</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-dark-800' : 'divide-gray-100'}`}>
                    {getApisByCategory('POST').map((api, idx) => (
                      <tr key={api.id} className={`transition-colors ${isDark ? 'bg-dark-900 hover:bg-dark-800/50' : 'bg-white hover:bg-gray-50'}`}>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{api.name}</p>
                          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{api.endpoint}</p>
                        </td>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          {idx === 0 ? (
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${isDark ? 'bg-dark-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
                              Primary
                            </span>
                          ) : (
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${isDark ? 'bg-dark-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
                              Fallback
                            </span>
                          )}
                        </td>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          {api.status === 'ONLINE' ? (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[9px] font-bold uppercase tracking-wide bg-green-500/10 border-green-500/40 text-green-400">
                              <div className="w-1.5 h-1.5 rounded-full bg-green-400"></div>
                              Online
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[9px] font-bold uppercase tracking-wide bg-orange-500/10 border-orange-500/40 text-orange-400">
                              <div className="w-1.5 h-1.5 rounded-full bg-orange-400"></div>
                              Degraded
                            </div>
                          )}
                        </td>
                        <td className={`px-6 py-4 text-center ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{api.successRate}%</p>
                        </td>
                        <td className={`px-6 py-4 text-center ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{api.totalRequests.toLocaleString()}</p>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button 
                              onClick={() => openModalForCategory('POST', getRawProviderById(api.id))}
                              className={`p-2 rounded transition-colors ${
                              isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                            }`}>
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(api.id)}
                              disabled={deletingId === api.id}
                              className={`p-2 rounded transition-colors disabled:opacity-50 ${
                                isDark ? 'text-gray-400 hover:text-red-400 hover:bg-red-500/10' : 'text-gray-500 hover:text-red-600 hover:bg-red-50'
                              }`}
                            >
                              {deletingId === api.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <button
              onClick={() => openModalForCategory('POST')}
              className={`w-full py-3 border border-dashed rounded-lg transition-all flex items-center justify-center gap-2 text-sm font-medium ${
                isDark 
                  ? 'border-dark-600 text-gray-500 hover:text-brand-yellow hover:border-brand-yellow hover:bg-brand-yellow/5' 
                  : 'border-gray-300 text-gray-500 hover:text-amber-600 hover:border-amber-500 hover:bg-amber-50'
              }`}
            >
              <Plus className="w-4 h-4" /> Add Post Provider
            </button>
          </div>

          {/* Profile APIs */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <h3 className={`text-sm font-bold uppercase tracking-wider ${isDark ? 'text-white' : 'text-gray-900'}`}>Profile Extraction</h3>
              <span className={`text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>({getApisByCategory('PROFILE').length} providers)</span>
            </div>

            {/* Mobile Card View */}
            <div className="lg:hidden space-y-3">
              {getApisByCategory('PROFILE').map((api, idx) => (
                <div key={api.id} className={`p-4 rounded-xl border ${isDark ? 'bg-dark-900 border-dark-700' : 'bg-white border-gray-200 shadow-sm'}`}>
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{api.name}</p>
                      <p className={`text-xs truncate ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{api.endpoint}</p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[9px] font-bold uppercase tracking-wide bg-green-500/10 border-green-500/40 text-green-400">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-400"></div>
                      Online
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${isDark ? 'bg-dark-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
                      {idx === 0 ? 'Primary' : 'Fallback'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => openModalForCategory('PROFILE', getRawProviderById(api.id))}
                        className={`p-2 rounded transition-colors ${isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(api.id)}
                        disabled={deletingId === api.id}
                        className={`p-2 rounded transition-colors disabled:opacity-50 ${isDark ? 'text-gray-400 hover:text-red-400 hover:bg-red-500/10' : 'text-gray-500 hover:text-red-600 hover:bg-red-50'}`}
                      >
                        {deletingId === api.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className={`hidden lg:block border rounded-xl overflow-hidden ${isDark ? 'border-dark-700' : 'border-gray-200 shadow-sm'}`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className={`${isDark ? 'bg-dark-800/50 border-b border-dark-700' : 'bg-gray-50 border-b border-gray-200'}`}>
                    <tr>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Provider</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Priority</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Status</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider text-center ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Success Rate</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider text-center ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Total Requests</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-dark-800' : 'divide-gray-100'}`}>
                    {getApisByCategory('PROFILE').map((api, idx) => (
                      <tr key={api.id} className={`transition-colors ${isDark ? 'bg-dark-900 hover:bg-dark-800/50' : 'bg-white hover:bg-gray-50'}`}>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{api.name}</p>
                          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{api.endpoint}</p>
                        </td>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          {idx === 0 ? (
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${isDark ? 'bg-dark-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
                              Primary
                            </span>
                          ) : (
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${isDark ? 'bg-dark-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
                              Fallback
                            </span>
                          )}
                        </td>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[9px] font-bold uppercase tracking-wide bg-green-500/10 border-green-500/40 text-green-400">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-400"></div>
                            Online
                          </div>
                        </td>
                        <td className={`px-6 py-4 text-center ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{api.successRate}%</p>
                        </td>
                        <td className={`px-6 py-4 text-center ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{api.totalRequests.toLocaleString()}</p>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button 
                              onClick={() => openModalForCategory('PROFILE', getRawProviderById(api.id))}
                              className={`p-2 rounded transition-colors ${
                              isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                            }`}>
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(api.id)}
                              disabled={deletingId === api.id}
                              className={`p-2 rounded transition-colors disabled:opacity-50 ${
                                isDark ? 'text-gray-400 hover:text-red-400 hover:bg-red-500/10' : 'text-gray-500 hover:text-red-600 hover:bg-red-50'
                              }`}
                            >
                              {deletingId === api.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <button
              onClick={() => openModalForCategory('PROFILE')}
              className={`w-full py-3 border border-dashed rounded-lg transition-all flex items-center justify-center gap-2 text-sm font-medium ${
                isDark 
                  ? 'border-dark-600 text-gray-500 hover:text-brand-yellow hover:border-brand-yellow hover:bg-brand-yellow/5' 
                  : 'border-gray-300 text-gray-500 hover:text-amber-600 hover:border-amber-500 hover:bg-amber-50'
              }`}
            >
              <Plus className="w-4 h-4" /> Add Profile Provider
            </button>
          </div>
          </>
          )}
        </div>
      )}

      {/* Storage Modal */}
      {isStorageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 transition-all">
          <div className={`rounded-2xl border w-full max-w-2xl shadow-2xl animate-in fade-in zoom-in duration-200 overflow-hidden flex flex-col max-h-[90vh] ${
            isDark ? 'bg-dark-800 border-dark-700' : 'bg-white border-gray-200'
          }`}>
            {/* Modal Header */}
            <div className={`flex justify-between items-center px-8 py-6 ${
              isDark ? 'border-b border-dark-700 bg-dark-800' : 'border-b border-gray-200 bg-white'
            }`}>
              <div>
                <h2 className={`text-xl font-bold tracking-tight flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  <HardDrive className="w-5 h-5 text-brand-yellow" />
                  {editingStorage ? 'Edit Storage Configuration' : 'Add Storage Configuration'}
                </h2>
                <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Configure S3-compatible storage for {storageModalCategory?.toLowerCase()} media assets
                </p>
              </div>
              <button
                onClick={() => setIsStorageModalOpen(false)}
                className={`transition-colors p-2 rounded-lg ${
                  isDark ? 'text-gray-500 hover:text-white hover:bg-dark-700' : 'text-gray-400 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <div className="overflow-y-auto flex-1">
              <form onSubmit={handleAddOrUpdateStorage} className="p-8 space-y-6">
                {/* Provider & Name */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Provider <span className="text-brand-yellow">*</span>
                    </label>
                    <select
                      name="provider"
                      value={storageFormData.provider}
                      onChange={handleStorageInputChange}
                      className={`w-full border rounded-lg p-3 focus:ring-1 focus:ring-brand-yellow outline-none transition-all appearance-none cursor-pointer text-sm ${
                        isDark 
                          ? 'bg-dark-900 border-dark-700 text-white focus:border-brand-yellow' 
                          : 'bg-gray-50 border-gray-300 text-gray-900 focus:border-brand-yellow'
                      }`}
                    >
                      <option value="R2">Cloudflare R2</option>
                      <option value="AWS">AWS S3</option>
                      <option value="MINIO">MinIO</option>
                      <option value="BACKBLAZE">Backblaze B2</option>
                      <option value="WASABI">Wasabi</option>
                    </select>
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Configuration Name <span className="text-brand-yellow">*</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={storageFormData.name}
                      onChange={handleStorageInputChange}
                      placeholder="e.g. Stories R2 Bucket"
                      className={`w-full border rounded-lg p-3 focus:ring-1 focus:ring-brand-yellow outline-none transition-all text-sm ${
                        isDark 
                          ? 'bg-dark-900 border-dark-700 text-white focus:border-brand-yellow placeholder-gray-600' 
                          : 'bg-gray-50 border-gray-300 text-gray-900 focus:border-brand-yellow placeholder-gray-400'
                      }`}
                    />
                  </div>
                </div>

                {/* Endpoint & Bucket */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Endpoint URL <span className="text-brand-yellow">*</span>
                    </label>
                    <input
                      type="text"
                      name="endpoint"
                      value={storageFormData.endpoint}
                      onChange={handleStorageInputChange}
                      placeholder="https://xxx.r2.cloudflarestorage.com"
                      className={`w-full border rounded-lg p-3 focus:ring-1 focus:ring-brand-yellow outline-none transition-all text-sm ${
                        isDark 
                          ? 'bg-dark-900 border-dark-700 text-white focus:border-brand-yellow placeholder-gray-600' 
                          : 'bg-gray-50 border-gray-300 text-gray-900 focus:border-brand-yellow placeholder-gray-400'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Bucket Name <span className="text-brand-yellow">*</span>
                    </label>
                    <input
                      type="text"
                      name="bucket"
                      value={storageFormData.bucket}
                      onChange={handleStorageInputChange}
                      placeholder="my-bucket-name"
                      className={`w-full border rounded-lg p-3 focus:ring-1 focus:ring-brand-yellow outline-none transition-all text-sm ${
                        isDark 
                          ? 'bg-dark-900 border-dark-700 text-white focus:border-brand-yellow placeholder-gray-600' 
                          : 'bg-gray-50 border-gray-300 text-gray-900 focus:border-brand-yellow placeholder-gray-400'
                      }`}
                    />
                  </div>
                </div>

                {/* Region */}
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Region</label>
                  <input
                    type="text"
                    name="region"
                    value={storageFormData.region}
                    onChange={handleStorageInputChange}
                    placeholder="auto"
                    className={`w-full border rounded-lg p-3 focus:ring-1 focus:ring-brand-yellow outline-none transition-all text-sm ${
                      isDark 
                        ? 'bg-dark-900 border-dark-700 text-white focus:border-brand-yellow placeholder-gray-600' 
                        : 'bg-gray-50 border-gray-300 text-gray-900 focus:border-brand-yellow placeholder-gray-400'
                    }`}
                  />
                </div>

                <div className={`h-px ${isDark ? 'bg-dark-700' : 'bg-gray-200'}`} />

                {/* Credentials */}
                <div className="space-y-4">
                  <h3 className={`text-xs font-bold uppercase tracking-widest ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Credentials</h3>
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Access Key ID</label>
                    <div className="relative">
                      <Lock className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} />
                      <input
                        type="password"
                        name="accessKeyId"
                        value={storageFormData.accessKeyId}
                        onChange={handleStorageInputChange}
                        placeholder={editingStorage ? '••••••••••••••••' : 'Your access key ID'}
                        className={`w-full border rounded-lg pl-10 pr-4 py-3 focus:ring-1 focus:ring-brand-yellow outline-none transition-all text-sm ${
                          isDark 
                            ? 'bg-dark-900 border-dark-700 text-white focus:border-brand-yellow placeholder-gray-600' 
                            : 'bg-gray-50 border-gray-300 text-gray-900 focus:border-brand-yellow placeholder-gray-400'
                        }`}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Secret Access Key</label>
                    <div className="relative">
                      <Lock className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} />
                      <input
                        type="password"
                        name="secretAccessKey"
                        value={storageFormData.secretAccessKey}
                        onChange={handleStorageInputChange}
                        placeholder={editingStorage ? 'Leave blank to keep existing' : 'Your secret access key'}
                        className={`w-full border rounded-lg pl-10 pr-4 py-3 focus:ring-1 focus:ring-brand-yellow outline-none transition-all text-sm ${
                          isDark 
                            ? 'bg-dark-900 border-dark-700 text-white focus:border-brand-yellow placeholder-gray-600' 
                            : 'bg-gray-50 border-gray-300 text-gray-900 focus:border-brand-yellow placeholder-gray-400'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                <div className={`h-px ${isDark ? 'bg-dark-700' : 'bg-gray-200'}`} />

                {/* Public URL */}
                <div>
                  <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Public Base URL</label>
                  <input
                    type="text"
                    name="publicBaseUrl"
                    value={storageFormData.publicBaseUrl}
                    onChange={handleStorageInputChange}
                    placeholder="https://cdn.yourdomain.com"
                    className={`w-full border rounded-lg p-3 focus:ring-1 focus:ring-brand-yellow outline-none transition-all text-sm ${
                      isDark 
                        ? 'bg-dark-900 border-dark-700 text-white focus:border-brand-yellow placeholder-gray-600' 
                        : 'bg-gray-50 border-gray-300 text-gray-900 focus:border-brand-yellow placeholder-gray-400'
                    }`}
                  />
                  <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>Optional: Custom domain for public access to stored files</p>
                </div>

                {/* Form Actions */}
                <div className={`pt-6 flex justify-end gap-3 ${isDark ? 'border-t border-dark-700' : 'border-t border-gray-200'}`}>
                  <button
                    type="button"
                    onClick={() => setIsStorageModalOpen(false)}
                    className={`px-5 py-2.5 rounded-lg border font-medium text-sm transition-colors ${
                      isDark 
                        ? 'border-dark-600 text-gray-300 hover:text-white hover:bg-dark-700' 
                        : 'border-gray-300 text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={storageSaving}
                    className="px-5 py-2.5 rounded-lg bg-brand-yellow text-dark-900 font-bold hover:bg-[#eebb20] transition-colors flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {storageSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    {storageSaving ? 'Saving...' : (editingStorage ? 'Update Configuration' : 'Create Configuration')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Storage Tab */}
      {activeTab === 'STORAGE' && (
        <div className="space-y-8 max-w-6xl">
          {/* Error Message */}
          {storageError && (
            <div className={`flex items-center gap-3 p-4 rounded-lg border ${
              isDark ? 'bg-red-500/10 border-red-500/40 text-red-400' : 'bg-red-50 border-red-200 text-red-600'
            }`}>
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <p className="text-sm">{storageError}</p>
              <button onClick={() => setStorageError(null)} className="ml-auto">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Loading State */}
          {storageLoading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Loader2 className={`w-8 h-8 animate-spin ${isDark ? 'text-brand-yellow' : 'text-amber-500'}`} />
              <p className={`mt-4 text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Loading storage configurations...</p>
            </div>
          ) : (
          <>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:justify-between items-start gap-4">
            <div>
              <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Storage Configuration</h2>
              <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Configure S3-compatible storage for different content types</p>
            </div>
          </div>

          {/* Stories Storage */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <h3 className={`text-sm font-bold uppercase tracking-wider ${isDark ? 'text-white' : 'text-gray-900'}`}>Stories Storage</h3>
              <span className={`text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                ({getStorageByCategory('STORY') ? '1 configured' : 'Not configured'})
              </span>
            </div>

            {/* Mobile Card View */}
            <div className="lg:hidden">
              {getStorageByCategory('STORY') ? (
                <div className={`p-4 rounded-xl border ${isDark ? 'bg-dark-900 border-dark-700' : 'bg-white border-gray-200 shadow-sm'}`}>
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{getStorageByCategory('STORY')!.name}</p>
                      <p className={`text-xs truncate ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{getStorageByCategory('STORY')!.endpoint}</p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[9px] font-bold uppercase tracking-wide bg-green-500/10 border-green-500/40 text-green-400">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-400"></div>
                      Active
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${isDark ? 'bg-dark-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
                      {getProviderLabel(getStorageByCategory('STORY')!.provider)}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleTestStorageConnection(getStorageByCategory('STORY')!)}
                        disabled={testingStorageId === getStorageByCategory('STORY')!.id}
                        className={`p-2 rounded transition-colors ${isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}
                      >
                        <RefreshCw className={`w-4 h-4 ${testingStorageId === getStorageByCategory('STORY')!.id ? 'animate-spin' : ''}`} />
                      </button>
                      <button
                        onClick={() => openStorageModal('STORY', getStorageByCategory('STORY'))}
                        className={`p-2 rounded transition-colors ${isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteStorage(getStorageByCategory('STORY')!.id)}
                        disabled={deletingStorageId === getStorageByCategory('STORY')!.id}
                        className={`p-2 rounded transition-colors disabled:opacity-50 ${isDark ? 'text-gray-400 hover:text-red-400 hover:bg-red-500/10' : 'text-gray-500 hover:text-red-600 hover:bg-red-50'}`}
                      >
                        {deletingStorageId === getStorageByCategory('STORY')!.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className={`p-6 rounded-xl border text-center ${isDark ? 'bg-dark-900 border-dark-700 text-gray-500' : 'bg-white border-gray-200 text-gray-400'}`}>
                  <Cloud className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No storage configured for stories</p>
                </div>
              )}
            </div>

            {/* Desktop Table View */}
            <div className={`hidden lg:block border rounded-xl overflow-hidden ${isDark ? 'border-dark-700' : 'border-gray-200 shadow-sm'}`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className={`${isDark ? 'bg-dark-800/50 border-b border-dark-700' : 'bg-gray-50 border-b border-gray-200'}`}>
                    <tr>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Configuration</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Provider</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Bucket</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Status</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-dark-800' : 'divide-gray-100'}`}>
                    {getStorageByCategory('STORY') ? (
                      <tr className={`transition-colors ${isDark ? 'bg-dark-900 hover:bg-dark-800/50' : 'bg-white hover:bg-gray-50'}`}>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{getStorageByCategory('STORY')!.name}</p>
                          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{getStorageByCategory('STORY')!.endpoint}</p>
                        </td>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${isDark ? 'bg-dark-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
                            {getProviderLabel(getStorageByCategory('STORY')!.provider)}
                          </span>
                        </td>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{getStorageByCategory('STORY')!.bucket}</p>
                        </td>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[9px] font-bold uppercase tracking-wide bg-green-500/10 border-green-500/40 text-green-400">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-400"></div>
                            Active
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleTestStorageConnection(getStorageByCategory('STORY')!)}
                              disabled={testingStorageId === getStorageByCategory('STORY')!.id}
                              className={`p-2 rounded transition-colors ${
                                isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                              }`}
                            >
                              <RefreshCw className={`w-4 h-4 ${testingStorageId === getStorageByCategory('STORY')!.id ? 'animate-spin' : ''}`} />
                            </button>
                            <button
                              onClick={() => openStorageModal('STORY', getStorageByCategory('STORY'))}
                              className={`p-2 rounded transition-colors ${
                                isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                              }`}
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteStorage(getStorageByCategory('STORY')!.id)}
                              disabled={deletingStorageId === getStorageByCategory('STORY')!.id}
                              className={`p-2 rounded transition-colors disabled:opacity-50 ${
                                isDark ? 'text-gray-400 hover:text-red-400 hover:bg-red-500/10' : 'text-gray-500 hover:text-red-600 hover:bg-red-50'
                              }`}
                            >
                              {deletingStorageId === getStorageByCategory('STORY')!.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      <tr className={isDark ? 'bg-dark-900' : 'bg-white'}>
                        <td colSpan={5} className={`px-6 py-8 text-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                          <Cloud className="w-8 h-8 mx-auto mb-2 opacity-50" />
                          <p className="text-sm">No storage configured for stories</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {!getStorageByCategory('STORY') && (
              <button
                onClick={() => openStorageModal('STORY')}
                className={`w-full py-3 border border-dashed rounded-lg transition-all flex items-center justify-center gap-2 text-sm font-medium ${
                  isDark 
                    ? 'border-dark-600 text-gray-500 hover:text-brand-yellow hover:border-brand-yellow hover:bg-brand-yellow/5' 
                    : 'border-gray-300 text-gray-500 hover:text-amber-600 hover:border-amber-500 hover:bg-amber-50'
                }`}
              >
                <Plus className="w-4 h-4" /> Add Stories Storage
              </button>
            )}
          </div>

          {/* Posts Storage */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <h3 className={`text-sm font-bold uppercase tracking-wider ${isDark ? 'text-white' : 'text-gray-900'}`}>Posts Storage</h3>
              <span className={`text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                ({getStorageByCategory('POST') ? '1 configured' : 'Not configured'})
              </span>
            </div>

            {/* Mobile Card View */}
            <div className="lg:hidden">
              {getStorageByCategory('POST') ? (
                <div className={`p-4 rounded-xl border ${isDark ? 'bg-dark-900 border-dark-700' : 'bg-white border-gray-200 shadow-sm'}`}>
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{getStorageByCategory('POST')!.name}</p>
                      <p className={`text-xs truncate ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{getStorageByCategory('POST')!.endpoint}</p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[9px] font-bold uppercase tracking-wide bg-green-500/10 border-green-500/40 text-green-400">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-400"></div>
                      Active
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${isDark ? 'bg-dark-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
                      {getProviderLabel(getStorageByCategory('POST')!.provider)}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleTestStorageConnection(getStorageByCategory('POST')!)}
                        disabled={testingStorageId === getStorageByCategory('POST')!.id}
                        className={`p-2 rounded transition-colors ${isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}
                      >
                        <RefreshCw className={`w-4 h-4 ${testingStorageId === getStorageByCategory('POST')!.id ? 'animate-spin' : ''}`} />
                      </button>
                      <button
                        onClick={() => openStorageModal('POST', getStorageByCategory('POST'))}
                        className={`p-2 rounded transition-colors ${isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteStorage(getStorageByCategory('POST')!.id)}
                        disabled={deletingStorageId === getStorageByCategory('POST')!.id}
                        className={`p-2 rounded transition-colors disabled:opacity-50 ${isDark ? 'text-gray-400 hover:text-red-400 hover:bg-red-500/10' : 'text-gray-500 hover:text-red-600 hover:bg-red-50'}`}
                      >
                        {deletingStorageId === getStorageByCategory('POST')!.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className={`p-6 rounded-xl border text-center ${isDark ? 'bg-dark-900 border-dark-700 text-gray-500' : 'bg-white border-gray-200 text-gray-400'}`}>
                  <Cloud className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No storage configured for posts</p>
                </div>
              )}
            </div>

            {/* Desktop Table View */}
            <div className={`hidden lg:block border rounded-xl overflow-hidden ${isDark ? 'border-dark-700' : 'border-gray-200 shadow-sm'}`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className={`${isDark ? 'bg-dark-800/50 border-b border-dark-700' : 'bg-gray-50 border-b border-gray-200'}`}>
                    <tr>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Configuration</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Provider</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Bucket</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Status</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-dark-800' : 'divide-gray-100'}`}>
                    {getStorageByCategory('POST') ? (
                      <tr className={`transition-colors ${isDark ? 'bg-dark-900 hover:bg-dark-800/50' : 'bg-white hover:bg-gray-50'}`}>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{getStorageByCategory('POST')!.name}</p>
                          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{getStorageByCategory('POST')!.endpoint}</p>
                        </td>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${isDark ? 'bg-dark-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
                            {getProviderLabel(getStorageByCategory('POST')!.provider)}
                          </span>
                        </td>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{getStorageByCategory('POST')!.bucket}</p>
                        </td>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[9px] font-bold uppercase tracking-wide bg-green-500/10 border-green-500/40 text-green-400">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-400"></div>
                            Active
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleTestStorageConnection(getStorageByCategory('POST')!)}
                              disabled={testingStorageId === getStorageByCategory('POST')!.id}
                              className={`p-2 rounded transition-colors ${
                                isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                              }`}
                            >
                              <RefreshCw className={`w-4 h-4 ${testingStorageId === getStorageByCategory('POST')!.id ? 'animate-spin' : ''}`} />
                            </button>
                            <button
                              onClick={() => openStorageModal('POST', getStorageByCategory('POST'))}
                              className={`p-2 rounded transition-colors ${
                                isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                              }`}
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteStorage(getStorageByCategory('POST')!.id)}
                              disabled={deletingStorageId === getStorageByCategory('POST')!.id}
                              className={`p-2 rounded transition-colors disabled:opacity-50 ${
                                isDark ? 'text-gray-400 hover:text-red-400 hover:bg-red-500/10' : 'text-gray-500 hover:text-red-600 hover:bg-red-50'
                              }`}
                            >
                              {deletingStorageId === getStorageByCategory('POST')!.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      <tr className={isDark ? 'bg-dark-900' : 'bg-white'}>
                        <td colSpan={5} className={`px-6 py-8 text-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                          <Cloud className="w-8 h-8 mx-auto mb-2 opacity-50" />
                          <p className="text-sm">No storage configured for posts</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {!getStorageByCategory('POST') && (
              <button
                onClick={() => openStorageModal('POST')}
                className={`w-full py-3 border border-dashed rounded-lg transition-all flex items-center justify-center gap-2 text-sm font-medium ${
                  isDark 
                    ? 'border-dark-600 text-gray-500 hover:text-brand-yellow hover:border-brand-yellow hover:bg-brand-yellow/5' 
                    : 'border-gray-300 text-gray-500 hover:text-amber-600 hover:border-amber-500 hover:bg-amber-50'
                }`}
              >
                <Plus className="w-4 h-4" /> Add Posts Storage
              </button>
            )}
          </div>

          {/* Profile Storage */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <h3 className={`text-sm font-bold uppercase tracking-wider ${isDark ? 'text-white' : 'text-gray-900'}`}>Profile Storage</h3>
              <span className={`text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                ({getStorageByCategory('PROFILE') ? '1 configured' : 'Not configured'})
              </span>
            </div>

            {/* Mobile Card View */}
            <div className="lg:hidden">
              {getStorageByCategory('PROFILE') ? (
                <div className={`p-4 rounded-xl border ${isDark ? 'bg-dark-900 border-dark-700' : 'bg-white border-gray-200 shadow-sm'}`}>
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{getStorageByCategory('PROFILE')!.name}</p>
                      <p className={`text-xs truncate ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{getStorageByCategory('PROFILE')!.endpoint}</p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[9px] font-bold uppercase tracking-wide bg-green-500/10 border-green-500/40 text-green-400">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-400"></div>
                      Active
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${isDark ? 'bg-dark-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
                      {getProviderLabel(getStorageByCategory('PROFILE')!.provider)}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleTestStorageConnection(getStorageByCategory('PROFILE')!)}
                        disabled={testingStorageId === getStorageByCategory('PROFILE')!.id}
                        className={`p-2 rounded transition-colors ${isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}
                      >
                        <RefreshCw className={`w-4 h-4 ${testingStorageId === getStorageByCategory('PROFILE')!.id ? 'animate-spin' : ''}`} />
                      </button>
                      <button
                        onClick={() => openStorageModal('PROFILE', getStorageByCategory('PROFILE'))}
                        className={`p-2 rounded transition-colors ${isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteStorage(getStorageByCategory('PROFILE')!.id)}
                        disabled={deletingStorageId === getStorageByCategory('PROFILE')!.id}
                        className={`p-2 rounded transition-colors disabled:opacity-50 ${isDark ? 'text-gray-400 hover:text-red-400 hover:bg-red-500/10' : 'text-gray-500 hover:text-red-600 hover:bg-red-50'}`}
                      >
                        {deletingStorageId === getStorageByCategory('PROFILE')!.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className={`p-6 rounded-xl border text-center ${isDark ? 'bg-dark-900 border-dark-700 text-gray-500' : 'bg-white border-gray-200 text-gray-400'}`}>
                  <Cloud className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No storage configured for profile images</p>
                </div>
              )}
            </div>

            {/* Desktop Table View */}
            <div className={`hidden lg:block border rounded-xl overflow-hidden ${isDark ? 'border-dark-700' : 'border-gray-200 shadow-sm'}`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className={`${isDark ? 'bg-dark-800/50 border-b border-dark-700' : 'bg-gray-50 border-b border-gray-200'}`}>
                    <tr>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Configuration</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Provider</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Bucket</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider ${isDark ? 'text-gray-400 border-r border-dark-800' : 'text-gray-500 border-r border-gray-100'}`}>Status</th>
                      <th className={`px-6 py-3 text-xs font-medium uppercase tracking-wider text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-dark-800' : 'divide-gray-100'}`}>
                    {getStorageByCategory('PROFILE') ? (
                      <tr className={`transition-colors ${isDark ? 'bg-dark-900 hover:bg-dark-800/50' : 'bg-white hover:bg-gray-50'}`}>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{getStorageByCategory('PROFILE')!.name}</p>
                          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{getStorageByCategory('PROFILE')!.endpoint}</p>
                        </td>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold ${isDark ? 'bg-dark-700/80 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
                            {getProviderLabel(getStorageByCategory('PROFILE')!.provider)}
                          </span>
                        </td>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <p className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{getStorageByCategory('PROFILE')!.bucket}</p>
                        </td>
                        <td className={`px-6 py-4 ${isDark ? 'border-r border-dark-800' : 'border-r border-gray-100'}`}>
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[9px] font-bold uppercase tracking-wide bg-green-500/10 border-green-500/40 text-green-400">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-400"></div>
                            Active
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleTestStorageConnection(getStorageByCategory('PROFILE')!)}
                              disabled={testingStorageId === getStorageByCategory('PROFILE')!.id}
                              className={`p-2 rounded transition-colors ${
                                isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                              }`}
                            >
                              <RefreshCw className={`w-4 h-4 ${testingStorageId === getStorageByCategory('PROFILE')!.id ? 'animate-spin' : ''}`} />
                            </button>
                            <button
                              onClick={() => openStorageModal('PROFILE', getStorageByCategory('PROFILE'))}
                              className={`p-2 rounded transition-colors ${
                                isDark ? 'text-gray-400 hover:text-white hover:bg-dark-700' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                              }`}
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteStorage(getStorageByCategory('PROFILE')!.id)}
                              disabled={deletingStorageId === getStorageByCategory('PROFILE')!.id}
                              className={`p-2 rounded transition-colors disabled:opacity-50 ${
                                isDark ? 'text-gray-400 hover:text-red-400 hover:bg-red-500/10' : 'text-gray-500 hover:text-red-600 hover:bg-red-50'
                              }`}
                            >
                              {deletingStorageId === getStorageByCategory('PROFILE')!.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      <tr className={isDark ? 'bg-dark-900' : 'bg-white'}>
                        <td colSpan={5} className={`px-6 py-8 text-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                          <Cloud className="w-8 h-8 mx-auto mb-2 opacity-50" />
                          <p className="text-sm">No storage configured for profile images</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {!getStorageByCategory('PROFILE') && (
              <button
                onClick={() => openStorageModal('PROFILE')}
                className={`w-full py-3 border border-dashed rounded-lg transition-all flex items-center justify-center gap-2 text-sm font-medium ${
                  isDark 
                    ? 'border-dark-600 text-gray-500 hover:text-brand-yellow hover:border-brand-yellow hover:bg-brand-yellow/5' 
                    : 'border-gray-300 text-gray-500 hover:text-amber-600 hover:border-amber-500 hover:bg-amber-50'
                }`}
              >
                <Plus className="w-4 h-4" /> Add Profile Storage
              </button>
            )}
          </div>
          </>
          )}
        </div>
      )}
    </div>
  );
};
