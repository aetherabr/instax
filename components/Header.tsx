import React from 'react';
import { Moon, Sun, ChevronDown, ChevronRight, Home, Menu } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { ViewState } from '../types';

interface HeaderProps {
  currentView: ViewState;
  onMobileMenuToggle: () => void;
}

const viewConfig: Record<ViewState, { label: string; parent?: string }> = {
  DASHBOARD: { label: 'Dashboard' },
  PROFILES: { label: 'Profiles' },
  PROFILE_DETAIL: { label: 'Profile Details', parent: 'Profiles' },
  ADD_PROFILE: { label: 'Adicionar Perfil', parent: 'Profiles' },
  CONTENT: { label: 'Reports' },
  SETTINGS: { label: 'Settings & API' },
};

export const Header: React.FC<HeaderProps> = ({ currentView, onMobileMenuToggle }) => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  const currentConfig = viewConfig[currentView];

  return (
    <header className={`h-16 lg:h-20 backdrop-blur-md flex items-center justify-between px-4 lg:px-8 sticky top-0 z-40 transition-colors duration-300 ${
      isDark 
        ? 'bg-dark-800/50 border-b border-dark-700' 
        : 'bg-white/80 border-b border-gray-200 shadow-sm'
    }`}>
      {/* Mobile menu button + Breadcrumb */}
      <div className="flex items-center gap-3">
        <button 
          onClick={onMobileMenuToggle}
          className={`lg:hidden p-2 rounded-lg transition-colors ${
            isDark 
              ? 'text-gray-400 hover:text-white hover:bg-dark-700' 
              : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
          }`}
        >
          <Menu className="w-5 h-5" />
        </button>
        <nav className="flex items-center gap-2">
          <Home className={`w-4 h-4 hidden sm:block ${isDark ? 'text-gray-500' : 'text-gray-400'}`} />
          <ChevronRight className={`w-4 h-4 hidden sm:block ${isDark ? 'text-gray-600' : 'text-gray-300'}`} />
          {currentConfig.parent && (
            <>
              <span className={`text-sm font-medium hidden sm:block ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {currentConfig.parent}
              </span>
              <ChevronRight className={`w-4 h-4 hidden sm:block ${isDark ? 'text-gray-600' : 'text-gray-300'}`} />
            </>
          )}
          <span className={`text-sm font-medium ${isDark ? 'text-brand-yellow' : 'text-amber-600'}`}>
            {currentConfig.label}
          </span>
        </nav>
      </div>
      
      <div className="flex items-center gap-2 sm:gap-4">
        <button 
          onClick={toggleTheme}
          className={`relative p-2 sm:p-2.5 rounded-lg transition-all ${
            isDark 
              ? 'bg-dark-700/50 text-gray-400 hover:text-white hover:bg-dark-700' 
              : 'bg-gray-100 text-gray-600 hover:text-gray-900 hover:bg-gray-200'
          }`}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? (
            <Sun className="w-5 h-5" />
          ) : (
            <Moon className="w-5 h-5" />
          )}
        </button>

        <button className={`flex items-center gap-2 sm:gap-3 pl-1 sm:pl-1.5 pr-2 sm:pr-4 py-1 sm:py-1.5 rounded-full border transition-all cursor-pointer group ${
          isDark 
            ? 'bg-dark-700/50 border-dark-600/50 hover:bg-dark-700' 
            : 'bg-gray-100 border-gray-200 hover:bg-gray-200'
        }`}>
          <img 
            src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face" 
            alt="Profile" 
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover border-2 ${
              isDark ? 'border-dark-600' : 'border-gray-300'
            }`}
          />
          <span className={`text-sm font-medium tracking-tight hidden lg:block ${
            isDark ? 'text-white' : 'text-gray-900'
          }`}>Admin User</span>
          <ChevronDown className={`w-4 h-4 transition-colors hidden sm:block ${
            isDark 
              ? 'text-gray-500 group-hover:text-gray-300' 
              : 'text-gray-400 group-hover:text-gray-600'
          }`} />
        </button>
      </div>
    </header>
  );
};
