import React, { useLayoutEffect, useRef, useState } from 'react';

export type CardSize = 'sm' | 'md' | 'lg' | 'handMd';

interface CardAutoFitTextProps {
  description: string;
  cardSize?: CardSize;
  className?: string;
}

const formatSentenceCase = (text: string) => {
  if (!text) return '';
  // If the string is all uppercase, convert to natural sentence case
  if (text === text.toUpperCase() && text.length > 3) {
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
  }
  return text;
};

// Starting (and maximum) body size per card size. Text only ever shrinks from
// here, and only as far as it must to fit — so short rules stay big.
const BODY_MAX_BY_SIZE: Record<CardSize, number> = {
  sm: 9,
  md: 11.5,
  handMd: 14.5,
  lg: 16.5
};

// Never shrink below this, per size — past it the text stops being readable
// and it's better to let a rare very long rule clip than to go microscopic.
const BODY_MIN_BY_SIZE: Record<CardSize, number> = {
  sm: 6.5,
  md: 8,
  handMd: 10,
  lg: 11.5
};

export const CardAutoFitText: React.FC<CardAutoFitTextProps> = ({
  description,
  cardSize = 'md',
  className = ''
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const formattedDescription = formatSentenceCase(description);

  const baseBodyMax = BODY_MAX_BY_SIZE[cardSize];
  const baseBodyMin = BODY_MIN_BY_SIZE[cardSize];

  const [bodyFontSize, setBodyFontSize] = useState<number>(baseBodyMax);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const bodyEl = container.querySelector('p') as HTMLElement | null;
    if (!bodyEl) return;

    let currentSize = baseBodyMax;
    bodyEl.style.fontSize = `${currentSize}px`;

    const fits = () =>
      bodyEl.scrollHeight <= container.clientHeight &&
      bodyEl.scrollWidth <= container.clientWidth;

    let safetyCounter = 0;
    while (!fits() && currentSize > baseBodyMin && safetyCounter < 40) {
      currentSize -= 0.25;
      bodyEl.style.fontSize = `${currentSize}px`;
      safetyCounter++;
    }

    setBodyFontSize(currentSize);
  }, [formattedDescription, cardSize, baseBodyMax, baseBodyMin]);

  return (
    <div
      ref={containerRef}
      className={`w-full h-full flex items-center justify-center overflow-hidden ${className}`}
    >
      <p
        className="card-description-text"
        style={{ fontSize: `${bodyFontSize}px`, margin: 0, padding: 0 }}
      >
        {formattedDescription}
      </p>
    </div>
  );
};
