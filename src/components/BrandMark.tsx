import React from 'react';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Geometric Isometric "FB" Electric Lime Brand Mark for Future Builders Venture Studio (FBVS).
 * Constructed on a 48x48 isometric hexagonal grid: left face forms "F", right face forms "B".
 */
export function BrandMark({ size = 32, className = '' }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Outer isometric obsidian hexagon housing */}
      <polygon
        points="24,2 44,13.5 44,34.5 24,46 4,34.5 4,13.5"
        fill="#0B0B0D"
        stroke="rgba(198,255,0,0.32)"
        strokeWidth="1.25"
      />

      {/* Top isometric crown facet (subtle lime structural plane) */}
      <polygon
        points="24,6 39,14.6 24,23.2 9,14.6"
        fill="#C6FF00"
        fillOpacity="0.16"
      />
      <polyline
        points="11.5,14.6 24,7.4 36.5,14.6"
        stroke="#C6FF00"
        strokeWidth="1.6"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />

      {/* Left isometric face: Geometric "F" */}
      <path
        d="M9.5 16.5L22.5 24V27.6L13 22.1V26.2L20.5 30.5V34L13 29.7V37.6L9.5 35.6V16.5Z"
        fill="#C6FF00"
      />

      {/* Right isometric face: Geometric "B" */}
      <path
        d="M25.5 24L38.5 16.5V23.8L35.4 25.6L38.5 27.4V35.6L25.5 43.1V24ZM29 25.9V29.3L35 25.8V22.4L29 25.9ZM29 33.1V37L35 33.5V29.6L29 33.1Z"
        fill="#C6FF00"
        fillOpacity="0.88"
      />

      {/* Center vertical isometric spine */}
      <line
        x1="24"
        y1="23.2"
        x2="24"
        y2="44.2"
        stroke="#050505"
        strokeWidth="1.5"
      />
    </svg>
  );
}
