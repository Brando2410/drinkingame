import React, { useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { Language, translations } from '../lib/i18n';
import explosionVideo from '../assets/rendi_la_faccia_un_po_piu_ador.mp4';

interface ExplosionVideoModalProps {
  playerName: string;
  /** Super Bomb: the whole glass goes down instead of 3 sips. */
  isSuper?: boolean;
  onClose: () => void;
  lang?: Language;
}

export const ExplosionVideoModal: React.FC<ExplosionVideoModalProps> = ({
  playerName,
  isSuper = false,
  onClose,
  lang = 'EN'
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const t = translations[lang] || translations.EN;

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.play().catch(() => {
        // Autoplay policy fallback
      });
    }
  }, []);

  const penaltyText = isSuper ? t.bombDrinkShot : t.bombDrinkSips;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-50 bg-black w-screen h-screen h-[100dvh] w-[100dvw] flex items-center justify-center overflow-hidden select-none"
    >
      {/*
        The clip is a 16:9 landscape render. Forcing it into a portrait phone
        with object-cover used to crop most of the frame away, so the box keeps
        the source ratio and is capped so it never overflows the viewport.
      */}
      <div
        className="relative w-full"
        style={{ aspectRatio: '16 / 9', maxWidth: 'calc(100dvh * 16 / 9)' }}
      >
        <video
          ref={videoRef}
          src={explosionVideo}
          autoPlay
          playsInline
          onEnded={onClose}
          className="absolute inset-0 w-full h-full object-contain"
        />

        {/* Who drinks — black ink on the game's paper stock, sitting on the
            video itself so it never lands on an unreadable letterbox bar. */}
        <div className="absolute inset-x-0 bottom-0 z-20 flex justify-center px-3 pb-3 pointer-events-none">
          <div
            className="max-w-full rounded-2xl border-[3px] px-5 py-2.5 text-center shadow-2xl"
            style={{ background: 'var(--card-stock)', borderColor: 'var(--card-ink)' }}
          >
            <span
              className="block font-heading font-black uppercase leading-tight tracking-tight break-words"
              style={{ color: '#000', fontSize: 'clamp(20px, 6vw, 40px)' }}
            >
              {playerName}
            </span>
            <span
              className="block font-heading font-bold uppercase leading-tight tracking-tight break-words"
              style={{ color: '#000', fontSize: 'clamp(13px, 3.4vw, 22px)' }}
            >
              {penaltyText}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Floating Skip / Continue Button */}
      <div className="absolute left-1/2 -translate-x-1/2 z-30 w-full max-w-xs px-4" style={{ bottom: 'calc(2rem + env(safe-area-inset-bottom, 0px))' }}>
        <button
          onClick={onClose}
          className="w-full py-3.5 bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 hover:from-rose-500 hover:to-red-500 text-white font-heading font-black text-xs uppercase tracking-widest rounded-full shadow-2xl border border-rose-400/40 backdrop-blur-sm touch-btn cursor-pointer flex items-center justify-center gap-2"
        >
          <span>{lang === 'ITA' ? 'Continua 💥' : 'Continue 💥'}</span>
        </button>
      </div>

      {/* Top Right Quick Close Button */}
      <button
        onClick={onClose}
        className="absolute z-30 w-10 h-10 rounded-full bg-black/60 border border-slate-700/80 backdrop-blur-md text-slate-300 hover:text-white flex items-center justify-center shadow-lg cursor-pointer touch-btn"
        style={{ top: 'calc(1.5rem + env(safe-area-inset-top, 0px))', right: 'calc(1.5rem + env(safe-area-inset-right, 0px))' }}
      >
        <X size={18} />
      </button>
    </motion.div>
  );
};
