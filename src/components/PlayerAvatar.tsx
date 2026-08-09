import React from 'react';
import { Player } from '../types/game';
import { Crown, Beer, Skull, Bot, Crosshair, Layers } from 'lucide-react';

interface PlayerAvatarProps {
  player: Player;
  isCurrentTurn: boolean;
  isLocalPlayer: boolean;
  onClick?: () => void;
  isSelected?: boolean;
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  player,
  isCurrentTurn,
  isLocalPlayer,
  onClick,
  isSelected
}) => {
  const avatarBg = 
    player.avatarColor === 'rose' ? 'bg-rose-500' :
    player.avatarColor === 'emerald' ? 'bg-emerald-500' :
    player.avatarColor === 'amber' ? 'bg-amber-500' :
    player.avatarColor === 'purple' ? 'bg-purple-500' :
    player.avatarColor === 'blue' ? 'bg-blue-600' : 'bg-cyan-500';

  const displayName = player.name;
  const isLongName = displayName.length > 6;

  const isYourTurn = isCurrentTurn && isLocalPlayer && player.isAlive;
  const isOpponentTurn = isCurrentTurn && !isLocalPlayer && player.isAlive;

  return (
    <div
      onClick={onClick}
      className={`relative flex flex-col items-center pt-3.5 pb-2 px-2 rounded-xl transition-all my-1.5 ${
        onClick ? 'cursor-pointer' : ''
      } ${
        isSelected ? 'ring-2 ring-rose-500 bg-rose-500/10 scale-105 shadow-xl shadow-rose-500/20' :
        isYourTurn ? 'ring-2 ring-amber-400 bg-amber-500/10 shadow-lg shadow-amber-500/25 border border-amber-400/50' :
        isOpponentTurn ? 'ring-2 ring-cyan-400 bg-dark-900 shadow-lg shadow-cyan-500/20' :
        'bg-dark-900/90 border border-slate-800'
      } ${!player.isAlive ? 'opacity-40 grayscale' : ''}`}
      style={{ width: '92px', minWidth: '92px' }}
    >
      {/* Target Crosshair Badge */}
      {isSelected && (
        <span className="absolute -top-2.5 px-2 py-0.5 text-[8px] font-black rounded-full bg-rose-500 text-white flex items-center gap-0.5 z-20 shadow-md">
          <Crosshair size={9} /> TARGET
        </span>
      )}

      {/* Turn Indicator Badge (Gold/Yellow if YOUR TURN, Cyan if Opponent Turn) */}
      {!isSelected && isCurrentTurn && player.isAlive && (
        <span className={`absolute -top-2.5 px-2 py-0.5 text-[8.5px] font-mono font-black uppercase tracking-tight rounded-full flex items-center justify-center z-10 shadow-md ${
          isYourTurn ? 'bg-amber-400 text-slate-950 shadow-amber-400/50' : 'bg-cyan-400 text-slate-950'
        }`}>
          x{player.turnsLeft} {player.turnsLeft > 1 ? 'turns' : 'turn'}
        </span>
      )}

      {/* Host Crown Badge */}
      {player.isHost && (
        <span className="absolute -top-2 -left-1 text-amber-400 bg-dark-950 p-0.5 rounded-full border border-amber-400/40 z-10 shadow-md">
          <Crown size={10} />
        </span>
      )}

      {/* Avatar Graphic Circle */}
      <div className={`w-9 h-9 rounded-full ${avatarBg} flex items-center justify-center text-white text-[11px] font-black my-0.5 relative shadow-inner shrink-0 ring-2 ring-dark-950`}>
        {player.isBot ? <Bot size={18} /> : player.name.slice(0, 2).toUpperCase()}
        {!player.isAlive && (
          <div className="absolute inset-0 rounded-full bg-slate-950/90 flex items-center justify-center text-rose-500">
            <Skull size={18} />
          </div>
        )}
      </div>

      {/* Player Name (Moving Newspaper Marquee if > 6 characters) */}
      <div className="w-full overflow-hidden whitespace-nowrap text-center my-0.5 h-[16px] flex items-center relative">
        {isLongName ? (
          <div className="animate-marquee font-extrabold text-[10px] text-slate-200 flex shrink-0">
            <span className="px-3 shrink-0">{displayName}</span>
            <span className="px-3 shrink-0">{displayName}</span>
          </div>
        ) : (
          <span className="w-full text-[10px] font-extrabold text-slate-200 truncate">
            {displayName}
          </span>
        )}
      </div>

      {/* THE 2 COUNTERS BELOW PLAYER AVATAR */}
      <div className="flex items-center justify-center gap-1 mt-1 w-full">
        {/* Counter 1: Cards in hand */}
        <span className="px-1.5 py-0.5 rounded-md bg-dark-950 border border-slate-800 text-[9.5px] font-mono font-black text-cyan-400 flex items-center gap-0.5 shrink-0 shadow-sm" title="Cards in Hand">
          <Layers size={10} /> {player.hand.length}
        </span>

        {/* Counter 2: Drink Points */}
        <span className="px-1.5 py-0.5 rounded-md bg-dark-950 border border-slate-800 text-[9.5px] font-mono font-black text-amber-400 flex items-center gap-0.5 shrink-0 shadow-sm" title="Drink Points">
          <Beer size={10} /> {player.drinksTaken}
        </span>
      </div>

    </div>
  );
};
