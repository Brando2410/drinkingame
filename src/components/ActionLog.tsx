import React from 'react';
import { GameLog } from '../types/game';
import { ScrollText, X, Beer, Flame, ShieldAlert, Sparkles } from 'lucide-react';

interface ActionLogProps {
  logs: GameLog[];
  isOpen: boolean;
  onClose: () => void;
}

export const ActionLog: React.FC<ActionLogProps> = ({ logs, isOpen, onClose }) => {
  if (!isOpen) return null;

  const getLogIcon = (type: GameLog['type']) => {
    switch (type) {
      case 'kitten':
        return <Flame size={12} className="text-rose-400 shrink-0" />;
      case 'drink':
        return <Beer size={12} className="text-amber-400 shrink-0" />;
      case 'defuse':
        return <ShieldAlert size={12} className="text-emerald-400 shrink-0" />;
      case 'action':
        return <Sparkles size={12} className="text-brand-400 shrink-0" />;
      default:
        return <div className="w-1.5 h-1.5 rounded-full bg-slate-500 shrink-0" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-dark-900 border border-slate-800 rounded-2xl p-5 shadow-2xl flex flex-col gap-3 max-h-[80vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-brand-400 font-heading font-extrabold text-sm uppercase tracking-wide">
            <ScrollText size={18} />
            <span>Game Log Rewind</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Log Entries List (Clean, player-friendly, NO timestamps) */}
        <div className="flex flex-col gap-2 overflow-y-auto pr-1 py-1 max-h-96">
          {logs.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs italic">
              No game actions recorded yet.
            </div>
          ) : (
            logs.map(log => (
              <div
                key={log.id}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-dark-950 border border-slate-800/80 text-xs"
              >
                {getLogIcon(log.type)}
                <span className={`font-bold leading-snug flex-1 ${
                  log.type === 'kitten' ? 'text-rose-400' :
                  log.type === 'drink' ? 'text-amber-400' :
                  log.type === 'defuse' ? 'text-emerald-400' :
                  log.type === 'action' ? 'text-slate-100' : 'text-slate-400'
                }`}>
                  {log.message}
                </span>
              </div>
            ))
          )}
        </div>

        {/* Footer Close Button */}
        <button
          onClick={onClose}
          className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-extrabold rounded-xl transition-colors uppercase tracking-wider mt-1"
        >
          Close Log
        </button>

      </div>
    </div>
  );
};
