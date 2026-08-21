import React from 'react';
import { Player } from '../types/game';
import { Crown, Beer, Layers } from 'lucide-react';
import { AvatarFrame } from './AvatarFrame';

interface PlayerAvatarProps {
  player: Player;
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  player
}) => {
  return (
    <div
      className={`relative flex flex-col items-center gap-1 px-1 my-1.5 ${!player.isAlive ? 'opacity-40 grayscale' : ''}`}
      style={{ width: '92px', minWidth: '92px' }}
    >
      {/* Host Crown Badge */}
      {player.isHost && (
        <span className="absolute -top-1.5 -left-1 text-amber-400 bg-dark-950 p-0.5 rounded-full border border-amber-400/40 z-30 shadow-md">
          <Crown size={10} />
        </span>
      )}

      {/* Avatar Graphic Circle with Cat Beer Frame */}
      <AvatarFrame
        avatarColor={player.avatarColor}
        name={player.name}
        isBot={player.isBot}
        isAlive={player.isAlive}
        size="md"
      />

      {/* THE 2 COUNTERS BELOW PLAYER AVATAR */}
      <div className="flex items-center justify-center gap-1 w-full">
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
