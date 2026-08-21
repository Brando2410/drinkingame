import React from 'react';
import { Settings } from 'lucide-react';
import { Language, translations } from '../lib/i18n';

interface TopHeaderProps {
  lang?: Language;
  onOpenSettings?: () => void;
  unreadLogsCount?: number;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  lang = 'EN',
  onOpenSettings,
  unreadLogsCount = 0
}) => {
  const t = translations[lang];

  return (
    <div className="fixed z-40 safe-top-offset safe-right-offset">
      <button
        onClick={onOpenSettings}
        className="w-10 h-10 rounded-2xl bg-dark-900/90 backdrop-blur-md border border-slate-800/80 flex items-center justify-center text-slate-300 hover:text-white hover:border-slate-700 transition-all touch-btn shadow-lg relative"
        title={t.settings}
      >
        <Settings size={20} />
        {unreadLogsCount > 0 && (
          <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-rose-500 border-2 border-dark-950 shadow-sm" />
        )}
      </button>
    </div>
  );
};
