import React, { useState } from 'react';
import { Language, translations } from '../lib/i18n';
import { X } from 'lucide-react';

interface CreateLobbyModalProps {
  lang: Language;
  onCreateLobby: (name: string) => void;
  onClose: () => void;
}

export const CreateLobbyModal: React.FC<CreateLobbyModalProps> = ({
  lang,
  onCreateLobby,
  onClose
}) => {
  const t = translations[lang];
  const [lobbyName, setLobbyName] = useState('Kitten Room');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateLobby(lobbyName);
  };

  return (
    <div className="overlay-fixed overlay-modal z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-dark-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col gap-4">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="font-heading font-extrabold text-base text-slate-100 uppercase tracking-wide">
            {t.createLobby}
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          
          {/* Lobby Name Input */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              {t.lobbyName}
            </label>
            <input
              type="text"
              value={lobbyName}
              onChange={(e) => setLobbyName(e.target.value)}
              required
              className="px-4 py-2.5 bg-dark-950 border border-slate-700 rounded-xl text-white text-xs font-bold focus:outline-none focus:border-brand-500"
            />
          </div>

          {/* Submit Action */}
          <button
            type="submit"
            className="w-full py-3.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold uppercase tracking-wider rounded-xl shadow-lg shadow-brand-500/30 touch-btn mt-2"
          >
            {t.createLobbySubmit}
          </button>

        </form>

      </div>
    </div>
  );
};
