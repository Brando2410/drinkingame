import React, { useEffect } from 'react';
import { Card } from '../types/game';
import { Language } from '../lib/i18n';
import { CardComponent } from './CardComponent';
import { Gift, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

interface ReceivedFavorModalProps {
  giverName: string;
  card: Card;
  onClose: () => void;
  lang?: Language;
}

export const ReceivedFavorModal: React.FC<ReceivedFavorModalProps> = ({
  giverName,
  card,
  onClose,
  lang = 'EN'
}) => {
  // Auto dismiss after 3.5s if not closed manually
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 3500);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="overlay-fixed overlay-modal z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.7, y: 50 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.7, y: -50 }}
        transition={{ type: 'spring', stiffness: 300, damping: 22 }}
        className="w-full max-w-sm bg-dark-900 border-2 border-cyan-400/80 rounded-3xl p-6 shadow-2xl flex flex-col items-center gap-4 text-center relative overflow-hidden"
      >
        
        {/* Ambient Glow */}
        <div className="absolute -top-20 -left-20 w-48 h-48 rounded-full bg-cyan-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-48 h-48 rounded-full bg-brand-500/20 blur-3xl pointer-events-none" />

        {/* Header Icon & Title */}
        <div className="flex flex-col items-center gap-1.5 z-10">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shadow-lg animate-bounce">
            <Gift size={24} />
          </div>
          
          <h3 className="font-heading font-black text-lg text-white uppercase tracking-tight flex items-center gap-1">
            <Sparkles size={16} className="text-amber-400" /> {lang === 'ITA' ? 'Carta Ricevuta!' : 'Card Received!'}
          </h3>
          <p className="text-xs font-bold text-slate-300">
            <strong className="text-cyan-400">{giverName}</strong> {lang === 'ITA' ? 'ti ha dato questa carta:' : 'handed you this card:'}
          </p>
        </div>

        {/* Revealed Face-up Card Component */}
        <motion.div
          initial={{ rotateY: 180, scale: 0.8 }}
          animate={{ rotateY: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="my-1 z-10 shadow-2xl"
        >
          <CardComponent card={card} lang={lang} size="lg" />
        </motion.div>

        {/* Action Button */}
        <button
          onClick={onClose}
          className="w-full py-3 bg-gradient-to-r from-cyan-500 to-brand-600 hover:from-cyan-400 hover:to-brand-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-cyan-500/30 touch-btn z-10"
        >
          Awesome!
        </button>

      </motion.div>
    </div>
  );
};
