import React from 'react';
import { Bot, Skull } from 'lucide-react';

export const AVATAR_COLOR_CLASSES: Record<string, string> = {
  rose: 'bg-rose-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  purple: 'bg-purple-500',
  blue: 'bg-blue-600',
  cyan: 'bg-cyan-500',
};

interface AvatarFrameProps {
  avatarColor?: string;
  name?: string;
  isBot?: boolean;
  isAlive?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showFrame?: boolean;
  children?: React.ReactNode;
}

export const AvatarFrame: React.FC<AvatarFrameProps> = ({
  avatarColor = 'rose',
  name = 'Player',
  isBot = false,
  isAlive = true,
  size = 'md',
  className = '',
  showFrame = true,
  children
}) => {
  const bgClass = AVATAR_COLOR_CLASSES[avatarColor] || AVATAR_COLOR_CLASSES.rose;

  // Sizes for the frame container (Width x Height, matching 1:1.187 frame image ratio)
  const sizeConfig = {
    sm: {
      container: 'w-[32px] h-[38px]',
      icon: 12,
      textSize: 'text-[9px]',
    },
    md: {
      container: 'w-[52px] h-[62px]',
      icon: 18,
      textSize: 'text-xs font-black',
    },
    lg: {
      container: 'w-[76px] h-[90px]',
      icon: 26,
      textSize: 'text-base font-black',
    },
    xl: {
      container: 'w-[104px] h-[123px]',
      icon: 34,
      textSize: 'text-xl font-black',
    },
  }[size];

  const initials = name ? name.slice(0, 2).toUpperCase() : '?';

  return (
    <div className={`relative inline-block shrink-0 select-none ${sizeConfig.container} ${className}`}>
      {/* Oval Colored Avatar Background - engineered to fit flush behind the wooden frame cutout */}
      <div
        className={`absolute rounded-[50%] ${bgClass} flex items-center justify-center text-white font-black shadow-inner overflow-hidden z-10 ${sizeConfig.textSize}`}
        style={{
          left: '4.5%',
          width: '91%',
          top: '7.5%',
          height: '78%',
        }}
      >
        {children ? (
          children
        ) : isBot ? (
          <Bot size={sizeConfig.icon} />
        ) : (
          <span>{initials}</span>
        )}

        {!isAlive && (
          <div className="absolute inset-0 rounded-[50%] bg-slate-950/90 flex items-center justify-center text-rose-500 z-20">
            <Skull size={sizeConfig.icon} />
          </div>
        )}
      </div>

      {/* Cat Beer Wooden Frame Overlay */}
      {showFrame && (
        <img
          src="/assets/avatar-frame.png"
          alt="Avatar Frame"
          className="absolute inset-0 w-full h-full object-contain pointer-events-none z-20 drop-shadow-md"
        />
      )}
    </div>
  );
};
