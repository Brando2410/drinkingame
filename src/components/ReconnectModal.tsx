import React from 'react';
import { Wifi, RotateCcw, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { Language } from '../lib/i18n';

interface ReconnectModalProps {
  lang: Language;
  roomName: string;
  roomId: string;
  onReconnect: () => void;
  onAbandon: () => void;
}

export const ReconnectModal: React.FC<ReconnectModalProps> = ({
  lang,
  roomName,
  roomId,
  onReconnect,
  onAbandon
}) => {
  return (
    <div className="overlay-fixed overlay-modal z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-sm bg-dark-900 border-2 border-brand-500/80 rounded-3xl p-6 shadow-2xl flex flex-col items-center gap-4 text-center relative overflow-hidden"
      >
        
        {/* Glow */}
        <div className="absolute -top-20 -right-20 w-48 h-48 rounded-full bg-brand-500/20 blur-3xl pointer-events-none" />

        <div className="w-14 h-14 rounded-2xl bg-brand-600/20 border border-brand-500/40 flex items-center justify-center text-brand-400 shadow-lg animate-pulse">
          <Wifi size={28} />
        </div>

        <div className="flex flex-col gap-1">
          <h3 className="font-heading font-black text-lg text-white uppercase tracking-tight">
            {lang === 'ITA' ? 'Partita Interrotta!' : 'Active Game Found!'}
          </h3>
          <p className="text-xs text-slate-300 font-medium leading-relaxed">
            {lang === 'ITA' 
              ? `Ti sei disconnesso da "${roomName}" (ID: ${roomId}). Vuoi rientrare?`
              : `You were disconnected from "${roomName}" (ID: ${roomId}). Would you like to rejoin?`
            }
          </p>
        </div>

        {/* Action CTAs */}
        <div className="flex flex-col gap-2.5 w-full mt-2">
          <button
            onClick={onReconnect}
            className="w-full py-3.5 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-brand-500/30 touch-btn flex items-center justify-center gap-2"
          >
            <RotateCcw size={16} />
            <span>{lang === 'ITA' ? 'Riconnettiti Ora' : 'Reconnect Now'}</span>
          </button>

          <button
            onClick={onAbandon}
            className="w-full py-2.5 bg-dark-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 font-extrabold text-xs uppercase tracking-wider rounded-xl transition-colors border border-slate-800 flex items-center justify-center gap-1.5"
          >
            <X size={14} />
            <span>{lang === 'ITA' ? 'Abbandona Match' : 'Abandon Match'}</span>
          </button>
        </div>

      </motion.div>
    </div>
  );
};
