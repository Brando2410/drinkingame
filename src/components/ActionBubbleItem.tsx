import React from 'react';
import { GameLog } from '../types/game';
import { Language } from '../lib/i18n';
import { Beer, Flame, ShieldAlert, Sparkles, Info } from 'lucide-react';

const playerTextColorMap: Record<string, string> = {
  rose: 'text-rose-400 font-extrabold',
  cyan: 'text-cyan-400 font-extrabold',
  amber: 'text-amber-400 font-extrabold',
  emerald: 'text-emerald-400 font-extrabold',
  purple: 'text-purple-400 font-extrabold',
  indigo: 'text-indigo-400 font-extrabold',
  blue: 'text-blue-400 font-extrabold',
};

interface ActionBubbleItemProps {
  log: GameLog;
  lang?: Language;
  size?: 'sm' | 'md';
}

export const ActionBubbleItem: React.FC<ActionBubbleItemProps> = ({
  log,
  lang = 'EN',
  size = 'md'
}) => {
  const getLogIcon = () => {
    switch (log.type) {
      case 'kitten':
        return <Flame size={13} className="text-rose-400 shrink-0" />;
      case 'drink':
        return <Beer size={13} className="text-amber-400 shrink-0" />;
      case 'defuse':
        return <ShieldAlert size={13} className="text-emerald-400 shrink-0" />;
      case 'action':
        return <Sparkles size={13} className="text-brand-400 shrink-0" />;
      default:
        return <Info size={13} className="text-slate-400 shrink-0" />;
    }
  };

  const isStructured = Boolean(log.playerName || log.cardTitle);

  return (
    <div
      className={`flex items-center justify-center gap-1.5 text-[11px] text-slate-200 tracking-wide truncate px-3 py-1.5 rounded-full bg-dark-900/95 border border-slate-800/90 shadow-md backdrop-blur-md max-w-full shrink-0 ${
        size === 'sm' ? 'text-[10px] py-1 px-2.5' : ''
      }`}
    >
      {getLogIcon()}

      {isStructured ? (
        <div className="flex items-center gap-1 truncate">
          {log.playerName && (
            <span className={playerTextColorMap[log.playerAvatarColor || 'rose'] || 'text-rose-400 font-extrabold'}>
              {log.playerName}
            </span>
          )}
          {log.actionVerb && (
            <span className="text-slate-400 text-[10px] mx-0.5">{log.actionVerb}</span>
          )}
          {log.cardTitle && (
            <span className="text-white font-black">{log.cardTitle}</span>
          )}
          {log.targetPlayerName && (
            <span className="text-slate-400 text-[10px] ml-0.5">
              ({lang === 'ITA' ? 'su' : 'targeting'}{' '}
              <span className={playerTextColorMap[log.targetAvatarColor || 'cyan'] || 'text-cyan-400 font-extrabold'}>
                {log.targetPlayerName}
              </span>)
            </span>
          )}
        </div>
      ) : (
        <span className="text-slate-300 font-bold truncate">{log.message}</span>
      )}
    </div>
  );
};
