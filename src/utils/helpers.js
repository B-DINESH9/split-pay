/**
 * Generates a unique Split ID in the format SPL-XXXXXX
 * where X is a random uppercase alphanumeric character.
 */
export function generateSplitId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let randomStr = '';
  for (let i = 0; i < 6; i++) {
    randomStr += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `SPL-${randomStr}`;
}

/**
 * Formats a numeric value into Indian Rupees (₹) format.
 */
export function formatRupee(amount) {
  const num = parseFloat(amount);
  if (isNaN(num)) return '₹0.00';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

/**
 * Computes paid amounts, share amounts, net balances, and the settlement queue
 * for members of a group based on its expenses and splits.
 * 
 * @param {Array} members - Array of group member profiles ({ id, full_name, split_id })
 * @param {Array} expenses - Array of expenses in the group ({ id, title, amount, paid_by })
 * @param {Array} splits - Array of all splits for these expenses ({ id, expense_id, user_id, amount })
 */
export function calculateGroupBalances(members, expenses, splits) {
  // Initialize balances map for all group members
  const memberMap = {};
  const balances = {}; // member_id -> { paid: 0, share: 0, net: 0 }

  members.forEach((m) => {
    memberMap[m.id] = m;
    balances[m.id] = { paid: 0, share: 0, net: 0 };
  });

  // Sum up paid amounts
  expenses.forEach((exp) => {
    const payerId = exp.paid_by;
    const amount = parseFloat(exp.amount) || 0;
    if (balances[payerId]) {
      balances[payerId].paid += amount;
    }
  });

  // Sum up share amounts
  splits.forEach((split) => {
    const userId = split.user_id;
    const amount = parseFloat(split.amount) || 0;
    if (balances[userId]) {
      balances[userId].share += amount;
    }
  });

  // Calculate net balances (paid - share)
  const membersList = [];
  Object.keys(balances).forEach((userId) => {
    const record = balances[userId];
    record.net = record.paid - record.share;
    if (memberMap[userId]) {
      membersList.push({
        id: userId,
        name: memberMap[userId].full_name || 'Unknown',
        splitId: memberMap[userId].split_id,
        paid: record.paid,
        share: record.share,
        net: record.net,
      });
    }
  });

  // Settlement algorithm: match debtors (net < 0) with creditors (net > 0)
  const debtors = [];
  const creditors = [];

  membersList.forEach((m) => {
    if (m.net < -0.01) {
      debtors.push({ ...m, balance: m.net });
    } else if (m.net > 0.01) {
      creditors.push({ ...m, balance: m.net });
    }
  });

  const settlements = [];

  // Greedy matching of largest debtor with largest creditor
  while (debtors.length > 0 && creditors.length > 0) {
    // Sort debtors ascending (most negative first)
    debtors.sort((a, b) => a.balance - b.balance);
    // Sort creditors descending (most positive first)
    creditors.sort((a, b) => b.balance - a.balance);

    const debtor = debtors[0];
    const creditor = creditors[0];

    const oweAmount = Math.min(-debtor.balance, creditor.balance);
    
    if (oweAmount > 0.01) {
      settlements.push({
        fromId: debtor.id,
        fromName: debtor.name,
        fromSplitId: debtor.splitId,
        toId: creditor.id,
        toName: creditor.name,
        toSplitId: creditor.splitId,
        amount: oweAmount,
      });
    }

    debtor.balance += oweAmount;
    creditor.balance -= oweAmount;

    if (Math.abs(debtor.balance) < 0.01) {
      debtors.shift();
    }
    if (Math.abs(creditor.balance) < 0.01) {
      creditors.shift();
    }
  }

  return {
    memberBalances: membersList,
    settlements,
  };
}
