import React from 'react';
import { Language, translations } from '../lib/i18n';
import { GameLobby } from '../types/game';
import { X, Users, LogIn, Layers, Search } from 'lucide-react';

interface JoinLobbyModalProps {
  lang: Language;
  lobbies: GameLobby[];
  onJoinRoom: (roomId: string) => void;
  onClose: () => void;
}

export const JoinLobbyModal: React.FC<JoinLobbyModalProps> = ({
  lang,
  lobbies,
  onJoinRoom,
  onClose
}) => {
  const t = translations[lang];
  const [searchFilter, setSearchFilter] = React.useState('');

  const filteredLobbies = lobbies.filter(l => 
    l.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
    l.hostName.toLowerCase().includes(searchFilter.toLowerCase()) ||
    l.id.toLowerCase().includes(searchFilter.toLowerCase())
  );

  return (
    <div className="overlay-fixed overlay-modal z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-dark-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col gap-4">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-heading font-extrabold text-base text-slate-100 uppercase tracking-wide flex items-center gap-2">
            <LogIn size={18} className="text-brand-500" /> {t.activeLobbies} ({lobbies.length})
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        {/* Filter Search */}
        <div className="relative w-full">
          <Search size={14} className="absolute left-3.5 top-3 text-slate-500" />
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Search lobby name or host..."
            className="w-full pl-9 pr-4 py-2.5 bg-dark-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
          />
        </div>

        {/* Lobbies List */}
        <div className="flex flex-col gap-2 overflow-y-auto pr-1 max-h-72">
          {filteredLobbies.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs italic">
              {t.noLobbies}
            </div>
          ) : (
            filteredLobbies.map(lobby => (
              <div
                key={lobby.id}
                className="p-3 bg-dark-800/80 border border-slate-800 hover:border-brand-500/50 rounded-xl flex items-center justify-between transition-colors shadow-sm"
              >
                <div className="flex flex-col gap-0.5 min-w-0 flex-1 pr-2">
                  <div className="flex items-center gap-2">
                    <span className="font-heading font-extrabold text-xs text-white truncate">
                      {lobby.name}
                    </span>
                    {lobby.drinkingMode && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-amber-500/20 text-amber-400 border border-amber-500/40">
                        Party Mode
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-400">
                    <span>{t.host}: <strong className="text-slate-200">{lobby.hostName}</strong></span>
                    <span className="flex items-center gap-1"><Layers size={11} /> {lobby.deckName}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-mono font-extrabold text-brand-400 flex items-center gap-1">
                    <Users size={12} /> {lobby.playerCount}
                  </span>
                  <button
                    onClick={() => onJoinRoom(lobby.id)}
                    className="px-4 py-2 text-xs font-extrabold rounded-xl shadow-md transition-all touch-btn bg-brand-600 hover:bg-brand-500 text-white"
                  >
                    {t.joinRoom}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-extrabold rounded-xl transition-colors mt-1"
        >
          {t.close}
        </button>

      </div>
    </div>
  );
};
