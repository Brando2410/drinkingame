import React, { useState } from 'react';
import { Language, translations } from '../lib/i18n';
import { DEFAULT_DECK_PRESETS, CARD_TEMPLATES } from '../lib/cardDefinitions';
import { DeckPreset, CardType } from '../types/game';
import { X, Layers, Plus, Trash2, Check, Shield, Zap, Sparkles, Beer, Info, ChevronDown } from 'lucide-react';

interface CollectionModalProps {
  lang: Language;
  onClose: () => void;
  onSelectDeckForLobby?: (deckName: string) => void;
}

export const CollectionModal: React.FC<CollectionModalProps> = ({
  lang,
  onClose,
  onSelectDeckForLobby
}) => {
  const t = translations[lang];

  // Custom decks stored in localStorage
  const [customDecks, setCustomDecks] = useState<DeckPreset[]>(() => {
    try {
      const saved = localStorage.getItem('bk_custom_decks');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const allDecks = [...DEFAULT_DECK_PRESETS, ...customDecks];
  const [selectedDeckId, setSelectedDeckId] = useState<string>(allDecks[0]?.id || 'standard');
  
  // Creation/Edit mode state
  const [isCreating, setIsCreating] = useState(false);
  const [newDeckName, setNewDeckName] = useState('');
  const [newDeckDesc, setNewDeckDesc] = useState('');
  const [cardCounts, setCardCounts] = useState<Record<CardType, number>>({
    TARGETED_ATTACK: 3,
    PERSONAL_ATTACK: 3,
    ATTACK: 4,
    SKIP: 4,
    SUPER_SKIP: 2,
    REVERSE: 4,
    DRAW_FROM_BOTTOM: 4,
    SWAP_TOP_BOTTOM: 3,
    SEE_FUTURE: 5,
    ALTER_FUTURE: 4,
    SHUFFLE: 4,
    EXPLODING_KITTEN: 0,
    SUPER_EXPLODING_KITTEN: 0,
    FAVOR: 4,
    KITTEN_TREASURY: 3,
    KAMPAI: 0,
    NUKE_TOWN: 0,
    TRUCE: 0
  });

  const selectedDeck = allDecks.find(d => d.id === selectedDeckId) || allDecks[0];

  const handleCardCountChange = (type: CardType, delta: number) => {
    setCardCounts(prev => ({
      ...prev,
      [type]: Math.max(0, Math.min(20, (prev[type] || 0) + delta))
    }));
  };

  const handleSaveDeck = () => {
    if (!newDeckName.trim()) return;

    const newDeck: DeckPreset = {
      id: `custom_${Date.now()}`,
      name: newDeckName.trim(),
      description: newDeckDesc.trim() || (lang === 'ITA' ? 'Mazzo personalizzato creato dal giocatore.' : 'Custom deck created by player.'),
      isCustom: true,
      cardCounts: { ...cardCounts }
    };

    const updated = [...customDecks, newDeck];
    setCustomDecks(updated);
    localStorage.setItem('bk_custom_decks', JSON.stringify(updated));
    setSelectedDeckId(newDeck.id);
    setIsCreating(false);
    setNewDeckName('');
    setNewDeckDesc('');
  };

  const handleDeleteCustomDeck = (deckId: string) => {
    const updated = customDecks.filter(d => d.id !== deckId);
    setCustomDecks(updated);
    localStorage.setItem('bk_custom_decks', JSON.stringify(updated));
    if (selectedDeckId === deckId) {
      setSelectedDeckId(DEFAULT_DECK_PRESETS[0].id);
    }
  };

  const cardTypesList: CardType[] = [
    'TARGETED_ATTACK', 'PERSONAL_ATTACK', 'ATTACK',
    'SKIP', 'SUPER_SKIP', 'REVERSE', 'DRAW_FROM_BOTTOM', 'SWAP_TOP_BOTTOM',
    'SEE_FUTURE', 'ALTER_FUTURE', 'SHUFFLE',
    'FAVOR', 'KITTEN_TREASURY'
  ];

  // Only the types the deck builder actually offers count — a deck saved under
  // the old rules can still carry counts for cards that no longer exist.
  const calculateTotalCards = (counts?: Partial<Record<CardType, number>>) => {
    const target = counts || cardCounts;
    return cardTypesList.reduce((sum, type) => sum + (target[type] || 0), 0);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-dark-900 border border-slate-800 rounded-3xl p-6 shadow-2xl flex flex-col gap-5 max-h-[90vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-brand-600/20 border border-brand-500/30 text-brand-400">
              <Layers size={22} />
            </div>
            <div>
              <h3 className="font-heading font-black text-lg text-white uppercase tracking-tight">
                {lang === 'ITA' ? 'Collezione Mazzi' : 'Deck Collection'}
              </h3>
              <p className="text-xs text-slate-400">
                {lang === 'ITA' ? 'Esplora i mazzi esistenti e crea mazzi personalizzati' : 'Explore presets & create custom card decks'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content Body */}
        {isCreating ? (
          /* CREATE NEW DECK FORM */
          <div className="flex flex-col gap-4 overflow-y-auto pr-1">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-extrabold text-brand-400 uppercase tracking-wider flex items-center gap-2">
                <Plus size={16} /> {lang === 'ITA' ? 'Nuovo Mazzo Personalizzato' : 'New Custom Deck'}
              </h4>
              <span className="text-xs font-mono font-bold text-slate-300 bg-dark-800 px-3 py-1 rounded-lg border border-slate-700">
                {lang === 'ITA' ? 'Carte Totali:' : 'Total Cards:'} <strong className="text-brand-400">{calculateTotalCards()}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-slate-400 uppercase">{t.deckName}</label>
                <input
                  type="text"
                  value={newDeckName}
                  onChange={(e) => setNewDeckName(e.target.value)}
                  placeholder={lang === 'ITA' ? 'Es: Mazzo Aperitivo Extreme' : 'Ex: Extreme Party Deck'}
                  className="px-3.5 py-2 bg-dark-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-brand-500 font-bold"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-slate-400 uppercase">{lang === 'ITA' ? 'Descrizione' : 'Description'}</label>
                <input
                  type="text"
                  value={newDeckDesc}
                  onChange={(e) => setNewDeckDesc(e.target.value)}
                  placeholder={lang === 'ITA' ? 'Descrizione del tuo mazzo...' : 'Describe your custom deck...'}
                  className="px-3.5 py-2 bg-dark-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>

            {/* Cards Customizer Counters */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                {lang === 'ITA' ? 'Composizione Carte' : 'Card Composition'}
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                {cardTypesList.map(type => {
                  const tmpl = CARD_TEMPLATES[type];
                  const count = cardCounts[type] || 0;

                  return (
                    <div
                      key={type}
                      className="p-3 bg-dark-950 border border-slate-800 rounded-2xl flex items-center justify-between"
                    >
                      <div className="flex flex-col min-w-0 pr-2">
                        <span className="text-xs font-extrabold text-slate-200 truncate">{tmpl.title}</span>
                        <span className="text-[10px] text-slate-400 font-medium truncate">{tmpl.description}</span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCardCountChange(type, -1)}
                          className="w-7 h-7 rounded-lg bg-dark-800 border border-slate-700 text-slate-300 hover:text-white font-extrabold flex items-center justify-center text-sm"
                        >
                          -
                        </button>
                        <span className="w-6 text-center text-xs font-mono font-black text-brand-400">{count}</span>
                        <button
                          type="button"
                          onClick={() => handleCardCountChange(type, 1)}
                          className="w-7 h-7 rounded-lg bg-brand-600/30 border border-brand-500/50 text-brand-400 hover:text-white font-extrabold flex items-center justify-center text-sm"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => setIsCreating(false)}
                className="flex-1 py-3 bg-dark-800 hover:bg-slate-800 text-slate-300 text-xs font-extrabold rounded-xl transition-colors"
              >
                {t.cancel}
              </button>

              <button
                onClick={handleSaveDeck}
                disabled={!newDeckName.trim()}
                className="flex-1 py-3 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-xs font-extrabold uppercase tracking-wider rounded-xl shadow-lg shadow-brand-500/30 touch-btn"
              >
                {t.save}
              </button>
            </div>
          </div>
        ) : (
          /* DISPLAY & EXPLORE DECKS */
          <div className="flex flex-col gap-4 overflow-hidden">
            {/* Top Deck Dropdown Selector & Create Button */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="relative flex-1">
                <select
                  value={selectedDeckId}
                  onChange={(e) => setSelectedDeckId(e.target.value)}
                  className="w-full bg-dark-950 text-slate-100 border border-slate-800 focus:border-brand-500 rounded-xl py-2.5 px-3 pr-9 text-xs font-extrabold appearance-none cursor-pointer shadow-md focus:outline-none transition-colors"
                >
                  {allDecks.map(deck => (
                    <option key={deck.id} value={deck.id} className="bg-dark-900 text-slate-100 py-1">
                      {deck.name} {deck.isCustom ? `(${lang === 'ITA' ? 'Personalizzato' : 'Custom'})` : ''}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>

              <button
                onClick={() => setIsCreating(true)}
                className="px-3.5 py-2.5 bg-brand-600/20 hover:bg-brand-600/30 text-brand-400 border border-brand-500/40 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shrink-0 touch-btn"
              >
                <Plus size={14} /> {lang === 'ITA' ? 'Nuovo' : 'New'}
              </button>
            </div>

            {/* Selected Deck Card Details */}
            {selectedDeck && (
              <div className="flex flex-col gap-3 overflow-y-auto pr-1">
                {/* Banner Info */}
                <div className="p-4 bg-dark-950 border border-slate-800 rounded-2xl flex items-center justify-between">
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                      <h4 className="font-heading font-black text-base text-white">{selectedDeck.name}</h4>
                      {selectedDeck.isCustom && (
                        <span className="px-2 py-0.5 rounded text-[9px] font-extrabold bg-cyan-500/20 text-cyan-400 border border-cyan-500/40">
                          {lang === 'ITA' ? 'Personalizzato' : 'Custom'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex flex-col items-end">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">{lang === 'ITA' ? 'Carte' : 'Cards'}</span>
                      <span className="text-base font-mono font-black text-brand-400">
                        {calculateTotalCards(selectedDeck.cardCounts)}
                      </span>
                    </div>

                    {selectedDeck.isCustom && (
                      <button
                        onClick={() => handleDeleteCustomDeck(selectedDeck.id)}
                        className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition-colors"
                        title="Delete Deck"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Cards Breakdown List */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {cardTypesList.map(type => {
                    const tmpl = CARD_TEMPLATES[type];
                    const count = selectedDeck.cardCounts[type] || 0;

                    return (
                      <div
                        key={type}
                        className={`p-3 rounded-2xl border flex items-center justify-between ${
                          count > 0 
                            ? 'bg-dark-950 border-slate-800' 
                            : 'bg-dark-950/40 border-slate-900 opacity-40'
                        }`}
                      >
                        <div className="flex flex-col min-w-0 pr-2">
                          <span className="text-xs font-extrabold text-slate-200 truncate">{tmpl.title}</span>
                          <span className="text-[10px] text-slate-400 font-medium truncate">{tmpl.description}</span>
                        </div>

                        <span className="px-2.5 py-1 rounded-xl bg-dark-800 border border-slate-700 text-xs font-mono font-black text-brand-400 shrink-0">
                          {count}x
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer Actions (Only when selecting deck for lobby) */}
        {onSelectDeckForLobby && selectedDeck && (
          <div className="flex items-center justify-end border-t border-slate-800 pt-3">
            <button
              onClick={() => {
                onSelectDeckForLobby(selectedDeck.name);
                onClose();
              }}
              className="w-full py-3 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold uppercase tracking-wider rounded-xl shadow-lg shadow-brand-500/30 touch-btn flex items-center justify-center gap-1.5"
            >
              <Check size={16} /> {lang === 'ITA' ? 'Usa Questo Mazzo' : 'Use This Deck'}
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
