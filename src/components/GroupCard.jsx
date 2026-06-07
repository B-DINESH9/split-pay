import React from 'react';
import GlassCard from './GlassCard';
import { ArrowRight, Users, CheckCircle2 } from 'lucide-react';
import { formatRupee } from '../utils/helpers';
import { Link } from 'react-router-dom';

export default function GroupCard({ id, name, memberCount, userNetBalance = 0 }) {
  // Styles based on balance
  const isOwed = userNetBalance > 0.01;
  const isOwer = userNetBalance < -0.01;

  let balanceText = 'Settled up';
  let balanceClass = 'bg-gray-500/10 text-gray-400 border border-gray-500/20';
  let amountText = '';

  if (isOwed) {
    balanceText = 'You are owed';
    balanceClass = 'bg-green-500/10 text-green-400 border border-green-500/20';
    amountText = formatRupee(userNetBalance);
  } else if (isOwer) {
    balanceText = 'You owe';
    balanceClass = 'bg-red-500/10 text-red-400 border border-red-500/20';
    amountText = formatRupee(Math.abs(userNetBalance));
  }

  return (
    <Link to={`/groups/${id}`} className="block">
      <GlassCard className="glass-panel-hover flex flex-col gap-4">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-lg font-bold text-white group-hover:text-indigo-400 transition-colors">
              {name}
            </h3>
            <p className="flex items-center gap-1.5 text-xs text-gray-400 mt-1">
              <Users size={12} />
              <span>{memberCount} {memberCount === 1 ? 'member' : 'members'}</span>
            </p>
          </div>
          <div className="p-2 rounded-lg bg-white/5 border border-white/5 text-gray-400 group-hover:text-indigo-400 group-hover:bg-indigo-600/10 transition-all">
            <ArrowRight size={16} />
          </div>
        </div>

        <div className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold ${balanceClass}`}>
          <div className="flex items-center gap-1.5">
            {!isOwed && !isOwer && <CheckCircle2 size={14} className="text-gray-400" />}
            <span>{balanceText}</span>
          </div>
          {amountText && <span className="font-bold text-sm">{amountText}</span>}
        </div>
      </GlassCard>
    </Link>
  );
}
