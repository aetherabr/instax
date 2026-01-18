import React from 'react';
import { LucideIcon } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: LucideIcon;
}

export const StatCard: React.FC<StatCardProps> = ({ 
  label, 
  value, 
  subtext,
  icon: Icon
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div className={`px-3 py-4 sm:px-4 sm:py-5 rounded-xl border transition-all duration-200 flex items-center gap-3 sm:gap-4 backdrop-blur-md ${
      isDark 
        ? 'bg-dark-800/50 border-dark-700 hover:border-dark-600' 
        : 'bg-white/80 border-gray-200 hover:border-gray-300 shadow-sm'
    }`}>
      <div className="flex-1 min-w-0">
        <h3 className={`text-lg sm:text-2xl font-bold tracking-tight leading-tight ${
          isDark ? 'text-white' : 'text-gray-900'
        }`}>{value}</h3>
        <p className={`text-[10px] sm:text-xs font-medium uppercase tracking-wider mt-1 ${
          isDark ? 'text-gray-500' : 'text-gray-500'
        }`}>{label}</p>
        {subtext && (
          <p className={`text-[10px] sm:text-xs ${isDark ? 'text-gray-600' : 'text-gray-500'}`}>{subtext}</p>
        )}
      </div>
      {Icon && (
        <div className="flex-shrink-0">
          <Icon className={`w-5 h-5 sm:w-6 sm:h-6 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} strokeWidth={1.5} />
        </div>
      )}
    </div>
  );
};

interface StorageStatCardProps {
  label: string;
  value: string;
  total: string;
  subtext?: string;
  icon?: LucideIcon;
}

export const StorageStatCard: React.FC<StorageStatCardProps> = ({
  label,
  value,
  total,
  subtext,
  icon: Icon
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div className={`px-3 py-4 sm:px-4 sm:py-5 rounded-xl border transition-all duration-200 flex items-center gap-3 sm:gap-4 backdrop-blur-md ${
      isDark 
        ? 'bg-dark-800/50 border-dark-700 hover:border-dark-600' 
        : 'bg-white/80 border-gray-200 hover:border-gray-300 shadow-sm'
    }`}>
      <div className="flex-1 min-w-0">
        <h3 className={`text-lg sm:text-2xl font-bold tracking-tight leading-tight ${
          isDark ? 'text-white' : 'text-gray-900'
        }`}>{value} <span className={`text-xs sm:text-sm font-normal ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>/ {total}</span></h3>
        <p className={`text-[10px] sm:text-xs font-medium uppercase tracking-wider mt-1 ${
          isDark ? 'text-gray-500' : 'text-gray-500'
        }`}>{label}</p>
        {subtext && (
          <p className={`text-[10px] sm:text-xs ${isDark ? 'text-gray-600' : 'text-gray-500'}`}>{subtext}</p>
        )}
      </div>
      {Icon && (
        <div className="flex-shrink-0">
          <Icon className={`w-5 h-5 sm:w-6 sm:h-6 ${isDark ? 'text-gray-500' : 'text-gray-400'}`} strokeWidth={1.5} />
        </div>
      )}
    </div>
  );
};

interface PillStatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  accent?: boolean;
}

export const PillStatCard: React.FC<PillStatCardProps> = ({
  label,
  value,
  subtext,
  accent
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div className={`p-5 rounded-xl border transition-all duration-200 backdrop-blur-md ${
      isDark 
        ? 'bg-dark-800/50 border-dark-700 hover:border-dark-600' 
        : 'bg-white/80 border-gray-200 hover:border-gray-300 shadow-sm'
    }`}>
      <p className={`text-xs font-medium uppercase tracking-wider mb-3 ${
        isDark ? 'text-gray-500' : 'text-gray-500'
      }`}>{label}</p>
      
      <div className="flex items-center gap-3">
        <div className={`px-4 py-2 rounded-lg ${
          accent 
            ? 'bg-brand-yellow/10 border border-brand-yellow/20' 
            : isDark ? 'bg-dark-700' : 'bg-gray-100'
        }`}>
          <span className={`text-2xl font-bold ${
            accent ? 'text-brand-yellow' : isDark ? 'text-white' : 'text-gray-900'
          }`}>{value}</span>
        </div>
        {subtext && (
          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>{subtext}</p>
        )}
      </div>
    </div>
  );
};
