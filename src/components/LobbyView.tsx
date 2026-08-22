import React from 'react';
import { Player, DeckPreset } from '../types/game';
import { Language, translations } from '../lib/i18n';
import { DEFAULT_DECK_PRESETS } from '../lib/cardDefinitions';
import { getDeckTotals, getMaxHandSize, MIN_HAND_SIZE } from '../lib/deck';
import { Users, Bot, UserX, Crown, LogOut, Layers, ChevronDown, Hand, Minus, Plus } from 'lucide-react';
import { AvatarFrame } from './AvatarFrame';

interface LobbyViewProps {
  lang: Language;
  player: Player;
  players: Player[];
  roomId: string;
  roomName: string;
  deckName: string;
  isHost: boolean;
  onUpdatePlayer: (name: string, avatarColor: string) => void;
  onToggleReady: () => void;
  onStartGame: () => void;
  onAddBot: () => void;
  onRemovePlayer: (playerId: string) => void;
  onLeaveLobby: () => void;
  onSelectDeckName: (deckName: string) => void;
  handSize: number;
  onSetHandSize: (handSize: number) => void;
  partyModeDrinking: boolean;
}

export const AVATAR_COLORS = [
  { id: 'cyan', bg: 'bg-cyan-500', border: 'border-cyan-400' },
  { id: 'rose', bg: 'bg-rose-500', border: 'border-rose-400' },
  { id: 'emerald', bg: 'bg-emerald-500', border: 'border-emerald-400' },
  { id: 'amber', bg: 'bg-amber-500', border: 'border-amber-400' },
  { id: 'purple', bg: 'bg-purple-500', border: 'border-purple-400' },
  { id: 'blue', bg: 'bg-blue-600', border: 'border-blue-400' },
];

