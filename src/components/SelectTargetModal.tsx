import React from 'react';
import { Player } from '../types/game';
import { Crosshair, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { AvatarFrame } from './AvatarFrame';

interface SelectTargetModalProps {
  opponents: Player[];
  localPlayerId?: string;
  onSelectTarget: (targetId: string) => void;
  onClose: () => void;
}

export const SelectTargetModal: React.FC<SelectTargetModalProps> = ({
  opponents,
  localPlayerId,
  onSelectTarget,
  onClose
}) => {
  return (
    <div className="overlay-fixed overlay-modal z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="w-full max-w-md bg-dark-900 border-2 border-rose-500/60 rounded-2xl p-6 shadow-2xl flex flex-col gap-4"
      >
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-heading font-extrabold text-base text-rose-400 uppercase tracking-wide flex items-center gap-2">
            <Crosshair size={20} className="text-rose-500 animate-pulse" /> Select Target Player
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <p className="text-xs text-slate-300 font-medium">
          Choose a player to target with your played card effect:
        </p>

        {/* Eligible Players Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-60 overflow-y-auto pr-1">
          {opponents.map(p => {
            const isSelf = p.id === localPlayerId;

            return (
              <button
                key={p.id}
                onClick={() => onSelectTarget(p.id)}
                className="p-3 bg-dark-950 hover:bg-rose-500/10 border border-slate-800 hover:border-rose-500/50 rounded-xl flex items-center gap-3 transition-all touch-btn group text-left"
              >
                <AvatarFrame
                  avatarColor={p.avatarColor}
                  name={p.name}
                  isBot={p.isBot}
                  isAlive={p.isAlive}
                  size="md"
                />

                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-extrabold text-slate-100 group-hover:text-rose-400 truncate transition-colors flex items-center gap-1">
                    {p.name}
                    {isSelf && (
                      <span className="text-[9px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-1 rounded shrink-0">
                        (You)
                      </span>
                    )}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono font-bold">
                    {p.hand.length} cards in hand
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-extrabold text-xs rounded-xl uppercase tracking-wider transition-colors mt-1"
        >
          Cancel
        </button>

      </motion.div>
    </div>
  );
};
