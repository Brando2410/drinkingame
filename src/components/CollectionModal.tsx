import React, { useState } from 'react';
import { Language, translations } from '../lib/i18n';
import { DEFAULT_DECK_PRESETS, CARD_TEMPLATES } from '../lib/cardDefinitions';
import {
  BUILDABLE_CARD_TYPES,
  BOMB_CARD_TYPES,
  getDeckTotals,
  loadCustomDeckList,
  saveCustomDeckList,
  loadDeckOverrides,
  saveDeckOverrides,
  isBuiltInDeckId
} from '../lib/deck';
import {
  loadCustomCards,
  saveCustomCards,
  createCustomCardDefinition,
  CUSTOM_CARD_TITLE_MAX,
  CUSTOM_CARD_DESCRIPTION_MAX
} from '../lib/customCards';
import { DeckPreset, CardType, CustomCardDefinition, DeckCustomCardEntry } from '../types/game';
import { X, Layers, Plus, Trash2, Check, Bomb, Sparkles, Pencil, ChevronDown, RotateCcw } from 'lucide-react';

interface CollectionModalProps {
  lang: Language;
  onClose: () => void;
  onSelectDeckForLobby?: (deckName: string) => void;
}

type ViewMode = 'browse' | 'deckForm' | 'customCards';

const emptyCounts = (): Record<CardType, number> => {
  const counts = {} as Record<CardType, number>;
  (Object.keys(CARD_TEMPLATES) as CardType[]).forEach(type => {
    counts[type] = 0;
  });
  return counts;
};

const countsFromDeck = (deck: DeckPreset): Record<CardType, number> => {
  const counts = emptyCounts();
  (Object.keys(CARD_TEMPLATES) as CardType[]).forEach(type => {
    const explicit = deck.cardCounts?.[type];
    counts[type] = explicit !== undefined ? explicit : (CARD_TEMPLATES[type].countInStandardDeck || 0);
  });
  counts.CUSTOM = 0; // custom cards are tracked per definition, not per type
  return counts;
};

const defaultNewDeckCounts = (): Record<CardType, number> =>
  countsFromDeck(DEFAULT_DECK_PRESETS[0]);

