import React from 'react';
import { Home, Gamepad2, ScrollText, MessageSquare, Flame } from 'lucide-react';
import { motion } from 'framer-motion';

interface BottomNavbarProps {
  activeTab: 'home' | 'game' | 'rules' | 'activity';
  onSelectTab: (tab: 'home' | 'game' | 'rules' | 'activity') => void;
  onCentralAction: () => void;
}

export const BottomNavbar: React.FC<BottomNavbarProps> = ({
  activeTab,
  onSelectTab,
  onCentralAction
}) => {
  return (
    <nav className="bottom-navbar-container">
      
      {/* Tab 1: Lobby */}
      <button
        onClick={() => onSelectTab('home')}
        className={`flex flex-col items-center gap-0.5 touch-btn ${
          activeTab === 'home' ? 'text-cyan-400 font-bold' : 'text-slate-500'
        }`}
      >
        <Home size={20} />
        <span className="text-[9px] font-extrabold tracking-wider uppercase">LOBBY</span>
      </button>

      {/* Tab 2: Modes */}
      <button
        onClick={() => onSelectTab('game')}
        className={`flex flex-col items-center gap-0.5 touch-btn mr-6 ${
          activeTab === 'game' ? 'text-cyan-400 font-bold' : 'text-slate-500'
        }`}
      >
        <Gamepad2 size={20} />
        <span className="text-[9px] font-extrabold tracking-wider uppercase">MODES</span>
      </button>

      {/* Center 3D Floating Action Button (FAB) */}
      <motion.button
        whileTap={{ scale: 0.9 }}
        onClick={onCentralAction}
        className="fab-center-btn"
      >
        <Flame size={26} className="fill-current text-white animate-pulse" />
      </motion.button>

      {/* Tab 3: Rules */}
      <button
        onClick={() => onSelectTab('rules')}
        className={`flex flex-col items-center gap-0.5 touch-btn ml-6 ${
          activeTab === 'rules' ? 'text-cyan-400 font-bold' : 'text-slate-500'
        }`}
      >
        <ScrollText size={20} />
        <span className="text-[9px] font-extrabold tracking-wider uppercase">RULES</span>
      </button>

      {/* Tab 4: Feed */}
      <button
        onClick={() => onSelectTab('activity')}
        className={`flex flex-col items-center gap-0.5 touch-btn ${
          activeTab === 'activity' ? 'text-cyan-400 font-bold' : 'text-slate-500'
        }`}
      >
        <MessageSquare size={20} />
        <span className="text-[9px] font-extrabold tracking-wider uppercase">FEED</span>
      </button>

    </nav>
  );
};
