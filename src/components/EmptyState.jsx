import React from 'react';
import GlassCard from './GlassCard';
import Button from './Button';

export default function EmptyState({
  title,
  description,
  icon: Icon,
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <GlassCard
      hoverEffect={false}
      className={`flex flex-col items-center justify-center text-center py-12 px-6 ${className}`}
    >
      {Icon && (
        <div className="flex items-center justify-center h-16 w-16 rounded-2xl bg-white/5 border border-white/10 text-indigo-400 mb-4 shadow-inner shadow-black/20">
          <Icon size={28} />
        </div>
      )}
      <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
      <p className="text-sm text-gray-400 max-w-sm mb-6 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button onClick={onAction} variant="secondary">
          {actionLabel}
        </Button>
      )}
    </GlassCard>
  );
}
