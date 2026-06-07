import React from 'react';
import { Calendar, Receipt, ExternalLink } from 'lucide-react';
import { formatRupee } from '../utils/helpers';

export default function ExpenseItem({
  title,
  amount,
  paidBy,
  paidById,
  currentUserId,
  createdAt,
  receiptUrl,
  currentUserShare = 0, // current user's portion of this expense
  className = '',
}) {
  const isPayer = paidById === currentUserId;
  const formattedDate = new Date(createdAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  // Determine split description
  let statusText = '';
  let statusAmount = 0;
  let statusClass = 'text-gray-400';

  if (isPayer) {
    const lent = amount - currentUserShare;
    if (lent > 0.01) {
      statusText = 'You lent';
      statusAmount = lent;
      statusClass = 'text-green-400';
    } else {
      statusText = 'You paid for yourself';
      statusAmount = amount;
      statusClass = 'text-gray-300';
    }
  } else {
    if (currentUserShare > 0.01) {
      statusText = 'You owe';
      statusAmount = currentUserShare;
      statusClass = 'text-red-400';
    } else {
      statusText = 'Not involved';
      statusClass = 'text-gray-500';
    }
  }

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white/[0.02] border border-white/5 rounded-xl hover:bg-white/[0.04] hover:border-white/10 transition-all ${className}`}
    >
      {/* Left section: Icon & Details */}
      <div className="flex items-start gap-3.5">
        <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/10 shadow-inner">
          <Receipt size={18} />
        </div>
        <div>
          <h4 className="font-bold text-white leading-tight">{title}</h4>
          <p className="text-xs text-gray-400 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>Paid by <span className="text-gray-300 font-semibold">{isPayer ? 'You' : paidBy}</span></span>
            <span className="text-white/10">•</span>
            <span className="flex items-center gap-1">
              <Calendar size={10} />
              {formattedDate}
            </span>
          </p>
        </div>
      </div>

      {/* Right section: Amount, Share & Receipt */}
      <div className="flex items-center justify-between sm:justify-end gap-6 border-t border-white/5 pt-2 sm:border-t-0 sm:pt-0">
        {/* Receipt link if exists */}
        {receiptUrl && (
          <a
            href={receiptUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-[11px] font-semibold text-indigo-400 hover:text-indigo-300 bg-indigo-500/5 hover:bg-indigo-500/10 border border-indigo-500/10 px-2.5 py-1.5 rounded-lg transition-all"
          >
            <span>Receipt</span>
            <ExternalLink size={10} />
          </a>
        )}

        {/* Total & Net Balance summary */}
        <div className="text-right flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-center w-full sm:w-auto gap-4 sm:gap-0.5">
          <span className="text-xs text-gray-400 sm:order-first">
            Total {formatRupee(amount)}
          </span>
          <div className="flex flex-col items-end">
            <span className={`text-xs font-medium ${statusClass}`}>
              {statusText}
            </span>
            {statusAmount > 0 && (
              <span className={`font-bold text-sm leading-tight ${statusClass}`}>
                {formatRupee(statusAmount)}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
