import React, { useState } from 'react';
import GlassCard from './GlassCard';
import { Copy, Check, ArrowDownLeft, ArrowUpRight, FolderKanban } from 'lucide-react';
import { formatRupee } from '../utils/helpers';

export default function BalanceCard({ name, splitId, owe, owed, groupCount, className = '' }) {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = () => {
    if (!splitId) return;
    navigator.clipboard.writeText(splitId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <GlassCard
      hoverEffect={false}
      className={`relative overflow-hidden border border-indigo-500/20 bg-gradient-to-br from-indigo-950/20 via-white/5 to-black/30 shadow-indigo-950/10 ${className}`}
    >
      {/* Glow highlight */}
      <div className="absolute top-0 right-0 h-32 w-32 rounded-full bg-indigo-500/10 blur-3xl -z-10" />

      {/* Header Profile Section */}
      <div className="flex justify-between items-start mb-6">
        <div>
          <span className="text-xs font-semibold text-indigo-400 uppercase tracking-widest">My Account</span>
          <h2 className="text-2xl font-bold text-white mt-1 leading-tight flex items-center gap-2">
            <span role="img" aria-label="user">👤</span> {name}
          </h2>
          <div className="flex items-center gap-2 mt-1.5 bg-black/30 border border-white/5 px-2.5 py-1.5 rounded-lg w-fit">
            <code className="text-xs font-mono font-bold text-indigo-300 tracking-wider">
              {splitId}
            </code>
            <button
              onClick={copyToClipboard}
              className="text-gray-400 hover:text-white transition-colors focus:outline-none"
              title="Copy Split Pay ID"
            >
              {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
            </button>
            {copied && <span className="text-[10px] font-semibold text-green-400 uppercase tracking-wide px-0.5 animate-pulse">Copied</span>}
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-2.5 pt-4 border-t border-white/5">
        {/* You owe */}
        <div className="flex flex-col gap-1 px-1">
          <div className="flex items-center gap-1 text-red-400 text-xs font-medium">
            <ArrowDownLeft size={14} />
            <span>You owe</span>
          </div>
          <span className="text-base sm:text-lg font-bold text-white mt-0.5 truncate">
            {formatRupee(owe)}
          </span>
        </div>

        {/* You are owed */}
        <div className="flex flex-col gap-1 px-1 border-x border-white/5">
          <div className="flex items-center gap-1 text-green-400 text-xs font-medium">
            <ArrowUpRight size={14} />
            <span>You are owed</span>
          </div>
          <span className="text-base sm:text-lg font-bold text-white mt-0.5 truncate">
            {formatRupee(owed)}
          </span>
        </div>

        {/* Groups */}
        <div className="flex flex-col gap-1 px-1">
          <div className="flex items-center gap-1 text-indigo-400 text-xs font-medium">
            <FolderKanban size={14} />
            <span>Groups</span>
          </div>
          <span className="text-base sm:text-lg font-bold text-white mt-0.5">
            {groupCount}
          </span>
        </div>
      </div>
    </GlassCard>
  );
}
