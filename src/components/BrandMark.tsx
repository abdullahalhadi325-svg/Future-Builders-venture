import React from 'react';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Original Future Builders Venture Studio (FBVS) logo.
 * Uses the real brand asset at /logo.png (geometric lime "FB"),
 * not an AI-drawn substitute.
 */
export function BrandMark({ size = 32, className = '' }: BrandMarkProps) {
  return (
    <img
      src="/logo.png"
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      style={{ width: size, height: size, objectFit: 'contain' }}
      className={`shrink-0 ${className}`}
      draggable={false}
    />
  );
}
