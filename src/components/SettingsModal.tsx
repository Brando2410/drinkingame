import React from 'react';
import { Language, translations } from '../lib/i18n';
import { X, Globe, Info, Volume2, VolumeX, Smartphone, LogOut, ScrollText } from 'lucide-react';
import { isSoundEnabled, toggleSound } from '../lib/sound';
import { isVibrationEnabled, setVibrationEnabled, triggerVibration, VIBRATION_PATTERNS } from '../lib/vibration';

interface SettingsModalProps {
  lang: Language;
  onSelectLanguage: (lang: Language) => void;
  onClose: () => void;
  onQuitGame?: () => void;
  onOpenLogs?: () => void;
  unreadLogsCount?: number;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  lang,
  onSelectLanguage,
  onClose,
  onQuitGame,
  onOpenLogs,
  unreadLogsCount = 0
}) => {
  const t = translations[lang];
  const [soundOn, setSoundOn] = React.useState(isSoundEnabled());
  const [vibrationOn, setVibrationOn] = React.useState(isVibrationEnabled());

  const handleSoundToggle = () => {
    setSoundOn(toggleSound());
  };

  const handleVibrationToggle = () => {
    const next = !vibrationOn;
    setVibrationOn(next);
    setVibrationEnabled(next);
    if (next) {
      triggerVibration(VIBRATION_PATTERNS.YOUR_TURN);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-dark-900 border border-slate-800 rounded-2xl p-5 shadow-2xl flex flex-col gap-4">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-heading font-extrabold text-base text-slate-100 uppercase tracking-wide flex items-center gap-2">
            {t.settings}
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Game Feed / Event Log */}
        {onOpenLogs && (
          <button
            onClick={() => {
              onClose();
              onOpenLogs();
            }}
            className="w-full p-3 bg-dark-800/80 hover:bg-dark-800 border border-slate-700/60 rounded-xl flex items-center justify-between transition-all touch-btn group shadow-sm"
          >
            <span className="text-xs font-extrabold text-slate-200 flex items-center gap-2">
              <ScrollText size={16} className="text-brand-400 group-hover:scale-110 transition-transform" />
              {t.logs}
            </span>
            {unreadLogsCount > 0 ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white shadow-sm">
                {unreadLogsCount}
              </span>
            ) : (
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                {lang === 'ITA' ? 'Vedi' : 'View'}
              </span>
            )}
          </button>
        )}

        {/* Language Selection */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Globe size={14} className="text-brand-500" /> {t.language}
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onSelectLanguage('EN')}
              className={`py-2.5 px-4 rounded-xl text-xs font-extrabold transition-all border ${
                lang === 'EN'
                  ? 'bg-brand-600 border-brand-500 text-white shadow-lg shadow-brand-500/20'
                  : 'bg-dark-800 border-slate-700 text-slate-400 hover:text-white'
              }`}
            >
              English (EN)
            </button>
            <button
              onClick={() => onSelectLanguage('ITA')}
              className={`py-2.5 px-4 rounded-xl text-xs font-extrabold transition-all border ${
                lang === 'ITA'
                  ? 'bg-brand-600 border-brand-500 text-white shadow-lg shadow-brand-500/20'
                  : 'bg-dark-800 border-slate-700 text-slate-400 hover:text-white'
              }`}
            >
              Italiano (ITA)
            </button>
          </div>
        </div>

        {/* Audio Sound FX Toggle */}
        <div className="flex items-center justify-between p-3 bg-dark-800/60 border border-slate-800 rounded-xl">
          <span className="text-xs font-bold text-slate-300 flex items-center gap-2">
            {soundOn ? <Volume2 size={16} className="text-brand-500" /> : <VolumeX size={16} className="text-slate-500" />}
            Audio FX
          </span>
          <button
            onClick={handleSoundToggle}
            className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-all ${
              soundOn ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' : 'bg-slate-800 text-slate-500'
            }`}
          >
            {soundOn ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Vibration Haptic Toggle */}
        <div className="flex items-center justify-between p-3 bg-dark-800/60 border border-slate-800 rounded-xl">
          <span className="text-xs font-bold text-slate-300 flex items-center gap-2">
            <Smartphone size={16} className={vibrationOn ? "text-amber-400" : "text-slate-500"} />
            {lang === 'ITA' ? 'Vibrazione' : 'Vibration Feedback'}
          </span>
          <button
            onClick={handleVibrationToggle}
            className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-all ${
              vibrationOn ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' : 'bg-slate-800 text-slate-500'
            }`}
          >
            {vibrationOn ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Credits */}
        <div className="p-3 bg-dark-800/40 border border-slate-800 rounded-xl flex flex-col gap-1.5">
          <span className="text-xs font-extrabold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <Info size={14} className="text-brand-500" /> {t.credits}
          </span>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            {t.creditsText}
          </p>
        </div>

        {/* Quit Game Action (if in active game) */}
        {onQuitGame && (
          <button
            onClick={() => {
              onClose();
              onQuitGame();
            }}
            className="w-full py-3 bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white font-heading font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-red-900/30 flex items-center justify-center gap-2 touch-btn border border-red-400/30"
          >
            <LogOut size={16} />
            <span>{t.quitGame}</span>
          </button>
        )}

        {/* Close Button */}
        <button
          onClick={onClose}
          className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-extrabold rounded-xl transition-colors"
        >
          {t.close}
        </button>

      </div>
    </div>
  );
};

