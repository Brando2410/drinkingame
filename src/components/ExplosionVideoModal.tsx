import React, { useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Skull, X } from 'lucide-react';
import { Language } from '../lib/i18n';
import explosionVideo from '../assets/rendi_la_faccia_un_po_piu_ador.mp4';

interface ExplosionVideoModalProps {
  playerName: string;
  onClose: () => void;
  lang?: Language;
}

export const ExplosionVideoModal: React.FC<ExplosionVideoModalProps> = ({
  playerName,
  onClose,
  lang = 'EN'
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.play().catch(() => {
        // Autoplay policy fallback
      });
    }
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-50 bg-black w-screen h-screen h-[100dvh] w-[100dvw] flex items-center justify-center overflow-hidden select-none"
    >
      {/* Edge-to-Edge Fullscreen Video */}
      <video
        ref={videoRef}
        src={explosionVideo}
        autoPlay
        playsInline
        onEnded={onClose}
        className="w-full h-full object-cover"
      />

      {/* Top Floating Cinematic Header Badge */}
      <div className="absolute left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-black/75 border border-rose-500/60 backdrop-blur-md shadow-2xl" style={{ top: 'calc(1.5rem + env(safe-area-inset-top, 0px))' }}>
        <Skull size={20} className="text-rose-400 shrink-0 animate-bounce" />
        <span className="text-sm font-black font-heading text-rose-400 uppercase tracking-wider drop-shadow-md whitespace-nowrap">
          {lang === 'ITA' ? `${playerName} è esploso! 💥` : `${playerName} exploded! 💥`}
        </span>
      </div>

      {/* Bottom Floating Skip / Continue Button */}
      <div className="absolute left-1/2 -translate-x-1/2 z-20 w-full max-w-xs px-4" style={{ bottom: 'calc(2rem + env(safe-area-inset-bottom, 0px))' }}>
        <button
          onClick={onClose}
          className="w-full py-3.5 bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 hover:from-rose-500 hover:to-red-500 text-white font-black text-xs uppercase tracking-widest rounded-full shadow-2xl border border-rose-400/40 backdrop-blur-sm touch-btn cursor-pointer flex items-center justify-center gap-2"
        >
          <span>{lang === 'ITA' ? 'Continua 💥' : 'Continue 💥'}</span>
        </button>
      </div>

      {/* Top Right Quick Close Button */}
      <button
        onClick={onClose}
        className="absolute z-20 w-10 h-10 rounded-full bg-black/60 border border-slate-700/80 backdrop-blur-md text-slate-300 hover:text-white flex items-center justify-center shadow-lg cursor-pointer touch-btn"
        style={{ top: 'calc(1.5rem + env(safe-area-inset-top, 0px))', right: 'calc(1.5rem + env(safe-area-inset-right, 0px))' }}
      >
        <X size={18} />
      </button>
    </motion.div>
  );
};
