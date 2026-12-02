import React from 'react';

export function AmbientMesh() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050505]"
    >
      {/* Subtle 4% #C6FF00 GPU-composited liquid mesh orbs */}
      <div className="ambient-orb-1 absolute -top-[18%] -left-[12%] h-[680px] w-[680px] rounded-full" />
      <div className="ambient-orb-2 absolute -right-[14%] bottom-[-20%] h-[760px] w-[760px] rounded-full" />

      {/* Ultra-subtle architectural radial vignette to preserve deep obsidian edge contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 0%, rgba(255,255,255,0.025) 0%, transparent 55%)',
        }}
      />
    </div>
  );
}
