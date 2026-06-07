import React from 'react';
import GlassCard from './GlassCard';

export default function Loading({ type = 'fullscreen', count = 1 }) {
  if (type === 'skeleton') {
    return (
      <div className="flex flex-col gap-4 w-full">
        {Array.from({ length: count }).map((_, index) => (
          <GlassCard key={index} hoverEffect={false} className="animate-pulse">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-white/10" />
              <div className="flex-1 flex flex-col gap-2">
                <div className="h-4 w-1/3 rounded bg-white/10" />
                <div className="h-3 w-1/4 rounded bg-white/10" />
              </div>
              <div className="h-6 w-16 rounded bg-white/10" />
            </div>
          </GlassCard>
        ))}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/40 backdrop-blur-md">
      <div className="relative flex items-center justify-center">
        {/* Glow behind loader */}
        <div className="absolute h-16 w-16 rounded-full bg-indigo-500/30 blur-xl animate-pulse" />
        <svg className="animate-spin h-12 w-12 text-indigo-500" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path
            className="opacity-80"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      </div>
      <p className="mt-4 text-sm font-semibold text-gray-300 tracking-wider animate-pulse">
        SPLIT PAY LOADING...
      </p>
    </div>
  );
}
