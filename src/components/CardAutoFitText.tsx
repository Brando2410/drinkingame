import React, { useLayoutEffect, useRef, useState } from 'react';

interface CardAutoFitTextProps {
  title?: string;
  description: string;
  minFontSize?: number;
  maxFontSize?: number;
  cardSize?: 'sm' | 'md' | 'lg' | 'handMd';
  className?: string;
  style?: React.CSSProperties;
}

const formatSentenceCase = (text: string) => {
  if (!text) return '';
  // If the string is all uppercase, convert to natural sentence case
  if (text === text.toUpperCase() && text.length > 3) {
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
  }
  return text;
};

export const CardAutoFitText: React.FC<CardAutoFitTextProps> = ({
  title,
  description,
  cardSize = 'md',
  className = '',
  style = {}
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const formattedDescription = formatSentenceCase(description);

  // Compute baseline max font sizes per size preset
  // ("handMd" = "md" sized 25% larger, for the in-hand fan display)
  const titleMaxBySize: Record<NonNullable<CardAutoFitTextProps['cardSize']>, number> = {
    sm: 8.5, md: 11, lg: 14, handMd: 13.75
  };
  const bodyMaxBySize: Record<NonNullable<CardAutoFitTextProps['cardSize']>, number> = {
    sm: 7, md: 9, lg: 11.5, handMd: 11.25
  };
  const baseTitleMax = titleMaxBySize[cardSize];
  const baseBodyMax = bodyMaxBySize[cardSize];

  const [titleFontSize, setTitleFontSize] = useState<number>(baseTitleMax);
  const [bodyFontSize, setBodyFontSize] = useState<number>(baseBodyMax);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let currentTitleSize = baseTitleMax;
    let currentBodySize = baseBodyMax;

    const titleEl = container.querySelector('h4') as HTMLElement | null;
    const bodyEl = container.querySelector('p') as HTMLElement | null;

    if (titleEl) titleEl.style.fontSize = `${currentTitleSize}px`;
    if (bodyEl) bodyEl.style.fontSize = `${currentBodySize}px`;

    const maxAllowedHeight = container.clientHeight - 2;
    const maxAllowedWidth = container.clientWidth - 2;

    let safetyCounter = 0;
    while (
      (container.scrollHeight > maxAllowedHeight || container.scrollWidth > maxAllowedWidth) &&
      currentBodySize > 4.5 &&
      safetyCounter < 30
    ) {
      currentTitleSize -= 0.3;
      currentBodySize -= 0.25;
      if (titleEl) titleEl.style.fontSize = `${currentTitleSize}px`;
      if (bodyEl) bodyEl.style.fontSize = `${currentBodySize}px`;
      safetyCounter++;
    }

    setTitleFontSize(currentTitleSize);
    setBodyFontSize(currentBodySize);
  }, [title, formattedDescription, cardSize, baseTitleMax, baseBodyMax]);

  return (
    <div
      ref={containerRef}
      className={`w-full h-full flex flex-col items-center justify-center overflow-hidden p-0.5 text-center ${className}`}
      style={{ boxSizing: 'border-box', ...style }}
    >
      {title && (
        <h4
          className="card-title-text font-black uppercase tracking-wider leading-tight shrink-0"
          style={{
            fontSize: `${titleFontSize}px`,
            color: '#000000',
            fontWeight: 800,
            margin: '0 0 2px 0',
            padding: 0
          }}
        >
          {title}
        </h4>
      )}
      <p
        className="card-description-text font-bold leading-tight"
        style={{
          fontSize: `${bodyFontSize}px`,
          color: '#000000',
          margin: 0,
          padding: 0,
          lineHeight: 1.15
        }}
      >
        {formattedDescription}
      </p>
    </div>
  );
};
