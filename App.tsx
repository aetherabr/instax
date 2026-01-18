import React, { useState, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Dashboard } from './views/Dashboard';
import { Settings } from './views/Settings';
import { Profiles } from './views/Profiles';
import { Content } from './views/Content';
import { ProfileDetail } from './views/ProfileDetail';
import { AddProfile } from './views/AddProfile';
import { ViewState, Profile, ContentType } from './types';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { useExtractionPoller } from './hooks/useExtractionPoller';
import { useProfileScheduler } from './hooks/useProfileScheduler';
import { useStoryScheduler } from './hooks/useStoryScheduler';
import { usePostScheduler } from './hooks/usePostScheduler';

const AppContent: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>('DASHBOARD');
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileRefreshKey, setProfileRefreshKey] = useState(0);
  const { theme } = useTheme();

  const handleProfileUpdated = useCallback((profileId: string) => {
    console.log('Profile updated from polling:', profileId);
    setProfileRefreshKey(prev => prev + 1);
  }, []);

  useExtractionPoller(handleProfileUpdated);
  useProfileScheduler(true);
  useStoryScheduler(true);
  usePostScheduler(true);

  const handleViewProfile = (profile: Profile) => {
    setSelectedProfile(profile);
    setCurrentView('PROFILE_DETAIL');
  };

  const handleEditProfile = (profile: Profile) => {
    setSelectedProfile(profile);
    setCurrentView('ADD_PROFILE');
  };

  const handleProfileStatusUpdated = useCallback((updatedProfile: Profile) => {
    setSelectedProfile(updatedProfile);
    setProfileRefreshKey(prev => prev + 1);
  }, []);

  const handleBackToProfiles = () => {
    setSelectedProfile(null);
    setCurrentView('PROFILES');
  };

  const handleAddProfile = () => {
    setSelectedProfile(null);
    setCurrentView('ADD_PROFILE');
  };

  const handleSaveProfile = (data: { username: string; categories: ContentType[]; storyFrequencyHours: number; postFrequencyHours: number }) => {
    console.log('Profile saved:', data);
    setSelectedProfile(null);
    setProfileRefreshKey(prev => prev + 1);
    setCurrentView('PROFILES');
  };

  const renderView = () => {
    switch (currentView) {
      case 'DASHBOARD':
        return <Dashboard />;
      case 'SETTINGS':
        return <Settings />;
      case 'PROFILES':
        return <Profiles onViewProfile={handleViewProfile} onEditProfile={handleEditProfile} onAddProfile={handleAddProfile} />;
      case 'ADD_PROFILE':
        return <AddProfile onBack={handleBackToProfiles} onSave={handleSaveProfile} profile={selectedProfile} />;
      case 'PROFILE_DETAIL':
        return selectedProfile ? (
          <ProfileDetail 
            profile={selectedProfile} 
            onBack={handleBackToProfiles} 
            onEditProfile={() => handleEditProfile(selectedProfile)}
            onProfileUpdated={handleProfileStatusUpdated}
          />
        ) : (
          <Profiles onViewProfile={handleViewProfile} onEditProfile={handleEditProfile} onAddProfile={handleAddProfile} />
        );
      case 'CONTENT':
        return <Content />;
      default:
        return <Dashboard />;
    }
  };

  const handleViewChange = (view: ViewState) => {
    setCurrentView(view);
    setMobileMenuOpen(false);
  };

  return (
    <div className={`flex min-h-screen font-sans selection:bg-brand-yellow selection:text-dark-900 transition-colors duration-300 ${
      theme === 'dark' 
        ? 'bg-dark-900 text-white' 
        : 'bg-gray-50 text-gray-900'
    }`}>
      <Sidebar 
        currentView={currentView} 
        onChangeView={handleViewChange} 
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        mobileMenuOpen={mobileMenuOpen}
        onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
      />
      
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      
      <main className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ml-0 ${sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-[295px]'}`}>
        <Header currentView={currentView} onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)} />
        
        <div className="flex-1 overflow-y-auto">
          {renderView()}
        </div>
      </main>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
};

export default App;