export const LobbyView: React.FC<LobbyViewProps> = ({
  lang,
  player,
  players,
  roomId,
  roomName,
  deckName,
  isHost,
  onUpdatePlayer,
  onToggleReady,
  onStartGame,
  onAddBot,
  onRemovePlayer,
  onLeaveLobby,
  onSelectDeckName,
  handSize,
  onSetHandSize,
  partyModeDrinking
}) => {
  const t = translations[lang];

  // Load custom decks from localStorage
  const [customDecks] = React.useState<DeckPreset[]>(() => {
    try {
      const saved = localStorage.getItem('bk_custom_decks');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const allDecks = [...DEFAULT_DECK_PRESETS, ...customDecks];
  const currentDeck = allDecks.find(d => d.name === deckName) || allDecks[0];

  const deckTotals = getDeckTotals(currentDeck);
  const maxHandSize = getMaxHandSize(currentDeck, players.length);
  const effectiveHandSize = Math.min(Math.max(handSize || MIN_HAND_SIZE, MIN_HAND_SIZE), maxHandSize);

  const allReady = players.length >= 2 && players.every(p => p.isReady || p.isHost);

  return (
    <div className="w-full max-w-md mx-auto h-full flex flex-col gap-4 p-4 py-6 z-10 overflow-y-auto overflow-x-hidden">

      {/* Lobby Room Header */}
      <div className="shrink-0 bg-dark-900 border border-slate-800 p-4 rounded-2xl flex flex-col gap-3 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-heading font-black text-base text-white uppercase tracking-tight">
              {roomName}
            </h2>
            {partyModeDrinking && (
              <span className="px-2 py-0.5 rounded text-[9px] font-extrabold bg-amber-500/20 text-amber-400 border border-amber-500/40">
                Party Mode
              </span>
            )}
          </div>
          <span className="text-[10px] font-mono font-bold text-slate-500 uppercase">
            ID: {roomId}
          </span>
        </div>

        {/* Deck Selection Dropdown inside Lobby Room */}
        <div className="flex flex-col gap-1.5 pt-1 border-t border-slate-800/80">
          <label className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Layers size={13} className="text-brand-400" /> {t.selectDeck}:
          </label>

          {isHost ? (
            <div className="relative">
              <select
                value={currentDeck.id}
                onChange={(e) => {
                  const found = allDecks.find(d => d.id === e.target.value);
                  if (found) onSelectDeckName(found.name);
                }}
                className="w-full bg-dark-950 text-slate-100 border border-slate-700 focus:border-brand-500 rounded-xl py-2.5 px-3.5 pr-9 text-xs font-extrabold appearance-none cursor-pointer shadow-md focus:outline-none transition-colors"
              >
                {allDecks.map(deck => (
                  <option key={deck.id} value={deck.id} className="bg-dark-900 text-slate-100 py-1">
                    {deck.name} {deck.isCustom ? `(${lang === 'ITA' ? 'Personalizzato' : 'Custom'})` : ''}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
          ) : (
            <div className="px-3.5 py-2 rounded-xl bg-dark-950 border border-slate-800 text-xs font-extrabold text-brand-400 flex items-center justify-between">
              <span>{deckName}</span>
              <span className="text-[9px] font-mono text-slate-500 font-normal">Selected by Host</span>
            </div>
          )}
        </div>

        {/* Starting hand size. The ceiling is the deck's total divided by the
            number of players, so the table is never dealt more than exists. */}
        <div className="flex flex-col gap-1.5 pt-2 border-t border-slate-800/80">
          <label className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Hand size={13} className="text-brand-400" /> {t.startingHand}:
          </label>

          <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-dark-950 border border-slate-800">
            {isHost ? (
              <button
                onClick={() => onSetHandSize(effectiveHandSize - 1)}
                disabled={effectiveHandSize <= MIN_HAND_SIZE}
                className="w-8 h-8 shrink-0 rounded-lg bg-dark-800 border border-slate-700 text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center touch-btn"
                aria-label="-1"
              >
                <Minus size={14} />
              </button>
            ) : (
              <span className="w-8 shrink-0" />
            )}

            <div className="flex flex-col items-center min-w-0">
              <span className="text-lg font-mono font-black text-brand-400 leading-none">
                {effectiveHandSize}
              </span>
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wide mt-0.5 text-center leading-tight">
                {t.maxLabel} {maxHandSize} · {deckTotals.playable + deckTotals.custom} {t.dealableCards}
              </span>
            </div>

            {isHost ? (
              <button
                onClick={() => onSetHandSize(effectiveHandSize + 1)}
                disabled={effectiveHandSize >= maxHandSize}
                className="w-8 h-8 shrink-0 rounded-lg bg-brand-600/30 border border-brand-500/50 text-brand-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center touch-btn"
                aria-label="+1"
              >
                <Plus size={14} />
              </button>
            ) : (
              <span className="w-8 shrink-0" />
            )}
          </div>
        </div>
      </div>

      {/* Player Profile Setup */}
      <div className="shrink-0 bg-dark-900 border border-slate-800 p-4 rounded-2xl flex flex-col gap-3 shadow-lg">
        <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-wider">
          {t.playerSettings}
        </h3>

        {/* Avatar Frame Live Preview & Color Selection */}
        <div className="flex items-center gap-4 py-1">
          <AvatarFrame
            avatarColor={player.avatarColor}
            name={player.name}
            isBot={player.isBot}
            size="lg"
          />

          <div className="flex flex-col gap-2 flex-1">
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
              {lang === 'ITA' ? 'Colore Avatar & Cornice' : 'Avatar Color & Frame'}
            </span>
            <div className="flex items-center gap-2">
              {AVATAR_COLORS.map(c => (
                <button
                  key={c.id}
                  onClick={() => onUpdatePlayer(player.name, c.id)}
                  className={`w-6 h-6 rounded-full ${c.bg} transition-transform ${
                    player.avatarColor === c.id ? 'ring-2 ring-white scale-125 shadow-md z-10' : 'opacity-60 hover:opacity-100'
                  }`}
                  title={c.id}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Nickname Input */}
        <input
          type="text"
          value={player.name}
          maxLength={15}
          onChange={(e) => onUpdatePlayer(e.target.value, player.avatarColor)}
          placeholder={t.nickname}
          className="w-full px-4 py-2.5 bg-dark-950 border border-slate-700 rounded-xl text-white text-xs font-bold focus:outline-none focus:border-brand-500"
        />
      </div>

      {/* Connected Players List & Host Removal / Bot Actions */}
      <div className="flex-1 min-h-[9rem] bg-dark-900 border border-slate-800 p-4 rounded-2xl flex flex-col gap-3 shadow-lg">
        <div className="shrink-0 flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <Users size={14} className="text-brand-500" /> {t.players} ({players.length})
          </h3>

          {/* Host Add Bot Button */}
          {isHost && (
            <button
              onClick={onAddBot}
              className="px-2.5 py-1 bg-brand-600/20 hover:bg-brand-600/30 text-brand-400 text-xs font-extrabold rounded-lg border border-brand-500/40 flex items-center gap-1 touch-btn"
            >
              <Bot size={13} /> {t.addBot}
            </button>
          )}
        </div>

        {/* Players List Grid */}
        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-y-auto pr-1">
          {players.map(p => (
            <div
              key={p.id}
              className="flex items-center justify-between p-2.5 rounded-xl bg-dark-950 border border-slate-800"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <AvatarFrame
                  avatarColor={p.avatarColor}
                  name={p.name}
                  isBot={p.isBot}
                  size="sm"
                />
                
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-extrabold text-slate-200 truncate flex items-center gap-1">
                    {p.name} {p.id === player.id && '(You)'}
                    {p.isHost && <Crown size={12} className="text-amber-400 shrink-0" />}
                    {p.isBot && <Bot size={12} className="text-brand-400 shrink-0" />}
                  </span>
                  <span className="text-[10px] text-slate-400 font-bold">
                    {p.isHost ? t.host : p.isReady ? `✅ ${t.ready}` : `⏳ ${t.notReady}`}
                  </span>
                </div>
              </div>

              {/* Host Kick Button */}
              {isHost && !p.isHost && (
                <button
                  onClick={() => onRemovePlayer(p.id)}
                  className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 touch-btn"
                  title={t.removePlayer}
                >
                  <UserX size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Main Action CTAs + Exit / Close Lobby Button */}
      <div className="shrink-0 w-full flex flex-col gap-2.5 pt-1">
        {isHost ? (
          <button
            onClick={onStartGame}
            disabled={!allReady}
            className={`w-full py-3.5 text-xs font-extrabold uppercase tracking-wider rounded-xl shadow-lg transition-all touch-btn ${
              allReady
                ? 'bg-brand-600 hover:bg-brand-500 text-white shadow-brand-500/30'
                : 'bg-slate-800 text-slate-600 cursor-not-allowed border border-slate-700'
            }`}
          >
            {players.length < 2 ? `${t.startGame} (Min 2 Players)` : t.startGame}
          </button>
        ) : (
          <button
            onClick={onToggleReady}
            className={`w-full py-3.5 text-xs font-extrabold uppercase tracking-wider rounded-xl shadow-lg transition-all touch-btn ${
              player.isReady
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/30'
                : 'bg-brand-600 hover:bg-brand-500 text-white'
            }`}
          >
            {player.isReady ? `✅ ${t.ready}` : t.toggleReady}
          </button>
        )}

        {/* Exit & Close Lobby Button */}
        <button
          onClick={onLeaveLobby}
          className="w-full py-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-extrabold text-xs uppercase tracking-wider rounded-xl transition-colors flex items-center justify-center gap-2 touch-btn"
        >
          <LogOut size={16} />
          <span>{isHost ? (lang === 'ITA' ? 'Chiudi Stanza' : 'Close Lobby') : (lang === 'ITA' ? 'Esci dalla Stanza' : 'Leave Lobby')}</span>
        </button>
      </div>

    </div>
  );
};