export const CollectionModal: React.FC<CollectionModalProps> = ({
  lang,
  onClose,
  onSelectDeckForLobby
}) => {
  const t = translations[lang];
  const isITA = lang === 'ITA';

  const [customDecks, setCustomDecks] = useState<DeckPreset[]>(() => loadCustomDeckList());
  const [deckOverrides, setDeckOverrides] = useState<Record<string, DeckPreset>>(() => loadDeckOverrides());

  const [customCardLibrary, setCustomCardLibrary] = useState<CustomCardDefinition[]>(() => loadCustomCards());

  // Built-in decks with their saved edits applied, in the original three
  // slots, followed by the player's own decks — same merged view the lobby
  // and match start read.
  const allDecks: DeckPreset[] = [
    ...DEFAULT_DECK_PRESETS.map(d => {
      const override = deckOverrides[d.id];
      return override ? { ...override, id: d.id, isModifiedDefault: true } : d;
    }),
    ...customDecks
  ];
  const [selectedDeckId, setSelectedDeckId] = useState<string>(allDecks[0]?.id || 'standard');

  const [view, setView] = useState<ViewMode>('browse');

  // Deck form state (shared by create & edit)
  const [editingDeckId, setEditingDeckId] = useState<string | null>(null);
  const [deckNameInput, setDeckNameInput] = useState('');
  const [deckDescInput, setDeckDescInput] = useState('');
  const [cardCounts, setCardCounts] = useState<Record<CardType, number>>(defaultNewDeckCounts);
  const [customCounts, setCustomCounts] = useState<Record<string, number>>({});

  // Custom card creation form
  const [newCardTitle, setNewCardTitle] = useState('');
  const [newCardRule, setNewCardRule] = useState('');

  const selectedDeck = allDecks.find(d => d.id === selectedDeckId) || allDecks[0];

  const persistDecks = (decks: DeckPreset[]) => {
    setCustomDecks(decks);
    saveCustomDeckList(decks);
  };

  const persistOverrides = (overrides: Record<string, DeckPreset>) => {
    setDeckOverrides(overrides);
    saveDeckOverrides(overrides);
  };

  const persistLibrary = (cards: CustomCardDefinition[]) => {
    setCustomCardLibrary(cards);
    saveCustomCards(cards);
  };

  const handleCardCountChange = (type: CardType, delta: number) => {
    setCardCounts(prev => ({
      ...prev,
      [type]: Math.max(0, Math.min(30, (prev[type] || 0) + delta))
    }));
  };

  const handleCustomCountChange = (cardId: string, delta: number) => {
    setCustomCounts(prev => ({
      ...prev,
      [cardId]: Math.max(0, Math.min(30, (prev[cardId] || 0) + delta))
    }));
  };

  const openCreateDeck = () => {
    setEditingDeckId(null);
    setDeckNameInput('');
    setDeckDescInput('');
    setCardCounts(defaultNewDeckCounts());
    setCustomCounts({});
    setView('deckForm');
  };

  const openEditDeck = (deck: DeckPreset) => {
    setEditingDeckId(deck.id);
    setDeckNameInput(deck.name);
    setDeckDescInput(deck.description);
    setCardCounts(countsFromDeck(deck));
    const counts: Record<string, number> = {};
    (deck.customCards || []).forEach(c => { counts[c.id] = c.count; });
    setCustomCounts(counts);
    setView('deckForm');
  };

  const handleSaveDeck = () => {
    if (!deckNameInput.trim()) return;

    const isEditingBuiltIn = !!editingDeckId && isBuiltInDeckId(editingDeckId);

    // Snapshot the chosen custom cards into the deck so it keeps working even
    // if the library card is later edited or deleted.
    const customCards: DeckCustomCardEntry[] = customCardLibrary
      .filter(c => (customCounts[c.id] || 0) > 0)
      .map(c => ({ ...c, count: customCounts[c.id] }));

    // Keep entries whose library card is gone but that this deck still uses.
    const previous = editingDeckId
      ? (isEditingBuiltIn ? deckOverrides[editingDeckId] : customDecks.find(d => d.id === editingDeckId))
      : undefined;
    (previous?.customCards || []).forEach(entry => {
      const stillListed = customCards.some(c => c.id === entry.id);
      const inLibrary = customCardLibrary.some(c => c.id === entry.id);
      const count = customCounts[entry.id];
      if (!stillListed && !inLibrary && count === undefined && entry.count > 0) {
        customCards.push(entry);
      }
    });

    if (isEditingBuiltIn) {
      // Editing one of the three built-in decks: tune it in place. Stored as
      // an override keyed by its own id, never forked into a new deck slot.
      const original = DEFAULT_DECK_PRESETS.find(d => d.id === editingDeckId);
      const deck: DeckPreset = {
        id: editingDeckId!,
        name: deckNameInput.trim() || original?.name || editingDeckId!,
        description: deckDescInput.trim() || original?.description || '',
        cardCounts: { ...cardCounts },
        customCards
      };
      persistOverrides({ ...deckOverrides, [editingDeckId!]: deck });
      setSelectedDeckId(deck.id);
    } else {
      const deck: DeckPreset = {
        id: editingDeckId || `custom_${Date.now()}`,
        name: deckNameInput.trim(),
        description: deckDescInput.trim() || (isITA ? 'Mazzo personalizzato creato dal giocatore.' : 'Custom deck created by player.'),
        isCustom: true,
        cardCounts: { ...cardCounts },
        customCards
      };

      const updated = editingDeckId
        ? customDecks.map(d => (d.id === editingDeckId ? deck : d))
        : [...customDecks, deck];

      persistDecks(updated);
      setSelectedDeckId(deck.id);
    }

    setEditingDeckId(null);
    setDeckNameInput('');
    setDeckDescInput('');
    setView('browse');
  };

  const handleDeleteCustomDeck = (deckId: string) => {
    const updated = customDecks.filter(d => d.id !== deckId);
    persistDecks(updated);
    if (selectedDeckId === deckId) {
      setSelectedDeckId(DEFAULT_DECK_PRESETS[0].id);
    }
  };

  const handleResetDefaultDeck = (deckId: string) => {
    const { [deckId]: _removed, ...rest } = deckOverrides;
    persistOverrides(rest);
  };

  const handleCreateCustomCard = () => {
    if (!newCardTitle.trim() || !newCardRule.trim()) return;
    const card = createCustomCardDefinition(newCardTitle, newCardRule);
    persistLibrary([...customCardLibrary, card]);
    setNewCardTitle('');
    setNewCardRule('');
  };

  const handleDeleteCustomCard = (cardId: string) => {
    persistLibrary(customCardLibrary.filter(c => c.id !== cardId));
  };

  // Live totals for the deck being edited
  const formTotals = (() => {
    const playable = BUILDABLE_CARD_TYPES.reduce((sum, type) => sum + (cardCounts[type] || 0), 0);
    const bombs = BOMB_CARD_TYPES.reduce((sum, type) => sum + (cardCounts[type] || 0), 0);
    const custom = Object.values(customCounts).reduce((sum, n) => sum + (n || 0), 0);
    return { playable, bombs, custom, total: playable + bombs + custom };
  })();

  const selectedTotals = selectedDeck ? getDeckTotals(selectedDeck) : { playable: 0, bombs: 0, custom: 0, total: 0 };

  const counterRow = (
    key: string,
    title: string,
    description: string,
    count: number,
    onChange: (delta: number) => void,
    accent?: 'bomb' | 'custom',
    onDelete?: () => void
  ) => (
    <div
      key={key}
      className={`p-3 bg-dark-950 border rounded-2xl flex items-center justify-between ${
        accent === 'bomb'
          ? 'border-rose-500/30'
          : accent === 'custom'
          ? 'border-cyan-500/30'
          : 'border-slate-800'
      }`}
    >
      <div className="flex flex-col min-w-0 pr-2">
        <span className="text-xs font-extrabold text-slate-200 truncate">{title}</span>
        <span className="text-[10px] text-slate-400 font-medium truncate">{description}</span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            className="w-7 h-7 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20 flex items-center justify-center"
            title={t.deleteCard}
          >
            <Trash2 size={13} />
          </button>
        )}
        <button
          type="button"
          onClick={() => onChange(-1)}
          className="w-7 h-7 rounded-lg bg-dark-800 border border-slate-700 text-slate-300 hover:text-white font-extrabold flex items-center justify-center text-sm"
        >
          -
        </button>
        <span className="w-6 text-center text-xs font-mono font-black text-brand-400">{count}</span>
        <button
          type="button"
          onClick={() => onChange(1)}
          className="w-7 h-7 rounded-lg bg-brand-600/30 border border-brand-500/50 text-brand-400 hover:text-white font-extrabold flex items-center justify-center text-sm"
        >
          +
        </button>
      </div>
    </div>
  );

  const sectionHeading = (icon: React.ReactNode, label: string, tone: string) => (
    <div className={`flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider pt-1 ${tone}`}>
      {icon} {label}
    </div>
  );

  return (
    <div className="overlay-fixed overlay-modal z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-dark-900 border border-slate-800 rounded-3xl p-6 shadow-2xl flex flex-col gap-5 overflow-y-auto">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-brand-600/20 border border-brand-500/30 text-brand-400">
              <Layers size={22} />
            </div>
            <div>
              <h3 className="font-heading font-black text-lg text-white uppercase tracking-tight">
                {isITA ? 'Collezione Mazzi' : 'Deck Collection'}
              </h3>
              <p className="text-xs text-slate-400">
                {isITA ? 'Esplora i mazzi, regola le bombe e crea carte tue' : 'Explore decks, tune bombs & write your own cards'}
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

        {/* ---------------- CUSTOM CARD LIBRARY ---------------- */}
        {view === 'customCards' && (
          <div className="flex flex-col gap-4 overflow-y-auto pr-1">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-extrabold text-cyan-400 uppercase tracking-wider flex items-center gap-2">
                <Sparkles size={16} /> {t.customCardsSection}
              </h4>
              <span className="text-xs font-mono font-bold text-slate-300 bg-dark-800 px-3 py-1 rounded-lg border border-slate-700">
                {customCardLibrary.length}
              </span>
            </div>

            {/* Creation form */}
            <div className="p-4 bg-dark-950 border border-cyan-500/30 rounded-2xl flex flex-col gap-3">
              <span className="text-[11px] font-extrabold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
                <Plus size={13} /> {t.newCustomCard}
              </span>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">{t.customCardTitle}</label>
                <input
                  type="text"
                  value={newCardTitle}
                  maxLength={CUSTOM_CARD_TITLE_MAX}
                  onChange={(e) => setNewCardTitle(e.target.value)}
                  placeholder={isITA ? 'Es: Regola del Re' : 'Ex: The King Rule'}
                  className="px-3.5 py-2 bg-dark-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-500 font-bold"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase flex items-center justify-between">
                  <span>{t.customCardRule}</span>
                  <span className="font-mono text-slate-500">{newCardRule.length}/{CUSTOM_CARD_DESCRIPTION_MAX}</span>
                </label>
                <textarea
                  value={newCardRule}
                  maxLength={CUSTOM_CARD_DESCRIPTION_MAX}
                  rows={3}
                  onChange={(e) => setNewCardRule(e.target.value)}
                  placeholder={isITA ? 'Es: Tutti quelli con gli occhiali bevono 2 sorsi.' : 'Ex: Everyone wearing glasses drinks 2 sips.'}
                  className="px-3.5 py-2 bg-dark-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-500 resize-none"
                />
              </div>

              <button
                onClick={handleCreateCustomCard}
                disabled={!newCardTitle.trim() || !newCardRule.trim()}
                className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-extrabold uppercase tracking-wider rounded-xl shadow-lg touch-btn"
              >
                {t.save}
              </button>
            </div>

            {/* Library list */}
            <div className="flex flex-col gap-2">
              {customCardLibrary.length === 0 ? (
                <div className="text-center py-6 text-slate-500 text-xs italic font-medium">
                  {t.noCustomCards}
                </div>
              ) : (
                customCardLibrary.map(card => (
                  <div
                    key={card.id}
                    className="p-3 bg-dark-950 border border-cyan-500/25 rounded-2xl flex items-start justify-between gap-3"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-extrabold text-slate-100 flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                          {t.customTag}
                        </span>
                        {card.title}
                      </span>
                      <span className="text-[11px] text-slate-400 font-medium mt-1">{card.description}</span>
                    </div>

                    <button
                      onClick={() => handleDeleteCustomCard(card.id)}
                      className="p-2 shrink-0 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition-colors"
                      title={t.deleteCard}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>

            <button
              onClick={() => setView('browse')}
              className="w-full py-3 bg-dark-800 hover:bg-slate-800 text-slate-300 text-xs font-extrabold rounded-xl transition-colors uppercase tracking-wider"
            >
              {t.back}
            </button>
          </div>
        )}

        {/* ---------------- DECK CREATE / EDIT FORM ---------------- */}
        {view === 'deckForm' && (
          <div className="flex flex-col gap-4 overflow-y-auto pr-1">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-extrabold text-brand-400 uppercase tracking-wider flex items-center gap-2">
                {editingDeckId ? <Pencil size={16} /> : <Plus size={16} />}
                {editingDeckId
                  ? (isITA ? 'Modifica Mazzo' : 'Edit Deck')
                  : (isITA ? 'Nuovo Mazzo Personalizzato' : 'New Custom Deck')}
              </h4>
              <span className="text-xs font-mono font-bold text-slate-300 bg-dark-800 px-3 py-1 rounded-lg border border-slate-700">
                {isITA ? 'Totale:' : 'Total:'} <strong className="text-brand-400">{formTotals.total}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-slate-400 uppercase">{t.deckName}</label>
                <input
                  type="text"
                  value={deckNameInput}
                  onChange={(e) => setDeckNameInput(e.target.value)}
                  placeholder={isITA ? 'Es: Mazzo Aperitivo Extreme' : 'Ex: Extreme Party Deck'}
                  className="px-3.5 py-2 bg-dark-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-brand-500 font-bold"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-slate-400 uppercase">{isITA ? 'Descrizione' : 'Description'}</label>
                <input
                  type="text"
                  value={deckDescInput}
                  onChange={(e) => setDeckDescInput(e.target.value)}
                  placeholder={isITA ? 'Descrizione del tuo mazzo...' : 'Describe your custom deck...'}
                  className="px-3.5 py-2 bg-dark-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2 max-h-[45vh] overflow-y-auto pr-1">
              {/* Standard action cards */}
              {sectionHeading(<Layers size={12} />, isITA ? 'Carte Azione' : 'Action Cards', 'text-slate-400')}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {BUILDABLE_CARD_TYPES.map(type =>
                  counterRow(
                    type,
                    CARD_TEMPLATES[type].title,
                    CARD_TEMPLATES[type].description,
                    cardCounts[type] || 0,
                    (delta) => handleCardCountChange(type, delta)
                  )
                )}
              </div>

              {/* Bombs — now fully under the player's control */}
              {sectionHeading(<Bomb size={12} />, t.bombsSection, 'text-rose-400')}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {BOMB_CARD_TYPES.map(type =>
                  counterRow(
                    type,
                    CARD_TEMPLATES[type].title,
                    CARD_TEMPLATES[type].description,
                    cardCounts[type] || 0,
                    (delta) => handleCardCountChange(type, delta),
                    'bomb'
                  )
                )}
              </div>

              {/* Custom cards from the library */}
              {sectionHeading(<Sparkles size={12} />, t.customCardsSection, 'text-cyan-400')}
              {customCardLibrary.length === 0 ? (
                <button
                  onClick={() => setView('customCards')}
                  className="p-3 bg-dark-950 border border-dashed border-cyan-500/40 rounded-2xl text-[11px] text-cyan-300 font-bold text-center hover:bg-cyan-500/5 transition-colors"
                >
                  {t.noCustomCards}
                </button>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {customCardLibrary.map(card =>
                    counterRow(
                      card.id,
                      card.title,
                      card.description,
                      customCounts[card.id] || 0,
                      (delta) => handleCustomCountChange(card.id, delta),
                      'custom'
                    )
                  )}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 pt-1">
              <button
                onClick={() => { setEditingDeckId(null); setView('browse'); }}
                className="flex-1 py-3 bg-dark-800 hover:bg-slate-800 text-slate-300 text-xs font-extrabold rounded-xl transition-colors"
              >
                {t.cancel}
              </button>

              <button
                onClick={handleSaveDeck}
                disabled={!deckNameInput.trim() || formTotals.total === 0}
                className="flex-1 py-3 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-extrabold uppercase tracking-wider rounded-xl shadow-lg shadow-brand-500/30 touch-btn"
              >
                {t.save}
              </button>
            </div>
          </div>
        )}

        {/* ---------------- BROWSE DECKS ---------------- */}
        {view === 'browse' && (
          <div className="flex flex-col gap-4 overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="relative flex-1 min-w-0">
                <select
                  value={selectedDeckId}
                  onChange={(e) => setSelectedDeckId(e.target.value)}
                  className="w-full bg-dark-950 text-slate-100 border border-slate-800 focus:border-brand-500 rounded-xl py-2.5 px-3 pr-9 text-xs font-extrabold appearance-none cursor-pointer shadow-md focus:outline-none transition-colors"
                >
                  {allDecks.map(deck => (
                    <option key={deck.id} value={deck.id} className="bg-dark-900 text-slate-100 py-1">
                      {deck.name} {deck.isCustom
                        ? `(${isITA ? 'Personalizzato' : 'Custom'})`
                        : deck.isModifiedDefault ? `(${isITA ? 'Modificato' : 'Modified'})` : ''}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>

              <button
                onClick={() => setView('customCards')}
                className="px-3 py-2.5 bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shrink-0 touch-btn"
                title={t.customCardsSection}
              >
                <Sparkles size={14} /> {t.manageCustomCards}
              </button>

              <button
                onClick={openCreateDeck}
                className="px-3 py-2.5 bg-brand-600/20 hover:bg-brand-600/30 text-brand-400 border border-brand-500/40 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shrink-0 touch-btn"
              >
                <Plus size={14} /> {isITA ? 'Nuovo' : 'New'}
              </button>
            </div>

            {selectedDeck && (
              <div className="flex flex-col gap-3 overflow-y-auto pr-1">
                {/* Banner Info */}
                <div className="p-4 bg-dark-950 border border-slate-800 rounded-2xl flex items-center justify-between gap-3">
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="font-heading font-black text-base text-white truncate">{selectedDeck.name}</h4>
                      {selectedDeck.isCustom && (
                        <span className="px-2 py-0.5 rounded text-[9px] font-extrabold bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 shrink-0">
                          {isITA ? 'Personalizzato' : 'Custom'}
                        </span>
                      )}
                      {selectedDeck.isModifiedDefault && (
                        <span className="px-2 py-0.5 rounded text-[9px] font-extrabold bg-amber-500/20 text-amber-400 border border-amber-500/40 shrink-0">
                          {isITA ? 'Modificato' : 'Modified'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap text-[10px] font-bold">
                      <span className="text-slate-400">{selectedTotals.playable} {isITA ? 'azione' : 'action'}</span>
                      <span className="text-rose-400">{selectedTotals.bombs} {t.bombsSection.toLowerCase()}</span>
                      <span className="text-cyan-400">{selectedTotals.custom} {t.customTag.toLowerCase()}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex flex-col items-end">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">{isITA ? 'Carte' : 'Cards'}</span>
                      <span className="text-base font-mono font-black text-brand-400">
                        {selectedTotals.total}
                      </span>
                    </div>

                    <button
                      onClick={() => openEditDeck(selectedDeck)}
                      className="p-2 rounded-xl bg-brand-500/10 hover:bg-brand-500/20 text-brand-400 border border-brand-500/30 transition-colors"
                      title={t.editDeck}
                    >
                      <Pencil size={16} />
                    </button>

                    {selectedDeck.isCustom && (
                      <button
                        onClick={() => handleDeleteCustomDeck(selectedDeck.id)}
                        className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition-colors"
                        title={isITA ? 'Elimina Mazzo' : 'Delete Deck'}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}

                    {selectedDeck.isModifiedDefault && (
                      <button
                        onClick={() => handleResetDefaultDeck(selectedDeck.id)}
                        className="p-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 transition-colors"
                        title={t.resetToDefault}
                      >
                        <RotateCcw size={16} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Cards Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[...BUILDABLE_CARD_TYPES, ...BOMB_CARD_TYPES].map(type => {
                    const tmpl = CARD_TEMPLATES[type];
                    const explicit = selectedDeck.cardCounts[type];
                    const count = explicit !== undefined ? explicit : (tmpl.countInStandardDeck || 0);
                    const isBomb = BOMB_CARD_TYPES.includes(type);

                    return (
                      <div
                        key={type}
                        className={`p-3 rounded-2xl border flex items-center justify-between ${
                          count > 0
                            ? isBomb ? 'bg-dark-950 border-rose-500/30' : 'bg-dark-950 border-slate-800'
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

                  {(selectedDeck.customCards || []).filter(c => c.count > 0).map(card => (
                    <div
                      key={card.id}
                      className="p-3 rounded-2xl border bg-dark-950 border-cyan-500/30 flex items-center justify-between"
                    >
                      <div className="flex flex-col min-w-0 pr-2">
                        <span className="text-xs font-extrabold text-slate-200 truncate flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shrink-0">
                            {t.customTag}
                          </span>
                          {card.title}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium truncate">{card.description}</span>
                      </div>

                      <span className="px-2.5 py-1 rounded-xl bg-dark-800 border border-slate-700 text-xs font-mono font-black text-cyan-400 shrink-0">
                        {card.count}x
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer Actions (Only when selecting deck for lobby) */}
        {view === 'browse' && onSelectDeckForLobby && selectedDeck && (
          <div className="flex items-center justify-end border-t border-slate-800 pt-3">
            <button
              onClick={() => {
                onSelectDeckForLobby(selectedDeck.name);
                onClose();
              }}
              className="w-full py-3 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold uppercase tracking-wider rounded-xl shadow-lg shadow-brand-500/30 touch-btn flex items-center justify-center gap-1.5"
            >
              <Check size={16} /> {isITA ? 'Usa Questo Mazzo' : 'Use This Deck'}
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
