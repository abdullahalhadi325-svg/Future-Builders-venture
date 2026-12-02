import React from 'react';

interface GlassSkeletonProps {
  variant?: 'home' | 'team' | 'founder' | 'admin';
}

export function GlassSkeleton({ variant = 'home' }: GlassSkeletonProps) {
  if (variant === 'founder') {
    return (
      <div className="mx-auto max-w-6xl px-4 pt-32 pb-24 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading founder profile">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="obsidian-glass obsidian-glass-rim rounded-2xl p-4 lg:col-span-5">
            <div className="glass-skeleton aspect-[3/4] w-full rounded-xl" />
          </div>
          <div className="obsidian-glass obsidian-glass-rim flex flex-col justify-center rounded-2xl p-8 lg:col-span-7">
            <div className="glass-skeleton h-4 w-32 rounded" />
            <div className="glass-skeleton mt-4 h-12 w-3/4 rounded-lg" />
            <div className="glass-skeleton mt-4 h-5 w-full rounded" />
            <div className="glass-skeleton mt-2 h-5 w-5/6 rounded" />
            <div className="glass-skeleton mt-8 h-24 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'team') {
    return (
      <div className="mx-auto max-w-6xl px-4 pt-32 pb-24 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading team roster">
        <div className="glass-skeleton h-4 w-28 rounded" />
        <div className="glass-skeleton mt-3 h-10 w-80 rounded-lg" />
        <div className="mt-8 flex gap-2">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="glass-skeleton h-9 w-28 rounded-lg" />
          ))}
        </div>
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div key={item} className="obsidian-glass obsidian-glass-rim rounded-2xl p-6">
              <div className="flex items-center gap-4">
                <div className="glass-skeleton h-12 w-12 rounded-xl" />
                <div className="flex-1">
                  <div className="glass-skeleton h-5 w-36 rounded" />
                  <div className="glass-skeleton mt-2 h-3.5 w-24 rounded" />
                </div>
              </div>
              <div className="glass-skeleton mt-6 h-16 w-full rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'admin') {
    return (
      <div className="mx-auto max-w-7xl px-4 pt-28 pb-20 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading studio admin">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="obsidian-glass rounded-2xl p-5 lg:col-span-3">
            {[1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="glass-skeleton mb-3 h-10 w-full rounded-lg" />
            ))}
          </div>
          <div className="obsidian-glass obsidian-glass-rim rounded-2xl p-6 lg:col-span-9">
            <div className="glass-skeleton h-8 w-56 rounded" />
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div key={item} className="glass-skeleton h-28 rounded-xl" />
              ))}
            </div>
            <div className="glass-skeleton mt-6 h-64 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-32 pb-24 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading studio data">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-center lg:col-span-6">
          <div className="glass-skeleton h-4 w-48 rounded" />
          <div className="glass-skeleton mt-5 h-14 w-full rounded-lg" />
          <div className="glass-skeleton mt-3 h-14 w-4/5 rounded-lg" />
          <div className="glass-skeleton mt-6 h-5 w-full rounded" />
          <div className="glass-skeleton mt-2 h-5 w-5/6 rounded" />
          <div className="mt-8 flex gap-3">
            <div className="glass-skeleton h-11 w-40 rounded-xl" />
            <div className="glass-skeleton h-11 w-36 rounded-xl" />
          </div>
        </div>
        <div className="obsidian-glass obsidian-glass-rim rounded-2xl p-3 lg:col-span-6">
          <div className="glass-skeleton aspect-[16/10] w-full rounded-xl" />
        </div>
      </div>

      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="obsidian-glass rounded-2xl p-5">
            <div className="glass-skeleton h-3.5 w-24 rounded" />
            <div className="glass-skeleton mt-3 h-8 w-20 rounded" />
            <div className="glass-skeleton mt-2 h-3.5 w-32 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
