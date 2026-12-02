import React, { useState } from 'react';
import { BrandMark } from './BrandMark';

interface ResilientImageProps {
  src?: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
  imgClassName?: string;
}

export function ResilientImage({
  src,
  alt,
  fallbackTitle,
  className = '',
  imgClassName = '',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-[#0B0B0D] ${className}`}
        role="img"
        aria-label={alt}
      >
        <div
          className="absolute inset-0 opacity-60"
          style={{
            background:
              'radial-gradient(circle at 30% 25%, rgba(198,255,0,0.08), transparent 60%), linear-gradient(135deg, rgba(255,255,255,0.03), transparent)',
          }}
        />
        <BrandMark size={40} className="relative z-10 opacity-90" />
        <span className="relative z-10 mt-3 px-4 text-center font-mono text-xs text-zinc-400">
          {fallbackTitle}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#0B0B0D] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${imgClassName}`}
      />
    </div>
  );
}
