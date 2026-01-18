import React from 'react';
import { LayoutDashboard, Users, Settings, FileText, LogOut, Hexagon, PanelLeftClose, PanelLeft } from 'lucide-react';
import { ViewState } from '../types';
import { useTheme } from '../contexts/ThemeContext';

interface SidebarProps {
  currentView: ViewState;
  onChangeView: (view: ViewState) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileMenuOpen: boolean;
  onMobileMenuToggle: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onChangeView, collapsed, onToggleCollapse, mobileMenuOpen }) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const menuItems = [
    { id: 'DASHBOARD', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'PROFILES', label: 'Profiles', icon: Users },
    { id: 'CONTENT', label: 'Reports', icon: FileText },
    { id: 'SETTINGS', label: 'Settings & API', icon: Settings },
  ];

  return (
    <div className={`h-screen fixed left-0 top-0 flex flex-col transition-all duration-300 z-50 backdrop-blur-md
      w-[280px] ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
      lg:translate-x-0 ${collapsed ? 'lg:w-20' : 'lg:w-[295px]'}
      ${isDark 
        ? 'bg-dark-800/95 lg:bg-dark-800/50 border-r border-dark-700' 
        : 'bg-white/95 lg:bg-white/80 border-r border-gray-200 shadow-sm'
      }`}>
      
      <div className={`h-20 flex items-center px-6 relative ${
        isDark ? 'border-b border-dark-700' : 'border-b border-gray-200'
      }`}>
        <div className="flex items-center">
          <Hexagon className="text-brand-yellow w-8 h-8 fill-brand-yellow/20 flex-shrink-0" />
          <span className={`ml-3 font-bold text-xl tracking-tight ${collapsed ? 'lg:hidden' : ''} ${
            isDark ? 'text-white' : 'text-gray-900'
          }`}>
            Insta<span className="text-brand-yellow">Tracker</span>
          </span>
        </div>
        <button 
          onClick={onToggleCollapse}
          className={`hidden lg:flex items-center justify-center w-7 h-7 rounded-md transition-colors absolute -right-3.5 top-1/2 -translate-y-1/2 shadow-lg ${
            isDark 
              ? 'bg-dark-700 hover:bg-dark-600 text-gray-400 hover:text-white border border-dark-600' 
              : 'bg-white hover:bg-gray-100 text-gray-500 hover:text-gray-900 border border-gray-300'
          }`}
        >
          {collapsed ? <PanelLeft className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 py-8 flex flex-col gap-2 px-3">
        {menuItems.map((item) => {
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onChangeView(item.id as ViewState)}
              className={`flex items-center ${collapsed ? 'lg:justify-center' : ''} p-3 rounded-xl transition-all duration-200 group ${
                isActive
                  ? isDark 
                    ? 'bg-dark-700 text-brand-yellow' 
                    : 'bg-amber-50 text-amber-600'
                  : isDark 
                    ? 'text-gray-400 hover:bg-dark-700 hover:text-white' 
                    : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <item.icon
                className={`w-6 h-6 flex-shrink-0 ${
                  isActive 
                    ? isDark ? 'text-brand-yellow' : 'text-amber-600' 
                    : isDark ? 'text-gray-500 group-hover:text-white' : 'text-gray-400 group-hover:text-gray-900'
                }`}
              />
              <span className={`ml-4 font-medium tracking-tight ${collapsed ? 'lg:hidden' : ''}`}>{item.label}</span>
              {isActive && (
                <div className={`ml-auto w-1.5 h-1.5 rounded-full ${collapsed ? 'lg:hidden' : ''} ${
                  isDark ? 'bg-brand-yellow shadow-[0_0_8px_#ffcd38]' : 'bg-amber-500'
                }`} />
              )}
            </button>
          );
        })}
      </nav>

      <div className={`p-4 ${isDark ? 'border-t border-dark-700' : 'border-t border-gray-200'}`}>
        <button className={`flex items-center ${collapsed ? 'lg:justify-center' : ''} w-full p-3 rounded-xl transition-colors ${
          isDark 
            ? 'text-gray-400 hover:bg-red-500/10 hover:text-red-500' 
            : 'text-gray-500 hover:bg-red-50 hover:text-red-600'
        }`}>
          <LogOut className="w-6 h-6 flex-shrink-0" />
          <span className={`ml-4 font-medium tracking-tight ${collapsed ? 'lg:hidden' : ''}`}>Logout</span>
        </button>
      </div>
    </div>
  );
};
