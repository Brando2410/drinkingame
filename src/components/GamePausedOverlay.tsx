import React from 'react';
import { Pause, WifiOff, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { Language } from '../lib/i18n';

interface GamePausedOverlayProps {
  lang: Language;
  disconnectedPlayerName?: string | null;
}

export const GamePausedOverlay: React.FC<GamePausedOverlayProps> = ({
  lang,
  disconnectedPlayerName
}) => {
  return (
    <div className="overlay-fixed overlay-modal z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-sm bg-dark-900 border-2 border-amber-500/60 rounded-3xl p-6 shadow-2xl flex flex-col items-center gap-4 text-center relative overflow-hidden"
      >
        
        {/* Glow */}
        <div className="absolute -top-20 -left-20 w-48 h-48 rounded-full bg-amber-500/20 blur-3xl pointer-events-none" />

        <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 shadow-lg animate-pulse">
          <Pause size={28} />
        </div>

        <div className="flex flex-col gap-1.5">
          <h3 className="font-heading font-black text-lg text-amber-400 uppercase tracking-wide flex items-center justify-center gap-2">
            <WifiOff size={18} /> {lang === 'ITA' ? 'Partita In Pausa' : 'Game Paused'}
          </h3>
          <p className="text-xs text-slate-300 font-medium leading-relaxed">
            {lang === 'ITA'
              ? `In attesa che ${disconnectedPlayerName || 'un giocatore'} si riconnetta...`
              : `Waiting for ${disconnectedPlayerName || 'a player'} to reconnect...`
            }
          </p>
        </div>

        <div className="flex items-center gap-2 px-4 py-2 bg-dark-950 rounded-full border border-slate-800 text-slate-400 text-xs font-mono font-bold mt-1">
          <Loader2 size={14} className="animate-spin text-amber-400" />
          <span>{lang === 'ITA' ? 'In attesa di riconnessione' : 'Awaiting reconnection'}</span>
        </div>

      </motion.div>
    </div>
  );
};
